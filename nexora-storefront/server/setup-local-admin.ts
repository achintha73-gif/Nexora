import "dotenv/config";
import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { hashLocalAdminPassword } from "./_core/localAdminCredentials";

const ADMIN_EMAIL = "nexora@wb.local";

function promptHidden(label: string): Promise<string> {
  const input = process.stdin;
  if (!input.isTTY || typeof input.setRawMode !== "function") {
    return Promise.reject(new Error("Run this setup command in an interactive terminal."));
  }

  return new Promise((resolve, reject) => {
    const characters: string[] = [];
    input.setEncoding("utf8");
    input.setRawMode(true);
    input.resume();
    process.stdout.write(label);

    const cleanup = () => {
      input.removeListener("data", onData);
      input.setRawMode(false);
      input.pause();
      process.stdout.write("\n");
    };

    const onData = (chunk: string) => {
      for (const character of chunk) {
        if (character === "\u0003") {
          cleanup();
          reject(new Error("Local admin setup cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          cleanup();
          resolve(characters.join(""));
          return;
        }
        if (character === "\u007f" || character === "\b") {
          characters.pop();
        } else if (character >= " ") {
          characters.push(character);
        }
      }
    };

    input.on("data", onData);
  });
}

function updateEnvValue(contents: string, key: string, value: string) {
  const escapedValue = value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r?\n/g, "");
  const assignment = `${key}="${escapedValue}"`;
  const keyLine = new RegExp(`^${key}=.*$`, "m");
  if (keyLine.test(contents)) return contents.replace(keyLine, assignment);
  return `${contents.trimEnd()}${contents.trim() ? "\n" : ""}${assignment}\n`;
}

async function setupLocalAdmin() {
  const password = await promptHidden("New local admin password (minimum 12 characters): ");
  if (password.length < 12 || password.length > 1024) {
    throw new Error("The password must be between 12 and 1024 characters.");
  }
  const confirmation = await promptHidden("Confirm password: ");
  if (password !== confirmation) throw new Error("Passwords do not match.");

  const passwordHash = await hashLocalAdminPassword(password);
  const sessionSecret = process.env.JWT_SECRET?.trim() || randomBytes(32).toString("base64url");
  const envFile = new URL("../.env", import.meta.url);
  let contents = "";
  try {
    contents = await readFile(envFile, "utf8");
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
  }
  contents = updateEnvValue(contents, "LOCAL_ADMIN_EMAIL", ADMIN_EMAIL);
  contents = updateEnvValue(contents, "LOCAL_ADMIN_PASSWORD_HASH", passwordHash);
  contents = updateEnvValue(contents, "JWT_SECRET", sessionSecret);
  await writeFile(envFile, contents, "utf8");
}

setupLocalAdmin()
  .then(() => {
    console.log("Local admin credentials configured in the ignored .env file. Restart the app before signing in.");
  })
  .catch(error => {
    console.error("[Local admin setup] Failed:", error instanceof Error ? error.message : "Unexpected error");
    process.exitCode = 1;
  });
