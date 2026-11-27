import { randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import type { Category, InsertUser, Order, OrderItem, Product, User } from "../drizzle/schema";
import { ENV } from "./_core/env";
import {
  clampCartQuantity,
  normalizeAdminProductInput,
  normalizeCatalogCategoryNames,
  type AdminProductInput,
  type CreateOrderInput,
} from "./db.mysql";
import { storagePut } from "./storage";

const sql = createRequire(import.meta.url)("mssql/msnodesqlv8") as typeof import("mssql");

type SqlPool = InstanceType<typeof sql.ConnectionPool>;
type SqlTransaction = InstanceType<typeof sql.Transaction>;
type SqlRequest = InstanceType<typeof sql.Request>;
type NormalizedProduct = ReturnType<typeof normalizeAdminProductInput>;

let _db: SqlPool | null = null;

export async function getDb() {
  if (_db) return _db;
  const server = process.env.SQLSERVER_SERVER;
  const instanceName = process.env.SQLSERVER_INSTANCE;
  const database = process.env.SQLSERVER_DATABASE;
  const user = process.env.SQLSERVER_USER;
  const password = process.env.SQLSERVER_PASSWORD;
  if (!server || !database || !user || !password) {
    console.warn("[Database] SQL Server server, database, user, and password are required");
    return null;
  }
  try {
    _db = await new sql.ConnectionPool({
      server,
      database,
      user,
      password,
      driver: "ODBC Driver 17 for SQL Server",
      options: {
        ...(instanceName ? { instanceName } : {}),
        trustServerCertificate: true,
        encrypt: false,
      },
      pool: { max: 10, min: 0, idleTimeoutMillis: 30_000 },
    }).connect();
  } catch (error) {
    console.warn("[Database] Failed to connect to SQL Server:", error);
    _db = null;
  }
  return _db;
}

async function requiredPool() {
  const db = await getDb();
  if (!db) throw new Error("SQL Server database is not configured or available");
  return db;
}

function bindIds(request: SqlRequest, ids: number[]) {
  ids.forEach((id, index) => request.input(`id${index}`, sql.Int, id));
  return ids.map((_, index) => `@id${index}`).join(", ");
}

function bindProduct(request: SqlRequest, product: NormalizedProduct) {
  request
    .input("slug", sql.NVarChar(180), product.slug)
    .input("name", sql.NVarChar(255), product.name)
    .input("category", sql.NVarChar(120), product.category)
    .input("brand", sql.NVarChar(120), product.brand)
    .input("sku", sql.NVarChar(120), product.sku)
    .input("description", sql.NVarChar(sql.MAX), product.description)
    .input("price", sql.Int, product.price)
    .input("compareAtPrice", sql.Int, product.compareAtPrice)
    .input("badge", sql.NVarChar(80), product.badge)
    .input("stock", sql.Int, product.stock)
    .input("image", sql.NVarChar(sql.MAX), product.image)
    .input("imagesJson", sql.NVarChar(sql.MAX), product.imagesJson)
    .input("colorsJson", sql.NVarChar(sql.MAX), product.colorsJson)
    .input("variantsJson", sql.NVarChar(sql.MAX), product.variantsJson)
    .input("specsJson", sql.NVarChar(sql.MAX), product.specsJson)
    .input("tagsJson", sql.NVarChar(sql.MAX), product.tagsJson)
    .input("featured", sql.Int, product.featured)
    .input("bestSeller", sql.Int, product.bestSeller)
    .input("newArrival", sql.Int, product.newArrival)
    .input("isActive", sql.Int, product.isActive);
}

async function withTransaction<T>(
  work: (transaction: SqlTransaction) => Promise<T>,
  isolationLevel: number = sql.ISOLATION_LEVEL.READ_COMMITTED,
) {
  const db = await requiredPool();
  const transaction = new sql.Transaction(db);
  await transaction.begin(isolationLevel);
  try {
    const result = await work(transaction);
    await transaction.commit();
    return result;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export type { CreateOrderInput } from "./db.mysql";

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const role = user.role ?? (user.openId === ENV.ownerOpenId ? "admin" : undefined);
  await withTransaction(async transaction => {
    const request = new sql.Request(transaction)
      .input("openId", sql.NVarChar(64), user.openId)
      .input("lastSignedIn", sql.DateTime2, user.lastSignedIn ?? new Date());
    const updates = ["[lastSignedIn] = @lastSignedIn", "[updatedAt] = SYSUTCDATETIME()"];
    const columns = ["[openId]", "[lastSignedIn]"];
    const values = ["@openId", "@lastSignedIn"];

    for (const field of ["name", "email", "loginMethod"] as const) {
      if (user[field] !== undefined) {
        request.input(field, sql.NVarChar(sql.MAX), user[field] ?? null);
        updates.push(`[${field}] = @${field}`);
        columns.push(`[${field}]`);
        values.push(`@${field}`);
      }
    }
    if (role !== undefined) {
      request.input("role", sql.NVarChar(16), role);
      updates.push("[role] = @role");
      columns.push("[role]");
      values.push("@role");
    }

    const existing = await request.query<{ id: number }>(
      "SELECT [id] FROM [dbo].[users] WITH (UPDLOCK, HOLDLOCK) WHERE [openId] = @openId",
    );
    if (existing.recordset.length) {
      await request.query(`UPDATE [dbo].[users] SET ${updates.join(", ")} WHERE [openId] = @openId`);
    } else {
      await request.query(
        `INSERT INTO [dbo].[users] (${columns.join(", ")}) VALUES (${values.join(", ")})`,
      );
    }
  });
}

export async function getUserByOpenId(openId: string): Promise<User | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.request().input("openId", sql.NVarChar(64), openId)
    .query<User>("SELECT * FROM [dbo].[users] WHERE [openId] = @openId");
  return result.recordset[0];
}

export async function listCatalogProducts(): Promise<Product[]> {
  const db = await getDb();
  if (!db) return [];
  const result = await db.request()
    .query<Product>("SELECT * FROM [dbo].[products] WHERE [isActive] = 1 ORDER BY [id] DESC");
  return result.recordset;
}

export async function getCatalogProductsByIds(ids: number[]): Promise<Product[]> {
  const db = await getDb();
  if (!db || ids.length === 0) return [];
  const request = db.request();
  const placeholders = bindIds(request, ids);
  const result = await request.query<Product>(
    `SELECT * FROM [dbo].[products] WHERE [isActive] = 1 AND [id] IN (${placeholders})`,
  );
  return result.recordset;
}

export async function createPersistentOrder(input: CreateOrderInput) {
  if (!input.items.length) throw new Error("At least one item is required");

  return withTransaction(async transaction => {
    const ids = Array.from(new Set(input.items.map(item => item.productId)));
    const catalogRequest = new sql.Request(transaction);
    const placeholders = bindIds(catalogRequest, ids);
    const catalogResult = await catalogRequest.query<Product>(
      `SELECT * FROM [dbo].[products] WITH (UPDLOCK, HOLDLOCK) WHERE [isActive] = 1 AND [id] IN (${placeholders})`,
    );
    const byId = new Map(catalogResult.recordset.map(product => [product.id, product]));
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
    const orderRequest = new sql.Request(transaction)
      .input("userId", sql.Int, input.userId ?? null)
      .input("orderNumber", sql.NVarChar(40), orderNumber)
      .input("uploadToken", sql.NVarChar(64), uploadToken)
      .input("paymentMethod", sql.NVarChar(24), input.paymentMethod)
      .input("paymentStatus", sql.NVarChar(24), input.paymentMethod === "bank_transfer" ? "awaiting_review" : "pending")
      .input("shippingProvider", sql.NVarChar(24), shippingProvider)
      .input("customerName", sql.NVarChar(160), input.customerName)
      .input("phone", sql.NVarChar(32), input.phone)
      .input("email", sql.NVarChar(320), input.email ?? null)
      .input("addressLine", sql.NVarChar(sql.MAX), input.addressLine)
      .input("district", sql.NVarChar(100), input.district)
      .input("notes", sql.NVarChar(sql.MAX), input.notes ?? null)
      .input("subtotal", sql.Int, subtotal)
      .input("shipping", sql.Int, shipping)
      .input("total", sql.Int, subtotal + shipping);
    const inserted = await orderRequest.query<{ id: number }>(`
      INSERT INTO [dbo].[orders] (
        [userId], [orderNumber], [uploadToken], [paymentMethod], [paymentStatus],
        [shippingProvider], [customerName], [phone], [email], [addressLine],
        [district], [notes], [subtotal], [shipping], [total]
      )
      OUTPUT INSERTED.[id] AS [id]
      VALUES (
        @userId, @orderNumber, @uploadToken, @paymentMethod, @paymentStatus,
        @shippingProvider, @customerName, @phone, @email, @addressLine,
        @district, @notes, @subtotal, @shipping, @total
      )
    `);
    const orderId = inserted.recordset[0].id;

    for (const item of resolvedItems) {
      await new sql.Request(transaction)
        .input("orderId", sql.Int, orderId)
        .input("productId", sql.Int, item.product.id)
        .input("productName", sql.NVarChar(255), item.product.name)
        .input("color", sql.NVarChar(80), item.color || null)
        .input("unitPrice", sql.Int, item.product.price)
        .input("quantity", sql.Int, item.quantity)
        .query(`
          INSERT INTO [dbo].[orderItems] ([orderId], [productId], [productName], [color], [unitPrice], [quantity])
          VALUES (@orderId, @productId, @productName, @color, @unitPrice, @quantity)
        `);
    }

    for (const [productId, quantity] of Array.from(requestedByProduct.entries())) {
      const update = await new sql.Request(transaction)
        .input("productId", sql.Int, productId)
        .input("quantity", sql.Int, quantity)
        .query(`
          UPDATE [dbo].[products]
          SET [stock] = [stock] - @quantity, [updatedAt] = SYSUTCDATETIME()
          WHERE [id] = @productId AND [stock] >= @quantity
        `);
      if (update.rowsAffected[0] !== 1) {
        const product = byId.get(productId);
        throw new Error(`${product?.name || "Product"} does not have enough stock`);
      }
    }

    return { orderId, orderNumber, uploadToken, subtotal, shipping, total: subtotal + shipping, shippingProvider };
  }, sql.ISOLATION_LEVEL.SERIALIZABLE);
}

export async function getPayHereOrderPaymentStatus(orderNumber: string, uploadToken: string) {
  const db = await getDb();
  if (!db) throw new Error("Database is not configured");
  const result = await db.request()
    .input("orderNumber", sql.NVarChar(40), orderNumber)
    .input("uploadToken", sql.NVarChar(64), uploadToken)
    .query<{ paymentStatus: Order["paymentStatus"] }>(`
      SELECT TOP (1) [paymentStatus] FROM [dbo].[orders]
      WHERE [orderNumber] = @orderNumber AND [uploadToken] = @uploadToken AND [paymentMethod] = N'card'
    `);
  return result.recordset[0] || null;
}

export async function updatePayHereOrderPaymentStatus(input: {
  orderNumber: string;
  amount: string;
  statusCode: number;
}) {
  const db = await requiredPool();
  const result = await db.request().input("orderNumber", sql.NVarChar(40), input.orderNumber)
    .query<Pick<Order, "id" | "paymentStatus" | "total">>(`
      SELECT TOP (1) [id], [paymentStatus], [total] FROM [dbo].[orders]
      WHERE [orderNumber] = @orderNumber AND [paymentMethod] = N'card'
    `);
  const order = result.recordset[0];
  if (!order || Number(input.amount).toFixed(2) !== order.total.toFixed(2)) return false;

  const paymentStatus = input.statusCode === 2 ? "paid" : input.statusCode === 0 ? "pending" : "rejected";
  if (order.paymentStatus !== "paid" || paymentStatus === "paid") {
    await db.request().input("paymentStatus", sql.NVarChar(24), paymentStatus)
      .input("id", sql.Int, order.id)
      .query("UPDATE [dbo].[orders] SET [paymentStatus] = @paymentStatus, [updatedAt] = SYSUTCDATETIME() WHERE [id] = @id");
  }
  return true;
}

export async function getUserOrders(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const result = await db.request().input("userId", sql.Int, userId)
    .query<Order>("SELECT * FROM [dbo].[orders] WHERE [userId] = @userId ORDER BY [createdAt] DESC");
  const orders = result.recordset;
  if (!orders.length) return [];
  const itemsRequest = db.request();
  const placeholders = bindIds(itemsRequest, orders.map(order => order.id));
  const itemsResult = await itemsRequest.query<OrderItem>(
    `SELECT * FROM [dbo].[orderItems] WHERE [orderId] IN (${placeholders})`,
  );
  const itemsByOrder = new Map<number, OrderItem[]>();
  for (const item of itemsResult.recordset) {
    const list = itemsByOrder.get(item.orderId) || [];
    list.push(item);
    itemsByOrder.set(item.orderId, list);
  }
  return orders.map(order => ({ ...order, items: itemsByOrder.get(order.id) || [] }));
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
  const db = await requiredPool();
  const orderResult = await db.request().input("orderId", sql.Int, input.orderId)
    .query<Pick<Order, "id" | "userId" | "uploadToken">>(`
      SELECT TOP (1) [id], [userId], [uploadToken] FROM [dbo].[orders] WHERE [id] = @orderId
    `);
  const order = orderResult.recordset[0];
  if (!order) throw new Error("Order not found");
  const ownsOrder = input.userId ? order.userId === input.userId : Boolean(input.uploadToken && input.uploadToken === order.uploadToken);
  if (!ownsOrder) throw new Error("Payment slip authorization is invalid");
  const raw = input.dataBase64.replace(/^data:[^;]+;base64,/, "");
  const buffer = Buffer.from(raw, "base64");
  if (!buffer.length || buffer.length > 5 * 1024 * 1024) throw new Error("Payment slip is empty or exceeds 5MB");
  const extension = input.originalName.split(".").pop()?.toLowerCase() || "bin";
  const stored = await storagePut(`payment-slips/${input.orderId}-${Date.now()}.${extension}`, buffer, input.mimeType);
  await withTransaction(async transaction => {
    await new sql.Request(transaction)
      .input("orderId", sql.Int, input.orderId)
      .input("userId", sql.Int, input.userId ?? null)
      .input("storageKey", sql.NVarChar(512), stored.key)
      .input("storageUrl", sql.NVarChar(sql.MAX), stored.url)
      .input("originalName", sql.NVarChar(255), input.originalName)
      .input("mimeType", sql.NVarChar(120), input.mimeType)
      .input("size", sql.Int, buffer.length)
      .query(`
        INSERT INTO [dbo].[paymentSlips] ([orderId], [userId], [storageKey], [storageUrl], [originalName], [mimeType], [size])
        VALUES (@orderId, @userId, @storageKey, @storageUrl, @originalName, @mimeType, @size)
      `);
    await new sql.Request(transaction).input("orderId", sql.Int, input.orderId)
      .query("UPDATE [dbo].[orders] SET [paymentStatus] = N'awaiting_review', [updatedAt] = SYSUTCDATETIME() WHERE [id] = @orderId");
  });
  return { url: stored.url, key: stored.key };
}

export async function getUserWishlist(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const result = await db.request().input("userId", sql.Int, userId)
    .query<Product>(`
      SELECT p.* FROM [dbo].[wishlists] AS w
      INNER JOIN [dbo].[products] AS p ON p.[id] = w.[productId]
      WHERE w.[userId] = @userId
    `);
  return result.recordset.map(product => ({ product }));
}

export async function toggleUserWishlist(userId: number, productId: number) {
  return withTransaction(async transaction => {
    const request = new sql.Request(transaction)
      .input("userId", sql.Int, userId)
      .input("productId", sql.Int, productId);
    const existing = await request.query<{ id: number }>(`
      SELECT TOP (1) [id] FROM [dbo].[wishlists] WITH (UPDLOCK, HOLDLOCK)
      WHERE [userId] = @userId AND [productId] = @productId
    `);
    if (existing.recordset[0]) {
      await request.input("id", sql.Int, existing.recordset[0].id)
        .query("DELETE FROM [dbo].[wishlists] WHERE [id] = @id");
      return { saved: false };
    }
    await request.query("INSERT INTO [dbo].[wishlists] ([userId], [productId]) VALUES (@userId, @productId)");
    return { saved: true };
  }, sql.ISOLATION_LEVEL.SERIALIZABLE);
}

export async function getUserCart(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const result = await db.request().input("userId", sql.Int, userId)
    .query<{ cartId: number }>("SELECT TOP (1) [id] AS [cartId] FROM [dbo].[carts] WHERE [userId] = @userId");
  const cartId = result.recordset[0]?.cartId;
  if (!cartId) return [];
  const cartItemsResult = await db.request().input("cartId", sql.Int, cartId)
    .query<Product & { quantity: number; color: string }>(`
      SELECT p.*, ci.[quantity] AS [quantity], ci.[color] AS [color]
      FROM [dbo].[cartItems] AS ci
      INNER JOIN [dbo].[products] AS p ON p.[id] = ci.[productId]
      WHERE ci.[cartId] = @cartId
    `);
  return cartItemsResult.recordset.map(({ quantity, color, ...product }) => ({ product, quantity, color }));
}

export async function saveUserCart(
  userId: number,
  items: Array<{ productId: number; quantity: number; color?: string }>,
) {
  const db = await requiredPool();
  await withTransaction(async transaction => {
    const cartRequest = new sql.Request(transaction).input("userId", sql.Int, userId);
    const cartResult = await cartRequest.query<{ id: number }>(`
      SELECT TOP (1) [id] FROM [dbo].[carts] WITH (UPDLOCK, HOLDLOCK) WHERE [userId] = @userId
    `);
    let cartId = cartResult.recordset[0]?.id;
    if (cartId) {
      await cartRequest.input("id", sql.Int, cartId)
        .query("UPDATE [dbo].[carts] SET [updatedAt] = SYSUTCDATETIME() WHERE [id] = @id");
    } else {
      const inserted = await cartRequest.query<{ id: number }>(`
        INSERT INTO [dbo].[carts] ([userId]) OUTPUT INSERTED.[id] AS [id] VALUES (@userId)
      `);
      cartId = inserted.recordset[0].id;
    }

    let cartEntries: Array<{ productId: number; color: string; quantity: number; unitPrice: number }> = [];
    if (items.length) {
      const catalog = await getCatalogProductsByIds(items.map(item => item.productId));
      const byId = new Map(catalog.map(product => [product.id, product]));
      const itemsByVariant = new Map<string, { productId: number; quantity: number; color: string }>();
      for (const item of items) {
        const color = item.color?.trim() || "";
        const key = `${item.productId}\u0000${color}`;
        const existing = itemsByVariant.get(key);
        itemsByVariant.set(key, {
          productId: item.productId,
          color,
          quantity: Math.min(20, (existing?.quantity || 0) + item.quantity),
        });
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
        return safeQuantity > 0
          ? [{ productId: product.id, color: item.color, quantity: safeQuantity, unitPrice: product.price }]
          : [];
      });
    }

    await new sql.Request(transaction).input("cartId", sql.Int, cartId)
      .query("DELETE FROM [dbo].[cartItems] WHERE [cartId] = @cartId");
    for (const item of cartEntries) {
      await new sql.Request(transaction)
        .input("cartId", sql.Int, cartId)
        .input("productId", sql.Int, item.productId)
        .input("color", sql.NVarChar(80), item.color)
        .input("quantity", sql.Int, item.quantity)
        .input("unitPrice", sql.Int, item.unitPrice)
        .query(`
          INSERT INTO [dbo].[cartItems] ([cartId], [productId], [color], [quantity], [unitPrice])
          VALUES (@cartId, @productId, @color, @quantity, @unitPrice)
        `);
    }
  }, sql.ISOLATION_LEVEL.SERIALIZABLE);
  return getUserCart(userId);
}

