const state = {
  view: "sessions",
  lastResult: "{}"
};

const views = {
  sessions: {
    title: "最近会话",
    endpoint: "POST /api/sessions",
    fields: [
      numberField("limit", "数量", 20),
      formatField()
    ],
    submit: values => request("POST", "/api/sessions", values)
  },
  history: {
    title: "聊天记录",
    endpoint: "POST /api/history",
    fields: [
      textField("chatName", "联系人/群名", "", true),
      numberField("limit", "数量", 50),
      numberField("offset", "偏移", 0),
      textField("startTime", "开始时间", "2026-04-01"),
      textField("endTime", "结束时间", "2026-04-03"),
      typeField(),
      formatField(),
      checkboxField("media", "解析媒体路径")
    ],
    submit: values => request("POST", "/api/history", values)
  },
  search: {
    title: "搜索消息",
    endpoint: "POST /api/search",
    fields: [
      textField("keyword", "关键词", "", true),
      textareaField("chat", "限定聊天（每行一个）"),
      numberField("limit", "数量", 20),
      numberField("offset", "偏移", 0),
      textField("startTime", "开始时间", ""),
      textField("endTime", "结束时间", ""),
      typeField(),
      formatField()
    ],
    submit: values => {
      values.chat = splitLines(values.chat);
      return request("POST", "/api/search", values);
    }
  },
  contacts: {
    title: "联系人",
    endpoint: "POST /api/contacts",
    fields: [
      textField("query", "搜索关键词", ""),
      textField("detail", "详情对象", ""),
      numberField("limit", "数量", 50),
      formatField()
    ],
    submit: values => request("POST", "/api/contacts", values)
  },
  groups: {
    title: "群成员",
    endpoint: "POST /api/members",
    fields: [
      textField("groupName", "群名", "", true),
      formatField()
    ],
    submit: values => request("POST", "/api/members", values)
  },
  stats: {
    title: "聊天统计",
    endpoint: "POST /api/stats",
    fields: [
      textField("chatName", "联系人/群名", "", true),
      textField("startTime", "开始时间", ""),
      textField("endTime", "结束时间", ""),
      formatField()
    ],
    submit: values => request("POST", "/api/stats", values)
  },
  favorites: {
    title: "微信收藏",
    endpoint: "POST /api/favorites",
    fields: [
      numberField("limit", "数量", 20),
      selectField("type", "收藏类型", ["", "text", "image", "article", "card", "video"]),
      textField("query", "关键词", ""),
      formatField()
    ],
    submit: values => request("POST", "/api/favorites", values)
  },
  unread: {
    title: "未读/新增",
    endpoint: "POST /api/unread 或 /api/new-messages",
    fields: [
      selectField("mode", "模式", ["unread", "new-messages"]),
      numberField("limit", "未读数量", 50),
      formatField()
    ],
    submit: values => {
      const mode = values.mode;
      delete values.mode;
      const path = mode === "new-messages" ? "/api/new-messages" : "/api/unread";
      if (mode === "new-messages") delete values.limit;
      return request("POST", path, values);
    }
  },
  export: {
    title: "导出聊天",
    endpoint: "POST /api/export",
    fields: [
      textField("chatName", "联系人/群名", "", true),
      selectField("format", "格式", ["markdown", "txt"]),
      numberField("limit", "数量", 500),
      textField("startTime", "开始时间", ""),
      textField("endTime", "结束时间", ""),
      textField("output", "输出文件路径", "")
    ],
    submit: values => request("POST", "/api/export", values)
  },
};

function textField(name, label, placeholder = "", required = false) {
  return { type: "text", name, label, placeholder, required };
}

function textareaField(name, label) {
  return { type: "textarea", name, label };
}

function numberField(name, label, value) {
  return { type: "number", name, label, value };
}

function checkboxField(name, label) {
  return { type: "checkbox", name, label };
}

function selectField(name, label, options) {
  return { type: "select", name, label, options };
}

function formatField() {
  return selectField("format", "输出格式", ["json", "text"]);
}

function typeField() {
  return selectField("type", "消息类型", ["", "text", "image", "voice", "video", "sticker", "location", "link", "file", "call", "system"]);
}

