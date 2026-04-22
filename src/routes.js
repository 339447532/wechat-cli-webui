import fs from "node:fs";
import path from "node:path";
import express from "express";
import { fileURLToPath } from "node:url";
import { COMMANDS, buildCommand } from "./commands.js";
import { runCli } from "./cli.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

function mergeInput(req, extra = {}) {
  return {
    ...req.query,
    ...(req.body && typeof req.body === "object" ? req.body : {}),
    ...extra
  };
}

function sendCliResult(res, result) {
  res.json({
    ok: true,
    type: result.type,
    data: result.data,
    stderr: result.stderr || ""
  });
}

function commandHandler(commandName, config, extraFromReq = () => ({})) {
  return async (req, res, next) => {
    try {
      const input = mergeInput(req, extraFromReq(req));
      const command = buildCommand(commandName, input);
      const result = await runCli(command.args, {
        cliBin: config.cliBin,
        timeoutMs: config.commandTimeoutMs,
        parseJson: command.parseJson
      });
      sendCliResult(res, result);
    } catch (error) {
      next(error);
    }
  };
}

function optionalAuth(config) {
  return (req, res, next) => {
    if (!req.path.startsWith("/api") || !config.apiKey) {
      next();
      return;
    }

    const header = req.get("authorization") || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (token !== config.apiKey) {
      res.status(401).json({
        ok: false,
        error: {
          message: "未授权：请提供正确的 Authorization: Bearer <API_KEY>"
        }
      });
      return;
    }
    next();
  };
}

export function createRouter(config) {
  const router = express.Router();

  router.use(optionalAuth(config));

  router.get("/api/health", async (req, res, next) => {
    try {
      const version = await runCli(["--version"], {
        cliBin: config.cliBin,
        timeoutMs: Math.max(30000, Math.min(config.commandTimeoutMs, 120000)),
        parseJson: false
      });

      const stateDir = path.join(process.env.HOME || "", ".wechat-cli");
      const configFile = path.join(stateDir, "config.json");
      const keysFile = path.join(stateDir, "all_keys.json");

      res.json({
        ok: true,
        service: "wechat-cli-webui",
        cli: version.data,
        host: config.host,
        port: config.port,
        authEnabled: Boolean(config.apiKey),
        state: {
          configExists: fs.existsSync(configFile),
          keysExists: fs.existsSync(keysFile),
          configFile,
          keysFile
        }
      });
    } catch (error) {
      next(error);
    }
  });

  router.get("/api/commands", (req, res) => {
    res.json({
      ok: true,
      data: COMMANDS
    });
  });

  router.post("/api/init", commandHandler("init", config));

  router.post("/api/sessions", commandHandler("sessions", config));
  router.post("/api/history", commandHandler("history", config));
  router.post("/api/search", commandHandler("search", config));
  router.post("/api/contacts", commandHandler("contacts", config));
  router.post("/api/members", commandHandler("members", config));
  router.post("/api/stats", commandHandler("stats", config));
  router.post("/api/export", commandHandler("export", config));
  router.post("/api/favorites", commandHandler("favorites", config));
  router.post("/api/unread", commandHandler("unread", config));
  router.post("/api/new-messages", commandHandler("new-messages", config));

  // Backward-compatible query/path endpoints. The WebUI and docs use POST JSON.
  router.get("/api/sessions", commandHandler("sessions", config));
  router.get("/api/history/:chatName", commandHandler("history", config, req => ({
    chatName: req.params.chatName
  })));
  router.get("/api/search", commandHandler("search", config));
  router.get("/api/contacts", commandHandler("contacts", config));
  router.get("/api/members/:groupName", commandHandler("members", config, req => ({
    groupName: req.params.groupName
  })));
  router.get("/api/stats/:chatName", commandHandler("stats", config, req => ({
    chatName: req.params.chatName
  })));
  router.get("/api/export/:chatName", commandHandler("export", config, req => ({
    chatName: req.params.chatName
  })));
  router.get("/api/favorites", commandHandler("favorites", config));
  router.get("/api/unread", commandHandler("unread", config));
  router.get("/api/new-messages", commandHandler("new-messages", config));

  router.get("/api-docs", (req, res, next) => {
    try {
      const doc = fs.readFileSync(path.join(projectRoot, "docs", "API_CN.md"), "utf8");
      res.type("html").send(renderMarkdownDoc(doc));
    } catch (error) {
      next(error);
    }
  });

  return router;
}