export async function listAdminProducts(): Promise<Product[]> {
  const db = await getDb();
  if (!db) return [];
  const result = await db.request()
    .query<Product>("SELECT * FROM [dbo].[products] ORDER BY [updatedAt] DESC");
  return result.recordset;
}

export async function createAdminProduct(input: AdminProductInput): Promise<Product> {
  const db = await requiredPool();
  const request = db.request();
  bindProduct(request, normalizeAdminProductInput(input));
  const inserted = await request.query<{ id: number }>(`
    INSERT INTO [dbo].[products] (
      [slug], [name], [category], [brand], [sku], [description], [price], [compareAtPrice],
      [badge], [stock], [image], [imagesJson], [colorsJson], [variantsJson], [specsJson],
      [tagsJson], [featured], [bestSeller], [newArrival], [isActive]
    )
    OUTPUT INSERTED.[id] AS [id]
    VALUES (
      @slug, @name, @category, @brand, @sku, @description, @price, @compareAtPrice,
      @badge, @stock, @image, @imagesJson, @colorsJson, @variantsJson, @specsJson,
      @tagsJson, @featured, @bestSeller, @newArrival, @isActive
    )
  `);
  const result = await db.request().input("id", sql.Int, inserted.recordset[0].id)
    .query<Product>("SELECT * FROM [dbo].[products] WHERE [id] = @id");
  const product = result.recordset[0];
  if (!product) throw new Error("Created product could not be loaded");
  return product;
}

