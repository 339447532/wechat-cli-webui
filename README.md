# wechat-cli-webui

`wechat-cli-webui` 是一个本机运行的 Node.js Web 项目，把已初始化可用的 `wechat-cli` 封装成 HTTP API，并提供一个可直接查询微信本地数据的 WebUI。

## 功能

- 覆盖 `wechat-cli` README_CN.md 中的 11 个命令：`init`、`sessions`、`history`、`search`、`contacts`、`members`、`stats`、`export`、`favorites`、`unread`、`new-messages`
- 业务 API 统一使用 `POST` + JSON body 传参；当 CLI 使用 `--format text`、`markdown` 或 `txt` 时，会包装成 `{ "data": "..." }`
- 只通过参数白名单调用 `wechat-cli`，不开放任意 shell 命令
- 默认监听 `127.0.0.1`，避免把本地微信数据暴露到局域网
- 可选 `API_KEY` 鉴权
- 内置中文 API 文档页面：`/api-docs`

## 前置条件

请先确认本机 `wechat-cli` 已安装并初始化：

```bash
wechat-cli --version
wechat-cli sessions --limit 1
```

## 安装与运行

```bash
cd /Users/zhanqi/Documents/github/wechat-cli-webui
npm install
HOST=127.0.0.1 PORT=3088 npm start
```

默认访问：

- WebUI: http://127.0.0.1:3088
- API 文档: http://127.0.0.1:3088/api-docs
- 健康检查: http://127.0.0.1:3088/api/health

示例：

```bash
curl -X POST http://127.0.0.1:3088/api/sessions \
  -H 'Content-Type: application/json' \
  -d '{"limit":10,"format":"json"}'

curl -X POST http://127.0.0.1:3088/api/history \
  -H 'Content-Type: application/json' \
  -d '{"chatName":"张三","limit":20,"format":"text"}'
```

## 环境变量

可复制 `.env.example` 自行设置：

```bash
HOST=127.0.0.1
PORT=3088
WECHAT_CLI_BIN=wechat-cli
API_KEY=
COMMAND_TIMEOUT_MS=120000
```

如果设置了 `API_KEY`，请求需要携带：

```http
Authorization: Bearer your-key
```

## 文档

完整中文 API 文档见 [docs/API_CN.md](docs/API_CN.md)。

## macOS 权限提示

Web 服务内部会调用 `wechat-cli` 读取微信容器目录。请用已经具备“完全磁盘访问权限”的终端启动本服务，例如 Terminal、iTerm2、Codex 内置终端等。

不建议用没有授权的 tmux、launchd 或后台守护进程直接托管服务，否则可能出现：

```text
PermissionError: [Errno 1] Operation not permitted: .../db_storage/session/session.db
```

遇到这个错误时，给启动服务的终端应用开启 **系统设置 → 隐私与安全性 → 完全磁盘访问权限**，然后重新启动服务。

## 安全提醒

本项目会读取你本机微信数据。请保持默认 `HOST=127.0.0.1`，不要部署到公网服务器，也不要把 `~/.wechat-cli/all_keys.json` 分享给任何人。
