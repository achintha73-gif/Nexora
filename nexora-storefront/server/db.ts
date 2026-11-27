import * as mysqlBackend from "./db.mysql";
import { ENV } from "./_core/env";

type DatabaseBackend = Omit<
  typeof mysqlBackend,
  | "getDb"
  | "clampCartQuantity"
  | "normalizeCatalogCategoryNames"
  | "isValidAdminOrderStatus"
  | "normalizeAdminProductInput"
>;

let sqlServerBackend: Promise<DatabaseBackend> | undefined;

async function getBackend(): Promise<DatabaseBackend> {
  if (ENV.databaseProvider.toLowerCase() !== "sqlserver") return mysqlBackend;
  if (!sqlServerBackend) sqlServerBackend = import("./db.sqlserver");
  return sqlServerBackend;
}

export type { AdminProductInput, CreateOrderInput } from "./db.mysql";
export {
  clampCartQuantity,
  isValidAdminOrderStatus,
  normalizeAdminProductInput,
  normalizeCatalogCategoryNames,
} from "./db.mysql";

export const upsertUser: typeof mysqlBackend.upsertUser = async (...args) => (await getBackend()).upsertUser(...args);
export const getUserByOpenId: typeof mysqlBackend.getUserByOpenId = async (...args) => (await getBackend()).getUserByOpenId(...args);
export const listCatalogProducts: typeof mysqlBackend.listCatalogProducts = async (...args) => (await getBackend()).listCatalogProducts(...args);
export const getCatalogProductsByIds: typeof mysqlBackend.getCatalogProductsByIds = async (...args) => (await getBackend()).getCatalogProductsByIds(...args);
export const createPersistentOrder: typeof mysqlBackend.createPersistentOrder = async (...args) => (await getBackend()).createPersistentOrder(...args);
export const getPayHereOrderPaymentStatus: typeof mysqlBackend.getPayHereOrderPaymentStatus = async (...args) => (await getBackend()).getPayHereOrderPaymentStatus(...args);
export const updatePayHereOrderPaymentStatus: typeof mysqlBackend.updatePayHereOrderPaymentStatus = async (...args) => (await getBackend()).updatePayHereOrderPaymentStatus(...args);
export const getUserOrders: typeof mysqlBackend.getUserOrders = async (...args) => (await getBackend()).getUserOrders(...args);
export const createPaymentSlip: typeof mysqlBackend.createPaymentSlip = async (...args) => (await getBackend()).createPaymentSlip(...args);
export const getUserWishlist: typeof mysqlBackend.getUserWishlist = async (...args) => (await getBackend()).getUserWishlist(...args);
export const toggleUserWishlist: typeof mysqlBackend.toggleUserWishlist = async (...args) => (await getBackend()).toggleUserWishlist(...args);
export const getUserCart: typeof mysqlBackend.getUserCart = async (...args) => (await getBackend()).getUserCart(...args);
export const saveUserCart: typeof mysqlBackend.saveUserCart = async (...args) => (await getBackend()).saveUserCart(...args);
export const listAdminProducts: typeof mysqlBackend.listAdminProducts = async (...args) => (await getBackend()).listAdminProducts(...args);
export const createAdminProduct: typeof mysqlBackend.createAdminProduct = async (...args) => (await getBackend()).createAdminProduct(...args);
export const updateAdminProduct: typeof mysqlBackend.updateAdminProduct = async (...args) => (await getBackend()).updateAdminProduct(...args);
export const deleteAdminProduct: typeof mysqlBackend.deleteAdminProduct = async (...args) => (await getBackend()).deleteAdminProduct(...args);
export const listAdminCategories: typeof mysqlBackend.listAdminCategories = async (...args) => (await getBackend()).listAdminCategories(...args);
export const createAdminCategory: typeof mysqlBackend.createAdminCategory = async (...args) => (await getBackend()).createAdminCategory(...args);
export const updateAdminCategory: typeof mysqlBackend.updateAdminCategory = async (...args) => (await getBackend()).updateAdminCategory(...args);
export const deleteAdminCategory: typeof mysqlBackend.deleteAdminCategory = async (...args) => (await getBackend()).deleteAdminCategory(...args);
export const listAdminOrders: typeof mysqlBackend.listAdminOrders = async (...args) => (await getBackend()).listAdminOrders(...args);
export const updateAdminOrderStatus: typeof mysqlBackend.updateAdminOrderStatus = async (...args) => (await getBackend()).updateAdminOrderStatus(...args);
export const listAdminUsers: typeof mysqlBackend.listAdminUsers = async (...args) => (await getBackend()).listAdminUsers(...args);
export const uploadAdminProductImage: typeof mysqlBackend.uploadAdminProductImage = async (...args) => (await getBackend()).uploadAdminProductImage(...args);
export const listCatalogCategories: typeof mysqlBackend.listCatalogCategories = async (...args) => (await getBackend()).listCatalogCategories(...args);