export async function updateAdminProduct(id: number, input: AdminProductInput): Promise<Product> {
  const db = await requiredPool();
  const request = db.request().input("id", sql.Int, id);
  bindProduct(request, normalizeAdminProductInput(input));
  await request.query(`
    UPDATE [dbo].[products] SET
      [slug] = @slug, [name] = @name, [category] = @category, [brand] = @brand, [sku] = @sku,
      [description] = @description, [price] = @price, [compareAtPrice] = @compareAtPrice,
      [badge] = @badge, [stock] = @stock, [image] = @image, [imagesJson] = @imagesJson,
      [colorsJson] = @colorsJson, [variantsJson] = @variantsJson, [specsJson] = @specsJson,
      [tagsJson] = @tagsJson, [featured] = @featured, [bestSeller] = @bestSeller,
      [newArrival] = @newArrival, [isActive] = @isActive, [updatedAt] = SYSUTCDATETIME()
    WHERE [id] = @id
  `);
  const result = await db.request().input("id", sql.Int, id)
    .query<Product>("SELECT * FROM [dbo].[products] WHERE [id] = @id");
  const product = result.recordset[0];
  if (!product) throw new Error("Product not found after update");
  return product;
}

export async function deleteAdminProduct(id: number) {
  const db = await requiredPool();
  await db.request().input("id", sql.Int, id)
    .query("UPDATE [dbo].[products] SET [isActive] = 0, [stock] = 0, [updatedAt] = SYSUTCDATETIME() WHERE [id] = @id");
  return { success: true } as const;
}