function renderMarkdownDoc(markdown) {
  const docNav = [
    ["#1-安装与初始化", "安装与初始化"],
    ["#2-会话", "会话"],
    ["#3-聊天记录", "聊天记录"],
    ["#4-搜索", "搜索"],
    ["#5-联系人", "联系人"],
    ["#6-群成员", "群成员"],
    ["#7-统计", "统计"],
    ["#8-收藏", "收藏"],
    ["#9-未读-新增", "未读/新增"],
    ["#10-导出", "导出"],
    ["#辅助接口", "辅助接口"]
  ];

  const html = markdownToHtml(markdown);

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>wechat-cli-webui API 中文文档</title>
  <link rel="stylesheet" href="/styles.css">
</head>
<body class="doc-page">
  <main class="doc-layout">
    <aside class="doc-nav">
      <a class="back-link" href="/">返回 WebUI</a>
      <strong>左侧菜单 API</strong>
      ${docNav.map(([href, label]) => `<a href="${href}">${label}</a>`).join("")}
    </aside>
    <article class="doc-card">${html}</article>
  </main>
</body>
</html>`;
}

function markdownToHtml(markdown) {
  const normalized = markdown.replace(/\r\n/g, "\n").trim();
  const blocks = normalized.split(/\n\n+/);
  const html = [];

  for (const block of blocks) {
    if (/^```/.test(block)) {
      html.push(renderCodeBlock(block));
      continue;
    }

    if (isTableBlock(block)) {
      html.push(renderTable(block));
      continue;
    }

    if (isListBlock(block)) {
      html.push(renderList(block));
      continue;
    }

    html.push(renderParagraphBlock(block));
  }

  return html.join("\n");
}

function renderCodeBlock(block) {
  const match = block.match(/^```([a-zA-Z0-9_-]*)\n([\s\S]*?)\n```$/);
  if (!match) {
    return `<pre><code>${escapeHtml(block)}</code></pre>`;
  }
  const [, lang, code] = match;
  return `<pre><code class="language-${lang || "plain"}">${escapeHtml(code)}</code></pre>`;
}

function isTableBlock(block) {
  const lines = block.split("\n");
  return lines.length >= 2 && lines.every(line => /^\|.*\|$/.test(line.trim())) && /^\|(?:\s*:?-{3,}:?\s*\|)+$/.test(lines[1].trim());
}

function renderTable(block) {
  const lines = block.split("\n").map(line => line.trim()).filter(Boolean);
  const header = splitTableRow(lines[0]);
  const rows = lines.slice(2).map(splitTableRow);

  return [
    '<div class="doc-table-wrap">',
    '<table class="doc-table">',
    '<thead><tr>',
    header.map(cell => `<th>${renderInline(cell)}</th>`).join(""),
    '</tr></thead>',
    '<tbody>',
    rows.map(row => `<tr>${row.map(cell => `<td>${renderInline(cell)}</td>`).join("")}</tr>`).join(""),
    '</tbody></table></div>'
  ].join("");
}

function splitTableRow(line) {
  return line.replace(/^\||\|$/g, "").split("|").map(cell => cell.trim());
}

function isListBlock(block) {
  return block.split("\n").every(line => /^-\s+/.test(line.trim()));
}

function renderList(block) {
  const items = block.split("\n").map(line => line.replace(/^-\s+/, "").trim()).filter(Boolean);
  return `<ul>${items.map(item => `<li>${renderInline(item)}</li>`).join("")}</ul>`;
}

function renderParagraphBlock(block) {
  const lines = block.split("\n").filter(Boolean);
  return lines.map(line => renderLine(line)).join("\n");
}

function renderLine(line) {
  const trimmed = line.trim();
  if (!trimmed) return "";

  if (/^###\s+/.test(trimmed)) {
    const title = trimmed.replace(/^###\s+/, "");
    return `<h3 id="${headingId(title)}">${renderInline(title)}</h3>`;
  }

  if (/^##\s+/.test(trimmed)) {
    const title = trimmed.replace(/^##\s+/, "");
    return `<h2 id="${headingId(title)}">${renderInline(title)}</h2>`;
  }

  if (/^#\s+/.test(trimmed)) {
    const title = trimmed.replace(/^#\s+/, "");
    return `<h1>${renderInline(title)}</h1>`;
  }

  return `<p>${renderInline(trimmed)}</p>`;
}

function renderInline(text) {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function headingId(text) {
  return String(text)
    .replace(/<[^>]+>/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    ok: false,
    error: {
      message: `未找到接口：${req.method} ${req.originalUrl}`
    }
  });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    next(error);
    return;
  }

  const status = error.statusCode || 500;
  res.status(status).json({
    ok: false,
    error: {
      message: error.message || "服务器错误",
      exitCode: error.exitCode,
      stdout: error.stdout,
      stderr: error.stderr
    }
  });
}
