import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { products as fallbackProducts } from "@/data/products";
import { trpc } from "@/lib/trpc";

const StoreContext = createContext(null);
const fallbackCategories = [...new Set(fallbackProducts.map((product) => product.category))];
const repeatedCatalogPhotoPrefixes = [
  "https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb",
  "https://images.unsplash.com/photo-1587033411391-5d9e0b5a4df1",
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e",
];
const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const cartLineKey = (item) => `${item.id}::${item.color || ""}`;

const normalizeProduct = (row) => {
  const fallback = fallbackProducts.find((item) => item.id === row.id) || {};
  const parse = (value, defaultValue) => {
    try { return value ? JSON.parse(value) : defaultValue; } catch { return defaultValue; }
  };
  const image = repeatedCatalogPhotoPrefixes.some((prefix) => row.image?.startsWith(prefix))
    ? fallback.image || row.image
    : row.image || fallback.image;
  return {
    ...fallback,
    ...row,
    image,
    oldPrice: row.compareAtPrice,
    colors: parse(row.colorsJson, fallback.colors || ["Carbon", "Paper"]),
    specs: parse(row.specsJson, fallback.specs || ["Premium materials", "1 year quality promise", "Islandwide delivery"]),
    rating: fallback.rating || 4.8,
    reviews: fallback.reviews || 0,
  };
};

const fileToDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = reject;
  reader.readAsDataURL(file);
});

const normalizeServerOrder = (order) => ({
  id: order.orderNumber,
  date: new Date(order.createdAt).toLocaleDateString("en-LK", { day: "numeric", month: "short", year: "numeric" }),
  items: (order.items || []).map((item) => ({ id: item.productId, name: item.productName, color: item.color || "", price: item.unitPrice, quantity: item.quantity })),
  total: order.total,
  status: order.status,
  paymentStatus: order.paymentStatus,
});

