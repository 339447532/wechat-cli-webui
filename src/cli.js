import { spawn } from "node:child_process";

export function sanitizeOutput(text = "") {
  return String(text)
    .replace(/(enc_key=)[0-9a-f]{64}/gi, "$1<redacted>")
    .replace(/("enc_key"\s*:\s*")[0-9a-f]{64}/gi, "$1<redacted>")
    .replace(/(salt=)[0-9a-f]{32}/gi, "$1<redacted>")
    .replace(/("salt"\s*:\s*")[0-9a-f]{32}/gi, "$1<redacted>");
}

export function runCli(args, options = {}) {
  const {
    cliBin = "wechat-cli",
    timeoutMs = 120000,
    parseJson = true,
    env = process.env
  } = options;

  return new Promise((resolve, reject) => {
    const child = spawn(cliBin, args, {
      shell: false,
      env: {
        ...env,
        PYTHONUNBUFFERED: "1"
      }
    });

    let stdout = "";
    let stderr = "";
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill("SIGTERM");
      const error = new Error(`命令执行超时：${timeoutMs}ms`);
      error.statusCode = 504;
      error.stdout = sanitizeOutput(stdout);
      error.stderr = sanitizeOutput(stderr);
      reject(error);
    }, timeoutMs);

    child.stdout.on("data", chunk => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", chunk => {
      stderr += chunk.toString();
    });

    child.on("error", error => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      error.statusCode = 500;
      error.stderr = sanitizeOutput(stderr || error.message);
      reject(error);
    });

    child.on("close", code => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);

      const safeStdout = sanitizeOutput(stdout.trim());
      const safeStderr = sanitizeOutput(stderr.trim());

      if (code !== 0) {
        const error = new Error(safeStderr || safeStdout || `wechat-cli 退出码：${code}`);
        error.statusCode = 502;
        error.exitCode = code;
        error.stdout = safeStdout;
        error.stderr = safeStderr;
        reject(error);
        return;
      }

      if (!parseJson) {
        resolve({
          type: "text",
          data: safeStdout,
          stderr: safeStderr
        });
        return;
      }

      try {
        resolve({
          type: "json",
          data: safeStdout ? JSON.parse(safeStdout) : null,
          stderr: safeStderr
        });
      } catch (parseError) {
        parseError.statusCode = 502;
        parseError.message = `CLI 输出不是合法 JSON：${parseError.message}`;
        parseError.stdout = safeStdout;
        parseError.stderr = safeStderr;
        reject(parseError);
      }
    });
  });
}
