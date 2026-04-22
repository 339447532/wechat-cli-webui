export const MESSAGE_TYPES = [
  "text",
  "image",
  "voice",
  "video",
  "sticker",
  "location",
  "link",
  "file",
  "call",
  "system"
];

export const OUTPUT_FORMATS = ["json", "text"];
export const EXPORT_FORMATS = ["markdown", "txt"];
export const FAVORITE_TYPES = ["text", "image", "article", "card", "video"];

export const COMMANDS = [
  {
    name: "init",
    method: "POST",
    path: "/api/init",
    description: "初始化 wechat-cli，提取密钥并生成配置。macOS/Linux 可能需要在终端手动 sudo。"
  },
  {
    name: "sessions",
    method: "POST",
    path: "/api/sessions",
    description: "获取最近会话列表。"
  },
  {
    name: "history",
    method: "POST",
    path: "/api/history",
    description: "读取指定联系人或群聊的聊天记录。"
  },
  {
    name: "search",
    method: "POST",
    path: "/api/search",
    description: "按关键词搜索消息，可限定一个或多个聊天对象。"
  },
  {
    name: "contacts",
    method: "POST",
    path: "/api/contacts",
    description: "搜索联系人或查看联系人详情。"
  },
  {
    name: "members",
    method: "POST",
    path: "/api/members",
    description: "查询群聊成员列表。"
  },
  {
    name: "stats",
    method: "POST",
    path: "/api/stats",
    description: "获取聊天统计，包括消息数量、类型分布、发言排行和活跃分布。"
  },
  {
    name: "export",
    method: "POST",
    path: "/api/export",
    description: "导出聊天记录为 Markdown 或纯文本。"
  },
  {
    name: "favorites",
    method: "POST",
    path: "/api/favorites",
    description: "查询微信收藏。"
  },
  {
    name: "unread",
    method: "POST",
    path: "/api/unread",
    description: "查看未读会话。"
  },
  {
    name: "new-messages",
    method: "POST",
    path: "/api/new-messages",
    description: "获取自上次调用以来的新消息。"
  }
];

export function ensureChoice(name, value, choices) {
  if (value === undefined || value === null || value === "") return undefined;
  if (!choices.includes(value)) {
    throw Object.assign(new Error(`${name} 必须是以下值之一：${choices.join(", ")}`), {
      statusCode: 400
    });
  }
  return value;
}

export function toInteger(name, value, defaultValue, { min = 0, max = 5000 } = {}) {
  if (value === undefined || value === null || value === "") return defaultValue;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw Object.assign(new Error(`${name} 必须是 ${min} 到 ${max} 之间的整数`), {
      statusCode: 400
    });
  }
  return parsed;
}

export function toBoolean(value) {
  if (value === true || value === "true" || value === "1" || value === "on") return true;
  return false;
}

export function collectArray(value) {
  if (value === undefined || value === null || value === "") return [];
  return Array.isArray(value) ? value.filter(Boolean) : [value];
}

export function addOption(args, flag, value) {
  if (value === undefined || value === null || value === "") return;
  args.push(flag, String(value));
}

export function addFlag(args, flag, enabled) {
  if (enabled) args.push(flag);
}

export function globalArgs(input = {}) {
  const args = [];
  addOption(args, "--config", input.config);
  return args;
}