export async function listAdminCategories(): Promise<Category[]> {
  const db = await getDb();
  if (!db) return [];
  const result = await db.request().query<Category>("SELECT * FROM [dbo].[categories] ORDER BY [name]");
  return result.recordset;
}

export async function createAdminCategory(input: { name: string; slug: string }): Promise<Category> {
  const db = await requiredPool();
  const inserted = await db.request()
    .input("name", sql.NVarChar(120), input.name)
    .input("slug", sql.NVarChar(180), input.slug)
    .query<{ id: number }>(`
      INSERT INTO [dbo].[categories] ([name], [slug])
      OUTPUT INSERTED.[id] AS [id]
      VALUES (@name, @slug)
    `);
  const result = await db.request().input("id", sql.Int, inserted.recordset[0].id)
    .query<Category>("SELECT * FROM [dbo].[categories] WHERE [id] = @id");
  const category = result.recordset[0];
  if (!category) throw new Error("Created category could not be loaded");
  return category;
}

export async function updateAdminCategory(
  id: number,
  input: { name: string; slug: string; isActive: boolean },
): Promise<Category> {
  const db = await requiredPool();
  await db.request()
    .input("id", sql.Int, id)
    .input("name", sql.NVarChar(120), input.name)
    .input("slug", sql.NVarChar(180), input.slug)
    .input("isActive", sql.Int, input.isActive ? 1 : 0)
    .query(`
      UPDATE [dbo].[categories]
      SET [name] = @name, [slug] = @slug, [isActive] = @isActive, [updatedAt] = SYSUTCDATETIME()
      WHERE [id] = @id
    `);
  const result = await db.request().input("id", sql.Int, id)
    .query<Category>("SELECT * FROM [dbo].[categories] WHERE [id] = @id");
  const category = result.recordset[0];
  if (!category) throw new Error("Category not found after update");
  return category;
}

