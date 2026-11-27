import "dotenv/config";
import { randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";

const sql = createRequire(import.meta.url)("mssql/msnodesqlv8") as typeof import("mssql");

const server = process.env.SQLSERVER_SERVER || "localhost";
const instanceName = process.env.SQLSERVER_INSTANCE || "SQLEXPRESS2025";
const database = process.env.SQLSERVER_DATABASE || "NexoraLocal";
const login = process.env.SQLSERVER_USER || "nexora_local_app";
const existingPassword = process.env.SQLSERVER_PASSWORD || "";
const password = existingPassword || `${randomBytes(32).toString("base64url")}!Aa1`;
const localHosts = new Set([".", "(local)", "localhost", "127.0.0.1", "::1"]);

if (!localHosts.has(server.toLowerCase())) {
  throw new Error("The SQL Server setup script only provisions a local server.");
}
if (!/^[A-Za-z0-9_]{1,128}$/.test(database)) {
  throw new Error("SQLSERVER_DATABASE must contain only letters, numbers, and underscores.");
}
if (!/^[A-Za-z0-9_]{1,128}$/.test(login)) {
  throw new Error("SQLSERVER_USER must contain only letters, numbers, and underscores.");
}

function createWindowsAuthPool(targetDatabase: string) {
  return new sql.ConnectionPool({
    server,
    database: targetDatabase,
    driver: "ODBC Driver 17 for SQL Server",
    options: {
      instanceName,
      trustedConnection: true,
      trustServerCertificate: true,
      encrypt: false,
    },
  });
}

function updateEnvValue(contents: string, key: string, value: string) {
  const escapedValue = value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r?\n/g, "");
  const assignment = `${key}="${escapedValue}"`;
  const keyLine = new RegExp(`^${key}=.*$`, "m");
  if (keyLine.test(contents)) return contents.replace(keyLine, assignment);
  return `${contents.trimEnd()}${contents.trim() ? "\n" : ""}${assignment}\n`;
}

async function saveLocalDatabaseSettings() {
  const envFile = new URL("../.env", import.meta.url);
  let contents = "";
  try {
    contents = await readFile(envFile, "utf8");
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
  }
  for (const [key, value] of Object.entries({
    DATABASE_PROVIDER: "sqlserver",
    SQLSERVER_SERVER: server,
    SQLSERVER_INSTANCE: instanceName,
    SQLSERVER_DATABASE: database,
    SQLSERVER_USER: login,
    SQLSERVER_PASSWORD: password,
  })) {
    contents = updateEnvValue(contents, key, value);
  }
  await writeFile(envFile, contents, "utf8");
}

async function initialize() {
  const master = await createWindowsAuthPool("master").connect();
  try {
    await master.request().input("database", sql.NVarChar(128), database).query(`
      IF DB_ID(@database) IS NULL
      BEGIN
        DECLARE @createDatabase NVARCHAR(MAX) = N'CREATE DATABASE ' + QUOTENAME(@database);
        EXEC sys.sp_executesql @createDatabase;
      END
    `);

    const loginResult = await master.request().input("login", sql.NVarChar(128), login)
      .query<{ loginId: number | null }>("SELECT SUSER_ID(@login) AS [loginId]");
    if (loginResult.recordset[0]?.loginId != null && !existingPassword) {
      throw new Error("The local SQL login already exists but its password is missing from .env.");
    }
    if (loginResult.recordset[0]?.loginId == null) {
      await master.request()
        .input("login", sql.NVarChar(128), login)
        .input("password", sql.NVarChar(128), password)
        .query(`
          DECLARE @loginName SYSNAME = @login;
          DECLARE @createLogin NVARCHAR(MAX) =
            N'CREATE LOGIN ' + QUOTENAME(@loginName) +
            N' WITH PASSWORD = ' + QUOTENAME(@password, '''') +
            N', CHECK_POLICY = ON, CHECK_EXPIRATION = OFF';
          EXEC sys.sp_executesql @createLogin;
        `);
    }
  } finally {
    await master.close();
  }

  const setupDatabase = await createWindowsAuthPool(database).connect();
  try {
    await setupDatabase.request()
      .input("login", sql.NVarChar(128), login)
      .query(`
        IF USER_ID(@login) IS NULL
        BEGIN
          DECLARE @createUser NVARCHAR(MAX) =
            N'CREATE USER ' + QUOTENAME(@login) + N' FOR LOGIN ' + QUOTENAME(@login);
          EXEC sys.sp_executesql @createUser;
        END;

        IF NOT EXISTS (
          SELECT 1
          FROM sys.database_role_members AS drm
          INNER JOIN sys.database_principals AS rolePrincipal ON rolePrincipal.[principal_id] = drm.[role_principal_id]
          INNER JOIN sys.database_principals AS memberPrincipal ON memberPrincipal.[principal_id] = drm.[member_principal_id]
          WHERE rolePrincipal.[name] = N'db_owner' AND memberPrincipal.[name] = @login
        )
        BEGIN
          DECLARE @addRole NVARCHAR(MAX) =
            N'ALTER ROLE [db_owner] ADD MEMBER ' + QUOTENAME(@login);
          EXEC sys.sp_executesql @addRole;
        END;
      `);

    await saveLocalDatabaseSettings();
  } finally {
    await setupDatabase.close();
  }

  const appDatabase = await new sql.ConnectionPool({
    server,
    database,
    user: login,
    password,
    driver: "ODBC Driver 17 for SQL Server",
    options: {
      instanceName,
      trustServerCertificate: true,
      encrypt: false,
    },
  }).connect();
  try {
    const migration = await readFile(new URL("../drizzle/sqlserver/0001_init.sql", import.meta.url), "utf8");
    const batches = migration.split(/^\s*GO\s*$/gim).map(batch => batch.trim()).filter(Boolean);
    for (const batch of batches) await appDatabase.request().batch(batch);
    await appDatabase.request().query("SELECT 1 AS [ready]");
  } finally {
    await appDatabase.close();
  }
}

initialize()
  .then(() => {
    console.log(`SQL Server database "${database}" is ready. Local connection settings are saved in .env.`);
  })
  .catch(error => {
    console.error("[SQL Server setup] Initialization failed:", error);
    process.exitCode = 1;
  });