export function StoreProvider({ children }) {
  const [cart, setCart] = useState(() => read("nexora-cart", []));
  const [wishlist, setWishlist] = useState(() => read("nexora-wishlist", []));
  const [user, setUser] = useState(() => read("nexora-user", null));
  const [orders, setOrders] = useState(() => read("nexora-orders", []));
  const hydratedCartFor = useRef(null);
  const authQuery = trpc.auth.me.useQuery();
  const catalogQuery = trpc.catalog.list.useQuery(undefined, { staleTime: 300000 });
  const categoryQuery = trpc.catalog.categories.useQuery(undefined, { staleTime: 300000 });
  const activeUser = authQuery.data;
  const wishlistQuery = trpc.wishlist.list.useQuery(undefined, { enabled: Boolean(activeUser) });
  const serverCartQuery = trpc.cart.list.useQuery(undefined, { enabled: Boolean(activeUser) });
  const serverOrdersQuery = trpc.orders.list.useQuery(undefined, { enabled: Boolean(activeUser) });
  const saveCartMutation = trpc.cart.save.useMutation();
  const toggleWishlistMutation = trpc.wishlist.toggle.useMutation();
  const createOrderMutation = trpc.orders.create.useMutation();
  const addPaymentSlipMutation = trpc.orders.addPaymentSlip.useMutation();
  const utils = trpc.useUtils();
  const logoutMutation = trpc.auth.logout.useMutation();
  const catalogProducts = catalogQuery.data?.length ? catalogQuery.data.map(normalizeProduct) : fallbackProducts;
  const catalogCategories = categoryQuery.data?.length ? categoryQuery.data.map((category) => category.name) : fallbackCategories;

  useEffect(() => {
    if (!activeUser || !serverCartQuery.isSuccess || hydratedCartFor.current === activeUser.id) return;
    hydratedCartFor.current = activeUser.id;
    const serverItems = (serverCartQuery.data || []).map((entry) => ({ ...normalizeProduct(entry.product), color: entry.color || "", quantity: entry.quantity }));
    const mergedMap = new Map(serverItems.map((item) => [cartLineKey(item), item]));
    for (const localItem of cart) {
      const key = cartLineKey(localItem);
      const serverItem = mergedMap.get(key);
      mergedMap.set(key, serverItem ? { ...serverItem, quantity: Math.min(20, serverItem.quantity + localItem.quantity) } : localItem);
    }
    const remainingStock = new Map();
    const mergedItems = Array.from(mergedMap.values()).map((item) => {
      const available = Math.min(20, Number.isFinite(Number(item.stock)) ? Number(item.stock) : 999);
      const remaining = Math.max(0, available - (remainingStock.get(item.id) || 0));
      const quantity = Math.min(item.quantity, remaining);
      remainingStock.set(item.id, (remainingStock.get(item.id) || 0) + quantity);
      return { ...item, quantity };
    }).filter((item) => item.quantity > 0);
    setCart(mergedItems);
    localStorage.setItem("nexora-cart", JSON.stringify(mergedItems));
    saveCartMutation.mutate({ items: mergedItems.map((item) => ({ productId: item.id, quantity: item.quantity, color: item.color || "" })) });
  }, [activeUser, serverCartQuery.isSuccess, serverCartQuery.data]);

  useEffect(() => {
    if (!activeUser || !serverOrdersQuery.isSuccess) return;
    const next = (serverOrdersQuery.data || []).map(normalizeServerOrder);
    setOrders(next);
    localStorage.setItem("nexora-orders", JSON.stringify(next));
  }, [activeUser, serverOrdersQuery.isSuccess, serverOrdersQuery.data]);

  const persist = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const syncCart = (next) => {
    if (activeUser?.id) saveCartMutation.mutate({ items: next.map((item) => ({ productId: item.id, quantity: item.quantity, color: item.color || "" })) });
  };
  const addToCart = (product, quantity = 1, color = "") => {
    const key = cartLineKey({ id: product.id, color });
    const existing = cart.find((item) => cartLineKey(item) === key);
    const amount = Math.max(1, Math.min(20, Math.floor(quantity)));
    const available = Math.min(20, Number.isFinite(Number(product.stock)) ? Number(product.stock) : 999);
    const productQuantity = cart.filter((item) => item.id === product.id).reduce((sum, item) => sum + item.quantity, 0);
    if (productQuantity + amount > available) { toast.error("Stock limit reached", { description: `${product.name} has ${available} available.` }); return false; }
    const requested = (existing?.quantity || 0) + amount;
    const next = existing
      ? cart.map((item) => cartLineKey(item) === key ? { ...item, quantity: requested } : item)
      : [...cart, { ...product, color, quantity: amount }];
    setCart(next); persist("nexora-cart", next); syncCart(next); toast.success("Added to cart", { description: product.name }); return true;
  };
  const updateQuantity = (key, quantity) => {
    const product = cart.find((item) => cartLineKey(item) === key);
    if (!product) return;
    const available = Math.min(20, Number.isFinite(Number(product.stock)) ? Number(product.stock) : 999);
    const otherQuantity = cart.filter((item) => item.id === product.id && cartLineKey(item) !== key).reduce((sum, item) => sum + item.quantity, 0);
    const maxForLine = Math.max(1, available - otherQuantity);
    const nextQuantity = Math.min(maxForLine, Math.max(1, Math.floor(quantity)));
    if (nextQuantity < quantity) toast.error("Stock limit reached", { description: `${product.name} has ${available} available across all colors.` });
    const next = cart.map((item) => cartLineKey(item) === key ? { ...item, quantity: nextQuantity } : item);
    setCart(next); persist("nexora-cart", next); syncCart(next);
  };
  const removeFromCart = (key) => { const next = cart.filter((item) => cartLineKey(item) !== key); setCart(next); persist("nexora-cart", next); syncCart(next); toast("Item removed"); };
  const clearCart = () => { setCart([]); persist("nexora-cart", []); syncCart([]); };
  const serverWishlist = wishlistQuery.isSuccess ? (wishlistQuery.data || []).map((entry) => normalizeProduct(entry.product)) : null;
  const resolvedWishlist = activeUser && serverWishlist ? serverWishlist : wishlist;
  const toggleWishlist = (product) => {
    const exists = resolvedWishlist.some((item) => item.id === product.id);
    const next = exists ? resolvedWishlist.filter((item) => item.id !== product.id) : [...resolvedWishlist, product];
    setWishlist(next); persist("nexora-wishlist", next);
    if (activeUser?.id) toggleWishlistMutation.mutate({ productId: product.id }, { onSuccess: () => utils.wishlist.list.invalidate() });
    toast(exists ? "Removed from wishlist" : "Saved to wishlist", { description: product.name });
  };
  const login = (email, password) => {
    if (!email || !password) return { ok: false, error: "Enter your email and password." };
    const stored = read("nexora-registered-user", null);
    if (stored && stored.email === email && stored.password !== password) return { ok: false, error: "That password does not match our records." };
    const next = stored || { fullName: email.split("@")[0], email, phone: "077 123 4567" };
    setUser(next); persist("nexora-user", next); toast.success("Signed in", { description: `Good to see you, ${next.fullName}.` }); return { ok: true };
  };
  const register = (details) => { const next = { fullName: details.fullName, email: details.email, phone: details.phone }; localStorage.setItem("nexora-registered-user", JSON.stringify(details)); setUser(next); persist("nexora-user", next); toast.success("Account created"); return { ok: true }; };
  const logout = async () => {
    try {
      await logoutMutation.mutateAsync();
    } catch (error) {
      console.error("[Auth] Sign-out failed:", error);
      toast.error("Unable to sign out. Please try again.");
      return false;
    }

    try { sessionStorage.removeItem("manus-cookie"); } catch {}
    setUser(null);
    localStorage.removeItem("nexora-user");
    utils.auth.me.setData(undefined, null);
    void utils.auth.me.invalidate().catch((error) => {
      console.error("[Auth] Failed to refresh after sign-out:", error);
    });
    toast("Signed out");
    return true;
  };
  const createOrder = async (details, paymentSlip) => {
    const result = await createOrderMutation.mutateAsync({
      customerName: details.fullName,
      phone: details.phone,
      email: details.email || undefined,
      addressLine: [details.address, details.city, details.postal].filter(Boolean).join(", "),
      city: details.city,
      district: details.district,
      notes: details.notes || undefined,
      paymentMethod: details.paymentMethod === "bank" ? "bank_transfer" : details.paymentMethod,
      shippingProvider: details.paymentMethod === "cod" ? details.shippingProvider : undefined,
      items: cart.map((item) => ({ productId: item.id, quantity: item.quantity, color: item.color || "" })),
    });
    if (paymentSlip && details.paymentMethod === "bank") {
      const dataBase64 = await fileToDataUrl(paymentSlip);
      await addPaymentSlipMutation.mutateAsync({ orderId: result.orderId, uploadToken: result.uploadToken, dataBase64, originalName: paymentSlip.name, mimeType: paymentSlip.type, size: paymentSlip.size });
    }
    const order = { id: result.orderNumber, date: new Date().toLocaleDateString("en-LK", { day: "numeric", month: "short", year: "numeric" }), items: cart, details, total: result.total, status: "pending", paymentStatus: details.paymentMethod === "bank" ? "awaiting_review" : "pending", shippingProvider: result.shippingProvider, serverOrderId: result.orderId };
    const next = [order, ...orders.filter((item) => item.id !== order.id)];
    setOrders(next); persist("nexora-orders", next); clearCart();
    await utils.orders.list.invalidate();
    return { ...order, uploadToken: result.uploadToken, payhere: result.payhere };
  };
  const totals = useMemo(() => { const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0); const delivery = cart.length ? 350 : 0; return { subtotal, delivery, total: subtotal + delivery }; }, [cart]);
  const resolvedUser = activeUser ? { fullName: activeUser.name || activeUser.email?.split("@")[0] || "NEXORA customer", email: activeUser.email || "", phone: user?.phone || "" } : user;
  const value = { cart, wishlist: resolvedWishlist, user: resolvedUser, orders, totals, addToCart, updateQuantity, removeFromCart, clearCart, toggleWishlist, login, register, logout, createOrder, products: catalogProducts, categories: catalogCategories, persistence: { catalog: !catalogQuery.isLoading, cart: !activeUser || serverCartQuery.isSuccess, wishlist: !activeUser || wishlistQuery.isSuccess, orders: !activeUser || serverOrdersQuery.isSuccess, authenticated: Boolean(activeUser), savingOrder: createOrderMutation.isPending || addPaymentSlipMutation.isPending, orderError: createOrderMutation.error || addPaymentSlipMutation.error } };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
export const useStore = () => useContext(StoreContext);
