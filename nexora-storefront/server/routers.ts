import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { ENV } from "./_core/env";
import { isConfiguredLocalAdminUser } from "./_core/localAdminCredentials";
import { TRPCError } from "@trpc/server";
import {
  createPaymentSlip,
  createPersistentOrder,
  getPayHereOrderPaymentStatus,
  getUserCart,
  getUserOrders,
  getUserWishlist,
  listCatalogProducts,
  listCatalogCategories,
  saveUserCart,
  toggleUserWishlist,
  listAdminProducts,
  isValidAdminOrderStatus,
  createAdminProduct,
  updateAdminProduct,
  deleteAdminProduct,
  listAdminCategories,
  createAdminCategory,
  updateAdminCategory,
  deleteAdminCategory,
  listAdminOrders,
  updateAdminOrderStatus,
  updatePayHereOrderPaymentStatus,
  uploadAdminProductImage,
} from "./db";
import {
  assertPayHereConfigured,
  createPayHereCheckout,
} from "./payhere";

const cartItemInput = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(20),
  color: z.string().trim().max(80).optional(),
});

const createOrderInput = z.object({
  customerName: z.string().trim().min(2).max(160),
  phone: z.string().trim().min(7).max(32),
  email: z.string().email().max(320).optional().or(z.literal("")),
  addressLine: z.string().trim().min(5),
  city: z.string().trim().min(2).max(100),
  district: z.string().trim().min(2).max(100),
  notes: z.string().max(2000).optional(),
  paymentMethod: z.enum(["cod", "bank_transfer", "card"]),
  shippingProvider: z.enum(["sl_post", "domex"]).optional(),
  items: z.array(cartItemInput).min(1).max(100),
}).superRefine((input, context) => {
  if (input.paymentMethod === "cod" && !input.shippingProvider) {
    context.addIssue({ code: "custom", path: ["shippingProvider"], message: "Choose a courier for cash on delivery." });
  }
  if (input.paymentMethod === "card" && !input.email) {
    context.addIssue({ code: "custom", path: ["email"], message: "A valid email is required for PayHere." });
  }
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(({ ctx }) => {
      const user = ctx.user;
      if (
        user &&
        user.role === "admin" &&
        !isConfiguredLocalAdminUser(
          user,
          ENV.localAdminEmail,
          ENV.localAdminPasswordHash,
        )
      ) {
        return { ...user, role: "user" as const };
      }
      return user;
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  catalog: router({
    list: publicProcedure.query(async () => listCatalogProducts()),
    categories: publicProcedure.query(async () => listCatalogCategories()),
  }),
  wishlist: router({
    list: protectedProcedure.query(({ ctx }) => getUserWishlist(ctx.user.id)),
    toggle: protectedProcedure.input(z.object({ productId: z.number().int().positive() })).mutation(({ ctx, input }) => toggleUserWishlist(ctx.user.id, input.productId)),
  }),
  cart: router({
    list: protectedProcedure.query(({ ctx }) => getUserCart(ctx.user.id)),
    save: protectedProcedure.input(z.object({ items: z.array(cartItemInput).max(100) })).mutation(({ ctx, input }) => saveUserCart(ctx.user.id, input.items)),
  }),
  orders: router({
    list: protectedProcedure.query(({ ctx }) => getUserOrders(ctx.user.id)),
    paymentStatus: publicProcedure.input(z.object({
      orderNumber: z.string().min(1).max(40),
      uploadToken: z.string().length(64),
    })).query(({ input }) => getPayHereOrderPaymentStatus(input.orderNumber, input.uploadToken)),
    create: publicProcedure.input(createOrderInput).mutation(async ({ ctx, input }) => {
      if (input.paymentMethod === "card") assertPayHereConfigured();
      const order = await createPersistentOrder({ ...input, userId: ctx.user?.id });
      if (input.paymentMethod !== "card") return order;
      return {
        ...order,
        payhere: createPayHereCheckout({
          orderNumber: order.orderNumber,
          amount: order.total,
          customerName: input.customerName,
          email: input.email || "",
          phone: input.phone,
          address: input.addressLine,
          city: input.city,
        }),
      };
    }),
    addPaymentSlip: publicProcedure.input(z.object({
      orderId: z.number().int().positive(),
      uploadToken: z.string().length(64).optional(),
      dataBase64: z.string().min(1),
      originalName: z.string().min(1).max(255),
      mimeType: z.string().min(1).max(120),
      size: z.number().int().positive().max(5 * 1024 * 1024),
    })).mutation(({ ctx, input }) => createPaymentSlip({ ...input, userId: ctx.user?.id })),
  }),
  admin: router({
    products: router({
      uploadImage: adminProcedure.input(z.object({ dataBase64: z.string().min(1), originalName: z.string().min(1).max(255), mimeType: z.string().min(1).max(120), size: z.number().int().positive().max(8 * 1024 * 1024) })).mutation(({ input }) => uploadAdminProductImage(input)),
      list: adminProcedure.query(() => listAdminProducts()),
      create: adminProcedure.input(z.object({
        slug: z.string().trim().min(2).max(180), name: z.string().trim().min(2).max(255), category: z.string().trim().min(2).max(120), brand: z.string().trim().max(120).optional(), sku: z.string().trim().max(120).optional(), description: z.string().trim().min(10), price: z.number().int().nonnegative(), compareAtPrice: z.number().int().nonnegative(), badge: z.string().trim().max(80).optional(), stock: z.number().int().nonnegative(), image: z.string().min(1).max(1000), images: z.array(z.string().min(1).max(1000)).max(10).optional(), colors: z.array(z.string().trim().max(80)).max(20).optional(), variants: z.array(z.string().trim().max(160)).max(20).optional(), specs: z.array(z.string().trim().max(240)).max(40).optional(), tags: z.array(z.string().trim().max(80)).max(40).optional(), featured: z.boolean().optional(), bestSeller: z.boolean().optional(), newArrival: z.boolean().optional(), isActive: z.boolean().optional(),
      })).mutation(({ input }) => createAdminProduct(input)),
      update: adminProcedure.input(z.object({ id: z.number().int().positive(), data: z.object({
        slug: z.string().trim().min(2).max(180), name: z.string().trim().min(2).max(255), category: z.string().trim().min(2).max(120), brand: z.string().trim().max(120).optional(), sku: z.string().trim().max(120).optional(), description: z.string().trim().min(10), price: z.number().int().nonnegative(), compareAtPrice: z.number().int().nonnegative(), badge: z.string().trim().max(80).optional(), stock: z.number().int().nonnegative(), image: z.string().min(1).max(1000), images: z.array(z.string().min(1).max(1000)).max(10).optional(), colors: z.array(z.string().trim().max(80)).max(20).optional(), variants: z.array(z.string().trim().max(160)).max(20).optional(), specs: z.array(z.string().trim().max(240)).max(40).optional(), tags: z.array(z.string().trim().max(80)).max(40).optional(), featured: z.boolean().optional(), bestSeller: z.boolean().optional(), newArrival: z.boolean().optional(), isActive: z.boolean().optional(),
      }) })).mutation(({ input }) => updateAdminProduct(input.id, input.data)),
      delete: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteAdminProduct(input.id)),
    }),
    categories: router({
      list: adminProcedure.query(() => listAdminCategories()),
      create: adminProcedure.input(z.object({ name: z.string().trim().min(2).max(120), slug: z.string().trim().min(2).max(180) })).mutation(({ input }) => createAdminCategory(input)),
      update: adminProcedure.input(z.object({ id: z.number().int().positive(), name: z.string().trim().min(2).max(120), slug: z.string().trim().min(2).max(180), isActive: z.boolean() })).mutation(({ input }) => updateAdminCategory(input.id, input)),
      delete: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteAdminCategory(input.id)),
    }),
    orders: router({
      list: adminProcedure.query(() => listAdminOrders()),
      updateStatus: adminProcedure.input(z.object({ id: z.number().int().positive(), status: z.enum(["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"]), paymentStatus: z.enum(["pending", "awaiting_review", "paid", "rejected"]).optional() })).mutation(({ input }) => {
        if (!isValidAdminOrderStatus(input.status)) throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid order status" });
        return updateAdminOrderStatus(input.id, input.status, input.paymentStatus);
      }),
    }),
    users: adminProcedure.query(async () => {
      const { listAdminUsers } = await import("./db");
      return listAdminUsers();
    }),
  }),
});

export type AppRouter = typeof appRouter;
