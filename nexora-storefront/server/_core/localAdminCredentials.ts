import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { User } from "../../drizzle/schema";

const PASSWORD_HASH_SCHEME = "scrypt";
const PASSWORD_SALT_BYTES = 16;
const PASSWORD_KEY_BYTES = 64;

export const LOCAL_ADMIN_OPEN_ID_PREFIX = "local_admin_";

function derivePasswordKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, PASSWORD_KEY_BYTES, (error, key) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(Buffer.from(key));
    });
  });
}

export async function hashLocalAdminPassword(password: string): Promise<string> {
  const salt = randomBytes(PASSWORD_SALT_BYTES);
  const key = await derivePasswordKey(password, salt);
  return `${PASSWORD_HASH_SCHEME}$${salt.toString("base64url")}$${key.toString("base64url")}`;
}

function parsePasswordHash(encodedHash: string) {
  const [scheme, saltText, keyText, extra] = encodedHash.split("$");
  if (scheme !== PASSWORD_HASH_SCHEME || !saltText || !keyText || extra !== undefined) return null;

  const salt = Buffer.from(saltText, "base64url");
  const key = Buffer.from(keyText, "base64url");
  if (salt.length !== PASSWORD_SALT_BYTES || key.length !== PASSWORD_KEY_BYTES) return null;

  return { salt, key };
}

export function isLocalAdminPasswordHashConfigured(encodedHash: string): boolean {
  return parsePasswordHash(encodedHash) !== null;
}

export function isConfiguredLocalAdminUser(
  user: Pick<User, "openId" | "email" | "loginMethod" | "role"> | null | undefined,
  adminEmail: string,
  passwordHash: string,
): boolean {
  const normalizedEmail = adminEmail.trim().toLowerCase();
  return Boolean(
    user &&
      normalizedEmail &&
      isLocalAdminPasswordHashConfigured(passwordHash) &&
      user.openId === getLocalAdminOpenId(normalizedEmail) &&
      user.email?.trim().toLowerCase() === normalizedEmail &&
      user.loginMethod === "local" &&
      user.role === "admin",
  );
}

export async function verifyLocalAdminPassword(
  password: string,
  encodedHash: string,
): Promise<boolean> {
  const parsed = parsePasswordHash(encodedHash);
  if (!parsed) return false;

  const candidate = await derivePasswordKey(password, parsed.salt);
  return timingSafeEqual(candidate, parsed.key);
}

export function getLocalAdminOpenId(email: string): string {
  const emailHash = createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
  return `${LOCAL_ADMIN_OPEN_ID_PREFIX}${emailHash.slice(0, 52)}`;
}
