import fs from "node:fs";
import path from "node:path";

export function loadDotEnv(filePath = path.resolve(process.cwd(), ".env")) {
  if (!fs.existsSync(filePath)) return;

  const content = fs.readFileSync(filePath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;

    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

export function appConfig() {
  return {
    host: process.env.HOST || "127.0.0.1",
    port: Number(process.env.PORT || 3088),
    cliBin: process.env.WECHAT_CLI_BIN || "wechat-cli",
    apiKey: process.env.API_KEY || "",
    commandTimeoutMs: Number(process.env.COMMAND_TIMEOUT_MS || 120000)
  };
}
