// Keep this backend for environments still using the existing MySQL database.
import { randomBytes } from "node:crypto";
import { and, desc, eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  categories,
  cartItems,
  carts,
  orderItems,
  orders,
  paymentSlips,
  products,
  users,
  wishlists,
} from "../drizzle/schema";
import { ENV } from "./_core/env";
import { storagePut } from "./storage";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }
  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  for (const field of textFields) {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  }
  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  } else {
    values.lastSignedIn = new Date();
    updateSet.lastSignedIn = new Date();
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function listCatalogProducts() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(products).where(eq(products.isActive, 1)).orderBy(desc(products.id));
}

export async function getCatalogProductsByIds(ids: number[]) {
  const db = await getDb();
  if (!db || ids.length === 0) return [];
  return db.select().from(products).where(and(eq(products.isActive, 1), inArray(products.id, ids)));
}

export type CreateOrderInput = {
  userId?: number;
  customerName: string;
  phone: string;
  email?: string;
  addressLine: string;
  city: string;
  district: string;
  notes?: string;
  paymentMethod: "cod" | "bank_transfer" | "card";
  shippingProvider?: "sl_post" | "domex";
  items: Array<{ productId: number; quantity: number; color?: string }>;
};

export async function createPersistentOrder(input: CreateOrderInput) {
  const db = await getDb();
  if (!db) throw new Error("Database is not configured");
  if (!input.items.length) throw new Error("At least one item is required");

  return db.transaction(async tx => {
    const ids = Array.from(new Set(input.items.map(item => item.productId)));
    const catalog = await tx.select().from(products).where(and(eq(products.isActive, 1), inArray(products.id, ids)));
    const byId = new Map(catalog.map(product => [product.id, product]));
    const itemsByVariant = new Map<string, { productId: number; quantity: number; color: string }>();
    for (const item of input.items) {
      const color = item.color?.trim() || "";
      const key = `${item.productId}\u0000${color}`;
      const existing = itemsByVariant.get(key);
      const quantity = (existing?.quantity || 0) + item.quantity;
      if (quantity > 20) throw new Error("A color option cannot exceed 20 items");
      itemsByVariant.set(key, { productId: item.productId, color, quantity });
    }
    const requestedItems = Array.from(itemsByVariant.values());
    const requestedByProduct = new Map<number, number>();
    for (const item of requestedItems) {
      requestedByProduct.set(item.productId, (requestedByProduct.get(item.productId) || 0) + item.quantity);
    }
    const resolvedItems = requestedItems.map(item => {
      const product = byId.get(item.productId);
      if (!product) throw new Error(`Product ${item.productId} is unavailable`);
      const quantity = Math.max(1, Math.min(20, Math.floor(item.quantity)));
      if (item.color) {
        let allowedColors: unknown = [];
        try {
          allowedColors = product.colorsJson ? JSON.parse(product.colorsJson) : [];
        } catch {
          throw new Error(`${product.name} has invalid color options`);
        }
        if (Array.isArray(allowedColors) && allowedColors.length > 0 && !allowedColors.includes(item.color)) {
          throw new Error(`${item.color} is not an available color for ${product.name}`);
        }
      }
      return { product, quantity, color: item.color };
    });
    for (const [productId, quantity] of Array.from(requestedByProduct.entries())) {
      const product = byId.get(productId);
      if (product && product.stock < quantity) throw new Error(`${product.name} does not have enough stock`);
    }
    if (input.paymentMethod === "cod" && !input.shippingProvider) {
      throw new Error("Choose a courier for cash on delivery.");
    }
    const subtotal = resolvedItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    const shippingProvider = input.paymentMethod === "cod" ? input.shippingProvider ?? null : null;
    const shipping = shippingProvider === "domex" ? 425 : 350;
    const orderNumber = `NX-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const uploadToken = randomBytes(32).toString("hex");
    const [inserted] = await tx.insert(orders).values({
      userId: input.userId ?? null,
      orderNumber,
      uploadToken,
      paymentMethod: input.paymentMethod,
      paymentStatus: input.paymentMethod === "bank_transfer" ? "awaiting_review" : "pending",
      shippingProvider,
      customerName: input.customerName,
      phone: input.phone,
      email: input.email ?? null,
      addressLine: input.addressLine,
      district: input.district,
      notes: input.notes ?? null,
      subtotal,
      shipping,
      total: subtotal + shipping,
    }).$returningId();
    const orderId = inserted.id;
    await tx.insert(orderItems).values(resolvedItems.map(item => ({
      orderId,
      productId: item.product.id,
      productName: item.product.name,
      color: item.color || null,
      unitPrice: item.product.price,
      quantity: item.quantity,
    })));
    for (const [productId, quantity] of Array.from(requestedByProduct.entries())) {
      const product = byId.get(productId);
      if (product) await tx.update(products).set({ stock: product.stock - quantity }).where(eq(products.id, productId));
    }
    return { orderId, orderNumber, uploadToken, subtotal, shipping, total: subtotal + shipping, shippingProvider };
  });
}

export async function getPayHereOrderPaymentStatus(orderNumber: string, uploadToken: string) {
  const db = await getDb();
  if (!db) throw new Error("Database is not configured");
  const rows = await db.select({ paymentStatus: orders.paymentStatus })
    .from(orders)
    .where(and(
      eq(orders.orderNumber, orderNumber),
      eq(orders.uploadToken, uploadToken),
      eq(orders.paymentMethod, "card"),
    ))
    .limit(1);
  return rows[0] || null;
}

export async function updatePayHereOrderPaymentStatus(input: {
  orderNumber: string;
  amount: string;
  statusCode: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database is not configured");
  const rows = await db.select({
    id: orders.id,
    paymentStatus: orders.paymentStatus,
    total: orders.total,
  }).from(orders).where(and(
    eq(orders.orderNumber, input.orderNumber),
    eq(orders.paymentMethod, "card"),
  )).limit(1);
  const order = rows[0];
  if (!order || Number(input.amount).toFixed(2) !== order.total.toFixed(2)) return false;

  const paymentStatus = input.statusCode === 2 ? "paid" : input.statusCode === 0 ? "pending" : "rejected";
  if (order.paymentStatus !== "paid" || paymentStatus === "paid") {
    await db.update(orders).set({ paymentStatus }).where(eq(orders.id, order.id));
  }
  return true;
}

export async function getUserOrders(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const rows = await db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
  if (!rows.length) return [];
  const items = await db.select().from(orderItems).where(inArray(orderItems.orderId, rows.map(order => order.id)));
  const itemsByOrder = new Map<number, typeof items>();
  for (const item of items) {
    const list = itemsByOrder.get(item.orderId) || [];
    list.push(item);
    itemsByOrder.set(item.orderId, list);
  }
  return rows.map(order => ({ ...order, items: itemsByOrder.get(order.id) || [] }));
}

export async function createPaymentSlip(input: {
  orderId: number;
  uploadToken?: string;
  userId?: number;
  dataBase64: string;
  originalName: string;
  mimeType: string;
  size: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database is not configured");
  const order = await db.select({ id: orders.id, userId: orders.userId, uploadToken: orders.uploadToken }).from(orders).where(eq(orders.id, input.orderId)).limit(1);
  if (!order[0]) throw new Error("Order not found");
  const ownsOrder = input.userId ? order[0].userId === input.userId : Boolean(input.uploadToken && input.uploadToken === order[0].uploadToken);
  if (!ownsOrder) throw new Error("Payment slip authorization is invalid");
  const raw = input.dataBase64.replace(/^data:[^;]+;base64,/, "");
  const buffer = Buffer.from(raw, "base64");
  if (!buffer.length || buffer.length > 5 * 1024 * 1024) throw new Error("Payment slip is empty or exceeds 5MB");
  const extension = input.originalName.split(".").pop()?.toLowerCase() || "bin";
  const stored = await storagePut(`payment-slips/${input.orderId}-${Date.now()}.${extension}`, buffer, input.mimeType);
  await db.insert(paymentSlips).values({
    orderId: input.orderId,
    userId: input.userId ?? null,
    storageKey: stored.key,
    storageUrl: stored.url,
    originalName: input.originalName,
    mimeType: input.mimeType,
    size: buffer.length,
  });
  await db.update(orders).set({ paymentStatus: "awaiting_review" }).where(eq(orders.id, input.orderId));
  return { url: stored.url, key: stored.key };
}

export async function getUserWishlist(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ product: products }).from(wishlists).innerJoin(products, eq(products.id, wishlists.productId)).where(eq(wishlists.userId, userId));
}

export async function toggleUserWishlist(userId: number, productId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not configured");
  const existing = await db.select().from(wishlists).where(and(eq(wishlists.userId, userId), eq(wishlists.productId, productId))).limit(1);
  if (existing[0]) {
    await db.delete(wishlists).where(eq(wishlists.id, existing[0].id));
    return { saved: false };
  }
  await db.insert(wishlists).values({ userId, productId });
  return { saved: true };
}

export async function getUserCart(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const cart = await db.select().from(carts).where(eq(carts.userId, userId)).limit(1);
  if (!cart[0]) return [];
  return db.select({ product: products, quantity: cartItems.quantity, color: cartItems.color }).from(cartItems).innerJoin(products, eq(products.id, cartItems.productId)).where(eq(cartItems.cartId, cart[0].id));
}

export function clampCartQuantity(stock: number, requested: number) {
  const safeStock = Math.max(0, Math.floor(stock));
  const safeRequested = Math.max(1, Math.min(20, Math.floor(requested)));
  return Math.min(safeRequested, safeStock);
}

export function normalizeCatalogCategoryNames(rows: Array<{ name: string; slug?: string }>) {
  return rows.filter((row) => row.name.trim()).map((row) => row.name.trim());
}

export function isValidAdminOrderStatus(status: string) {
  return ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"].includes(status);
}

export async function saveUserCart(userId: number, items: Array<{ productId: number; quantity: number; color?: string }>) {
  const db = await getDb();
  if (!db) throw new Error("Database is not configured");
  await db.insert(carts).values({ userId }).onDuplicateKeyUpdate({ set: { updatedAt: new Date() } });
  const cart = await db.select().from(carts).where(eq(carts.userId, userId)).limit(1);
  if (!cart[0]) throw new Error("Unable to create cart");
  let cartEntries: Array<{ cartId: number; productId: number; color: string; quantity: number; unitPrice: number }> = [];
  if (items.length) {
    const catalog = await getCatalogProductsByIds(items.map(item => item.productId));
    const byId = new Map(catalog.map(product => [product.id, product]));
    const itemsByVariant = new Map<string, { productId: number; quantity: number; color: string }>();
    for (const item of items) {
      const color = item.color?.trim() || "";
      const key = `${item.productId}\u0000${color}`;
      const existing = itemsByVariant.get(key);
      itemsByVariant.set(key, { productId: item.productId, color, quantity: Math.min(20, (existing?.quantity || 0) + item.quantity) });
    }
    const remainingStock = new Map(catalog.map(product => [product.id, product.stock]));
    cartEntries = Array.from(itemsByVariant.values()).flatMap(item => {
      const product = byId.get(item.productId);
      if (!product) return [];
      if (item.color) {
        let allowedColors: unknown = [];
        try {
          allowedColors = product.colorsJson ? JSON.parse(product.colorsJson) : [];
        } catch {
          throw new Error(`${product.name} has invalid color options`);
        }
        if (Array.isArray(allowedColors) && allowedColors.length > 0 && !allowedColors.includes(item.color)) {
          throw new Error(`${item.color} is not an available color for ${product.name}`);
        }
      }
      const safeQuantity = clampCartQuantity(remainingStock.get(product.id) || 0, item.quantity);
      remainingStock.set(product.id, (remainingStock.get(product.id) || 0) - safeQuantity);
      return safeQuantity > 0 ? [{ cartId: cart[0].id, productId: product.id, color: item.color, quantity: safeQuantity, unitPrice: product.price }] : [];
    });
  }
  await db.delete(cartItems).where(eq(cartItems.cartId, cart[0].id));
  if (cartEntries.length) await db.insert(cartItems).values(cartEntries);
  return getUserCart(userId);
}


export type AdminProductInput = {
  slug: string;
  name: string;
  category: string;
  brand?: string;
  sku?: string;
  description: string;
  price: number;
  compareAtPrice: number;
  badge?: string;
  stock: number;
  image: string;
  images?: string[];
  colors?: string[];
  variants?: string[];
  specs?: string[];
  tags?: string[];
  featured?: boolean;
  bestSeller?: boolean;
  newArrival?: boolean;
  isActive?: boolean;
};

export const normalizeAdminProductInput = (input: AdminProductInput) => ({
  slug: input.slug,
  name: input.name,
  category: input.category,
  brand: input.brand || null,
  sku: input.sku || null,
  description: input.description,
  price: Math.max(0, Math.round(input.price)),
  compareAtPrice: Math.max(0, Math.round(input.compareAtPrice || input.price)),
  badge: input.badge || null,
  stock: Math.max(0, Math.floor(input.stock)),
  image: input.image,
  imagesJson: JSON.stringify(input.images || [input.image]),
  colorsJson: JSON.stringify(input.colors || []),
  variantsJson: JSON.stringify(input.variants || []),
  specsJson: JSON.stringify(input.specs || []),
  tagsJson: JSON.stringify(input.tags || []),
  featured: input.featured ? 1 : 0,
  bestSeller: input.bestSeller ? 1 : 0,
  newArrival: input.newArrival ? 1 : 0,
  isActive: input.isActive === false ? 0 : 1,
});

export async function listAdminProducts() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(products).orderBy(desc(products.updatedAt));
}

export async function createAdminProduct(input: AdminProductInput) {
  const db = await getDb();
  if (!db) throw new Error("Database is not configured");
  const [created] = await db.insert(products).values(normalizeAdminProductInput(input)).$returningId();
  const rows = await db.select().from(products).where(eq(products.id, created.id)).limit(1);
  return rows[0];
}

export async function updateAdminProduct(id: number, input: AdminProductInput) {
  const db = await getDb();
  if (!db) throw new Error("Database is not configured");
  await db.update(products).set(normalizeAdminProductInput(input)).where(eq(products.id, id));
  const rows = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return rows[0];
}

export async function deleteAdminProduct(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not configured");
  await db.update(products).set({ isActive: 0, stock: 0 }).where(eq(products.id, id));
  return { success: true } as const;
}

export async function listAdminCategories() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(categories).orderBy(categories.name);
}

export async function createAdminCategory(input: { name: string; slug: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database is not configured");
  const [created] = await db.insert(categories).values({ name: input.name, slug: input.slug }).$returningId();
  const rows = await db.select().from(categories).where(eq(categories.id, created.id)).limit(1);
  return rows[0];
}

export async function updateAdminCategory(id: number, input: { name: string; slug: string; isActive: boolean }) {
  const db = await getDb();
  if (!db) throw new Error("Database is not configured");
  await db.update(categories).set({ name: input.name, slug: input.slug, isActive: input.isActive ? 1 : 0 }).where(eq(categories.id, id));
  const rows = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
  return rows[0];
}

export async function deleteAdminCategory(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not configured");
  await db.update(categories).set({ isActive: 0 }).where(eq(categories.id, id));
  return { success: true } as const;
}

export async function listAdminOrders() {
  const db = await getDb();
  if (!db) return [];
  const rows = await db.select().from(orders).orderBy(desc(orders.createdAt));
  if (!rows.length) return [];
  const items = await db.select().from(orderItems).where(inArray(orderItems.orderId, rows.map(order => order.id)));
  const itemsByOrder = new Map<number, typeof items>();
  for (const item of items) itemsByOrder.set(item.orderId, [...(itemsByOrder.get(item.orderId) || []), item]);
  return rows.map(order => ({ ...order, items: itemsByOrder.get(order.id) || [] }));
}

export async function updateAdminOrderStatus(id: number, status: "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled", paymentStatus?: "pending" | "awaiting_review" | "paid" | "rejected") {
  const db = await getDb();
  if (!db) throw new Error("Database is not configured");
  await db.update(orders).set({ status, ...(paymentStatus ? { paymentStatus } : {}) }).where(eq(orders.id, id));
  const rows = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  return rows[0];
}


export async function listAdminUsers() {
  const db = await getDb();
  if (!db) return [];
  return db.select({ id: users.id, name: users.name, email: users.email, role: users.role, createdAt: users.createdAt, lastSignedIn: users.lastSignedIn }).from(users).orderBy(desc(users.createdAt));
}


export async function uploadAdminProductImage(input: { dataBase64: string; originalName: string; mimeType: string; size: number }) {
  const raw = input.dataBase64.replace(/^data:[^;]+;base64,/, "");
  const buffer = Buffer.from(raw, "base64");
  if (!buffer.length || buffer.length > 8 * 1024 * 1024) throw new Error("Product image is empty or exceeds 8MB");
  if (!input.mimeType.startsWith("image/")) throw new Error("Only image uploads are supported");
  const extension = input.originalName.split(".").pop()?.toLowerCase() || "jpg";
  return storagePut(`product-images/${Date.now()}-${randomBytes(4).toString("hex")}.${extension}`, buffer, input.mimeType);
}


export async function listCatalogCategories() {
  const db = await getDb();
  if (!db) return [];
  const rows = await db.select({ name: categories.name, slug: categories.slug }).from(categories).where(eq(categories.isActive, 1)).orderBy(categories.name);
  return rows.map((row) => ({ ...row, name: normalizeCatalogCategoryNames([row])[0] || row.name }));
}