function renderForm() {
  const view = views[state.view];
  document.querySelector("#viewTitle").textContent = view.title;
  const form = document.querySelector("#commandForm");
  form.innerHTML = "";

  for (const field of view.fields) {
    form.appendChild(renderField(field));
  }

  const submitRow = document.createElement("div");
  submitRow.className = "submit-row";
  submitRow.innerHTML = `<span class="endpoint-chip">${view.endpoint}</span><button type="submit">执行</button>`;
  form.appendChild(submitRow);
}

function renderField(field) {
  if (field.type === "checkbox") {
    const label = document.createElement("label");
    label.className = "check-field";
    label.innerHTML = `<input type="checkbox" name="${field.name}"><span>${field.label}</span>`;
    return label;
  }

  const wrap = document.createElement("label");
  wrap.className = "field";
  const label = document.createElement("span");
  label.textContent = field.label;
  wrap.appendChild(label);

  if (field.type === "select") {
    const select = document.createElement("select");
    select.name = field.name;
    for (const option of field.options) {
      const node = document.createElement("option");
      node.value = option;
      node.textContent = option || "不限";
      select.appendChild(node);
    }
    wrap.appendChild(select);
    return wrap;
  }

  if (field.type === "textarea") {
    const textarea = document.createElement("textarea");
    textarea.name = field.name;
    wrap.appendChild(textarea);
    return wrap;
  }

  const input = document.createElement("input");
  input.name = field.name;
  input.type = field.type;
  if (field.value !== undefined) input.value = field.value;
  if (field.placeholder) input.placeholder = field.placeholder;
  if (field.required) input.required = true;
  wrap.appendChild(input);
  return wrap;
}

function readForm() {
  const form = document.querySelector("#commandForm");
  const formData = new FormData(form);
  const values = {};

  for (const field of views[state.view].fields) {
    if (field.type === "checkbox") {
      values[field.name] = form.querySelector(`[name="${field.name}"]`).checked;
      continue;
    }
    const value = formData.get(field.name);
    if (value !== null && value !== "") values[field.name] = value;
  }

  return values;
}

async function request(method, path, values = {}) {
  let url = path;
  const options = {
    method,
    headers: {}
  };

  if (method === "GET") {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(values)) {
      if (Array.isArray(value)) {
        for (const item of value) params.append(key, item);
      } else if (value !== undefined && value !== "") {
        params.set(key, value);
      }
    }
    const query = params.toString();
    if (query) url += `?${query}`;
  } else {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(values);
  }

  const response = await fetch(url, options);
  const payload = await response.json();
  if (!response.ok || payload.ok === false) {
    const message = payload?.error?.message || `HTTP ${response.status}`;
    const error = new Error(message);
    error.payload = payload;
    throw error;
  }
  return payload;
}

function splitLines(text = "") {
  return text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
}

function setResult(payload, label = "完成") {
  const output = typeof payload === "string" ? payload : JSON.stringify(payload, null, 2);
  state.lastResult = output;
  document.querySelector("#resultOutput").textContent = output;
  document.querySelector("#resultState").textContent = label;
}

async function refreshHealth() {
  try {
    const payload = await request("GET", "/api/health");
    document.querySelector("#healthText").textContent = "服务正常";
    document.querySelector("#cliVersion").textContent = payload.cli || "-";
    document.querySelector("#keysStatus").textContent = payload.state?.keysExists ? "已初始化" : "未找到";
    document.querySelector("#authStatus").textContent = payload.authEnabled ? "开启" : "本机";
  } catch (error) {
    document.querySelector("#healthText").textContent = "服务异常";
    document.querySelector("#cliVersion").textContent = "-";
    document.querySelector("#keysStatus").textContent = "-";
    document.querySelector("#authStatus").textContent = "-";
  }
}

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    state.view = button.dataset.view;
    renderForm();
  });
});

document.querySelector("#commandForm").addEventListener("submit", async event => {
  event.preventDefault();
  const view = views[state.view];
  document.querySelector("#resultState").textContent = "执行中";
  try {
    const payload = await view.submit(readForm());
    setResult(payload, "完成");
  } catch (error) {
    setResult(error.payload || { ok: false, error: { message: error.message } }, "失败");
  }
});

document.querySelector("#copyResult").addEventListener("click", async () => {
  await navigator.clipboard.writeText(state.lastResult);
  document.querySelector("#resultState").textContent = "已复制";
});

document.querySelector("#clearResult").addEventListener("click", () => {
  setResult("{}", "等待执行");
});

document.querySelector("#refreshHealth").addEventListener("click", refreshHealth);

renderForm();
refreshHealth();