export async function deleteAdminCategory(id: number) {
  const db = await requiredPool();
  await db.request().input("id", sql.Int, id)
    .query("UPDATE [dbo].[categories] SET [isActive] = 0, [updatedAt] = SYSUTCDATETIME() WHERE [id] = @id");
  return { success: true } as const;
}

export async function listAdminOrders() {
  const db = await getDb();
  if (!db) return [];
  const result = await db.request().query<Order>("SELECT * FROM [dbo].[orders] ORDER BY [createdAt] DESC");
  const orders = result.recordset;
  if (!orders.length) return [];
  const itemsRequest = db.request();
  const placeholders = bindIds(itemsRequest, orders.map(order => order.id));
  const itemsResult = await itemsRequest.query<OrderItem>(
    `SELECT * FROM [dbo].[orderItems] WHERE [orderId] IN (${placeholders})`,
  );
  const itemsByOrder = new Map<number, OrderItem[]>();
  for (const item of itemsResult.recordset) {
    itemsByOrder.set(item.orderId, [...(itemsByOrder.get(item.orderId) || []), item]);
  }
  return orders.map(order => ({ ...order, items: itemsByOrder.get(order.id) || [] }));
}

export async function updateAdminOrderStatus(
  id: number,
  status: "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled",
  paymentStatus?: "pending" | "awaiting_review" | "paid" | "rejected",
): Promise<Order> {
  const db = await requiredPool();
  const request = db.request().input("id", sql.Int, id).input("status", sql.NVarChar(24), status);
  const paymentUpdate = paymentStatus ? ", [paymentStatus] = @paymentStatus" : "";
  if (paymentStatus) request.input("paymentStatus", sql.NVarChar(24), paymentStatus);
  await request.query(`
    UPDATE [dbo].[orders]
    SET [status] = @status${paymentUpdate}, [updatedAt] = SYSUTCDATETIME()
    WHERE [id] = @id
  `);
  const result = await db.request().input("id", sql.Int, id)
    .query<Order>("SELECT * FROM [dbo].[orders] WHERE [id] = @id");
  const order = result.recordset[0];
  if (!order) throw new Error("Order not found after update");
  return order;
}

export async function listAdminUsers() {
  const db = await getDb();
  if (!db) return [];
  const result = await db.request().query<Pick<User, "id" | "name" | "email" | "role" | "createdAt" | "lastSignedIn">>(`
    SELECT [id], [name], [email], [role], [createdAt], [lastSignedIn]
    FROM [dbo].[users] ORDER BY [createdAt] DESC
  `);
  return result.recordset;
}

export async function uploadAdminProductImage(input: {
  dataBase64: string;
  originalName: string;
  mimeType: string;
  size: number;
}) {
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
  const result = await db.request()
    .query<Pick<Category, "name" | "slug">>(`
      SELECT [name], [slug] FROM [dbo].[categories]
      WHERE [isActive] = 1 ORDER BY [name]
    `);
  return result.recordset.map(row => ({
    ...row,
    name: normalizeCatalogCategoryNames([row])[0] || row.name,
  }));
}