export function buildCommand(command, input = {}) {
  const args = globalArgs(input);

  switch (command) {
    case "init": {
      args.push("init");
      addOption(args, "--db-dir", input.dbDir);
      addFlag(args, "--force", toBoolean(input.force));
      addFlag(args, "--all", toBoolean(input.all));
      return { args, parseJson: false };
    }

    case "sessions": {
      args.push("sessions");
      addOption(args, "--limit", toInteger("limit", input.limit, 20, { min: 1, max: 500 }));
      addOption(args, "--format", ensureChoice("format", input.format || "json", OUTPUT_FORMATS));
      return { args, parseJson: (input.format || "json") === "json" };
    }

    case "history": {
      if (!input.chatName) throw Object.assign(new Error("chatName 不能为空"), { statusCode: 400 });
      args.push("history", input.chatName);
      addOption(args, "--limit", toInteger("limit", input.limit, 50, { min: 1, max: 1000 }));
      addOption(args, "--offset", toInteger("offset", input.offset, 0, { min: 0, max: 1000000 }));
      addOption(args, "--start-time", input.startTime);
      addOption(args, "--end-time", input.endTime);
      addOption(args, "--format", ensureChoice("format", input.format || "json", OUTPUT_FORMATS));
      addOption(args, "--type", ensureChoice("type", input.type, MESSAGE_TYPES));
      addFlag(args, "--media", toBoolean(input.media));
      return { args, parseJson: (input.format || "json") === "json" };
    }

    case "search": {
      if (!input.keyword) throw Object.assign(new Error("keyword 不能为空"), { statusCode: 400 });
      args.push("search", input.keyword);
      for (const chat of collectArray(input.chat)) addOption(args, "--chat", chat);
      addOption(args, "--start-time", input.startTime);
      addOption(args, "--end-time", input.endTime);
      addOption(args, "--limit", toInteger("limit", input.limit, 20, { min: 1, max: 500 }));
      addOption(args, "--offset", toInteger("offset", input.offset, 0, { min: 0, max: 1000000 }));
      addOption(args, "--format", ensureChoice("format", input.format || "json", OUTPUT_FORMATS));
      addOption(args, "--type", ensureChoice("type", input.type, MESSAGE_TYPES));
      return { args, parseJson: (input.format || "json") === "json" };
    }

    case "contacts": {
      args.push("contacts");
      addOption(args, "--query", input.query);
      addOption(args, "--detail", input.detail);
      addOption(args, "--limit", toInteger("limit", input.limit, 50, { min: 1, max: 500 }));
      addOption(args, "--format", ensureChoice("format", input.format || "json", OUTPUT_FORMATS));
      return { args, parseJson: (input.format || "json") === "json" };
    }

    case "members": {
      if (!input.groupName) throw Object.assign(new Error("groupName 不能为空"), { statusCode: 400 });
      args.push("members", input.groupName);
      addOption(args, "--format", ensureChoice("format", input.format || "json", OUTPUT_FORMATS));
      return { args, parseJson: (input.format || "json") === "json" };
    }

    case "stats": {
      if (!input.chatName) throw Object.assign(new Error("chatName 不能为空"), { statusCode: 400 });
      args.push("stats", input.chatName);
      addOption(args, "--start-time", input.startTime);
      addOption(args, "--end-time", input.endTime);
      addOption(args, "--format", ensureChoice("format", input.format || "json", OUTPUT_FORMATS));
      return { args, parseJson: (input.format || "json") === "json" };
    }

    case "export": {
      if (!input.chatName) throw Object.assign(new Error("chatName 不能为空"), { statusCode: 400 });
      const fmt = ensureChoice("format", input.format || "markdown", EXPORT_FORMATS);
      args.push("export", input.chatName);
      addOption(args, "--format", fmt);
      addOption(args, "--output", input.output);
      addOption(args, "--start-time", input.startTime);
      addOption(args, "--end-time", input.endTime);
      addOption(args, "--limit", toInteger("limit", input.limit, 500, { min: 1, max: 10000 }));
      return { args, parseJson: false };
    }

    case "favorites": {
      args.push("favorites");
      addOption(args, "--limit", toInteger("limit", input.limit, 20, { min: 1, max: 500 }));
      addOption(args, "--type", ensureChoice("type", input.type, FAVORITE_TYPES));
      addOption(args, "--query", input.query);
      addOption(args, "--format", ensureChoice("format", input.format || "json", OUTPUT_FORMATS));
      return { args, parseJson: (input.format || "json") === "json" };
    }

    case "unread": {
      args.push("unread");
      addOption(args, "--limit", toInteger("limit", input.limit, 50, { min: 1, max: 500 }));
      addOption(args, "--format", ensureChoice("format", input.format || "json", OUTPUT_FORMATS));
      return { args, parseJson: (input.format || "json") === "json" };
    }

    case "new-messages": {
      args.push("new-messages");
      addOption(args, "--format", ensureChoice("format", input.format || "json", OUTPUT_FORMATS));
      return { args, parseJson: (input.format || "json") === "json" };
    }

    default:
      throw Object.assign(new Error(`不支持的命令：${command}`), { statusCode: 404 });
  }
}
