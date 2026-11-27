export const ENV = {
  appId: process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.JWT_SECRET ?? "",
  databaseProvider: process.env.DATABASE_PROVIDER ?? "mysql",
  databaseUrl: process.env.DATABASE_URL ?? "",
  // This installation has one administrator identity. Keep this fixed so an
  // environment typo or a second configured address cannot grant admin access.
  localAdminEmail: "nexora@wb.local",
  localAdminPasswordHash: process.env.LOCAL_ADMIN_PASSWORD_HASH ?? "",
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "",
};
