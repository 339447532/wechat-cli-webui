# wechat-cli-webui API 中文文档

`wechat-cli-webui` 把本机可用的 `wechat-cli` 封装成 HTTP API。WebUI 左侧菜单中的每一项，都对应一个 `POST` JSON 接口。除健康检查和命令元数据外，业务接口统一使用 JSON body 传参，不再把业务参数放在 URL query 或动态路径里。

默认服务地址：

```text
http://127.0.0.1:3088
```

## 0. 通用规则

### 请求格式

业务接口统一使用：

```http
POST /api/xxx
Content-Type: application/json
```

请求体示例：

```json
{
  "limit": 20,
  "format": "json"
}
```

### 返回格式

JSON 输出成功：

```json
{
  "ok": true,
  "type": "json",
  "data": [],
  "stderr": ""
}
```

文本、Markdown 或 txt 输出成功：

```json
{
  "ok": true,
  "type": "text",
  "data": "纯文本内容",
  "stderr": ""
}
```

失败：

```json
{
  "ok": false,
  "error": {
    "message": "错误说明",
    "exitCode": 1,
    "stdout": "...",
    "stderr": "..."
  }
}
```

### 通用字段

所有业务接口都可以额外传：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `config` | string | 否 | 指定 `wechat-cli --config` 使用的 `config.json` 路径 |

### 鉴权

默认不启用鉴权，仅监听 `127.0.0.1`。如果设置了环境变量 `API_KEY`，所有 `/api` 请求都要带：

```http
Authorization: Bearer your-key
```

### macOS 完全磁盘访问权限

Web 服务内部会调用 `wechat-cli` 读取微信容器目录。启动 Node 服务的终端应用必须具备“完全磁盘访问权限”，否则可能出现：

```text
PermissionError: [Errno 1] Operation not permitted: .../db_storage/session/session.db
```

建议用已经授权的 Terminal、iTerm2 或 Codex 内置终端运行：

```bash
cd /Users/zhanqi/Documents/github/wechat-cli-webui
HOST=127.0.0.1 PORT=3088 npm start
```

如果使用 tmux、launchd 或其他后台管理器，也需要确保对应进程继承或拥有同等磁盘访问权限。

### 输出格式枚举

读取类接口的 `format`：

| 值 | 说明 |
|---|---|
| `json` | 默认。返回结构化 JSON |
| `text` | 返回人类可读文本，包装到 `data` 字符串 |

导出接口的 `format`：

| 值 | 说明 |
|---|---|
| `markdown` | 默认。导出 Markdown |
| `txt` | 导出纯文本 |

### 消息类型枚举

`history` 和 `search` 支持 `type` 过滤：

| 值 | 说明 |
|---|---|
| `text` | 文本消息 |
| `image` | 图片 |
| `voice` | 语音 |
| `video` | 视频 |
| `sticker` | 表情 |
| `location` | 位置 |
| `link` | 链接/应用消息 |
| `file` | 文件 |
| `call` | 音视频通话 |
| `system` | 系统消息 |

## 1. 安装与初始化

在使用 WebUI 或 API 之前，请先在本机完成 `wechat-cli` 的安装和初始化。

### npm 安装

```bash
npm install -g @canghe_ai/wechat-cli
```

更新到最新版本：

```bash
npm update -g @canghe_ai/wechat-cli
```

### 第一步 - 初始化

确保微信正在运行，然后：

```bash
# macOS/Linux: 可能需要 sudo 权限
sudo wechat-cli init

# Windows: 在有足够权限的终端中运行
wechat-cli init
```

说明：

- WebUI 不再提供初始化按钮
- 请先在终端完成初始化，再使用 WebUI 和 API
- 初始化成功后，`wechat-cli` 会把配置和密钥保存到 `~/.wechat-cli/`
- 如果遇到 macOS 权限问题，请给启动终端开启“完全磁盘访问权限”

## 2. 会话

WebUI 左侧菜单：**会话**

### `POST /api/sessions`

对应 CLI：

```bash
wechat-cli sessions --limit 20 --format json
```

JSON 请求体：

| 字段 | 类型 | 必填 | 默认 | 说明 |
|---|---|---|---|---|
| `limit` | integer | 否 | 20 | 返回最近多少个会话，范围 1-500 |
| `format` | string | 否 | `json` | `json` 或 `text` |

WebUI 表单示例：

```json
{
  "limit": 10,
  "format": "json"
}
```

curl 示例：

```bash
curl -X POST http://127.0.0.1:3088/api/sessions \
  -H 'Content-Type: application/json' \
  -d '{"limit":10,"format":"json"}'
```

典型用途：

- AI Agent 获取最近聊天入口
- WebUI 首屏查看最近联系人、群聊和未读数

## 3. 聊天记录

WebUI 左侧菜单：**聊天记录**

### `POST /api/history`

对应 CLI：

```bash
wechat-cli history "张三" --limit 20 --format text
```

JSON 请求体：

| 字段 | 类型 | 必填 | 默认 | 说明 |
|---|---|---|---|---|
| `chatName` | string | 是 | - | 联系人昵称、备注、wxid 或群名 |
| `limit` | integer | 否 | 50 | 返回消息数量，范围 1-1000 |
| `offset` | integer | 否 | 0 | 分页偏移 |
| `startTime` | string | 否 | 空 | 起始时间，如 `2026-04-01`、`2026-04-01 10:00` |
| `endTime` | string | 否 | 空 | 结束时间 |
| `type` | string | 否 | 空 | 消息类型过滤 |
| `media` | boolean | 否 | false | 是否解析图片、文件、视频、语音等媒体路径 |
| `format` | string | 否 | `json` | `json` 或 `text` |

WebUI 表单示例：

```json
{
  "chatName": "张三",
  "limit": 20,
  "offset": 0,
  "startTime": "2026-04-01",
  "endTime": "2026-04-03",
  "type": "link",
  "media": true,
  "format": "text"
}
```

curl 示例：

```bash
curl -X POST http://127.0.0.1:3088/api/history \
  -H 'Content-Type: application/json' \
  -d '{"chatName":"张三","limit":20,"format":"text"}'
```

典型用途：

- AI 读取某个聊天最近上下文
- 按时间范围复盘项目群讨论
- 只筛选文件、链接、图片等指定类型消息

## 4. 搜索

WebUI 左侧菜单：**搜索**

### `POST /api/search`

对应 CLI：

```bash
wechat-cli search "报告" --chat "项目群" --type file --limit 10
```

JSON 请求体：

| 字段 | 类型 | 必填 | 默认 | 说明 |
|---|---|---|---|---|
| `keyword` | string | 是 | - | 搜索关键词 |
| `chat` | string 或 string[] | 否 | 空 | 限定聊天对象。多个聊天传数组 |
| `startTime` | string | 否 | 空 | 起始时间 |
| `endTime` | string | 否 | 空 | 结束时间 |
| `limit` | integer | 否 | 20 | 返回数量，范围 1-500 |
| `offset` | integer | 否 | 0 | 分页偏移 |
| `type` | string | 否 | 空 | 消息类型过滤 |
| `format` | string | 否 | `json` | `json` 或 `text` |

WebUI 表单示例：

```json
{
  "keyword": "报告",
  "chat": ["群A", "群B"],
  "limit": 10,
  "offset": 0,
  "type": "file",
  "format": "json"
}
```

curl 示例：

```bash
curl -X POST http://127.0.0.1:3088/api/search \
  -H 'Content-Type: application/json' \
  -d '{"keyword":"报告","chat":["群A","群B"],"type":"file","limit":10}'
```

典型用途：

- 全局搜索关键词
- 在多个群里搜索同一件事
- 查找历史文件、链接、会议地点或时间

## 5. 联系人

WebUI 左侧菜单：**联系人**

### `POST /api/contacts`

对应 CLI：

```bash
wechat-cli contacts --query "李"
wechat-cli contacts --detail "张三"
```

JSON 请求体：

| 字段 | 类型 | 必填 | 默认 | 说明 |
|---|---|---|---|---|
| `query` | string | 否 | 空 | 搜索关键词，匹配昵称、备注、wxid |
| `detail` | string | 否 | 空 | 查看某个联系人详情，可传昵称、备注或 wxid |
| `limit` | integer | 否 | 50 | 返回数量，范围 1-500 |
| `format` | string | 否 | `json` | `json` 或 `text` |

WebUI 搜索示例：

```json
{
  "query": "李",
  "limit": 20,
  "format": "json"
}
```

WebUI 详情示例：

```json
{
  "detail": "张三",
  "format": "json"
}
```

curl 示例：

```bash
curl -X POST http://127.0.0.1:3088/api/contacts \
  -H 'Content-Type: application/json' \
  -d '{"query":"李","limit":20}'
```

典型用途：

- 模糊找到联系人真实 wxid
- 查看联系人备注、昵称、签名、头像 URL 和账号类型

## 6. 群成员

WebUI 左侧菜单：**群成员**

### `POST /api/members`

对应 CLI：

```bash
wechat-cli members "AI交流群"
```

JSON 请求体：

| 字段 | 类型 | 必填 | 默认 | 说明 |
|---|---|---|---|---|
| `groupName` | string | 是 | - | 群聊名称 |
| `format` | string | 否 | `json` | `json` 或 `text` |

WebUI 表单示例：

```json
{
  "groupName": "AI交流群",
  "format": "json"
}
```

curl 示例：

```bash
curl -X POST http://127.0.0.1:3088/api/members \
  -H 'Content-Type: application/json' \
  -d '{"groupName":"AI交流群","format":"json"}'
```

典型用途：

- 查看某个群的成员列表
- 给 AI 提供群成员上下文

## 7. 统计

WebUI 左侧菜单：**统计**

### `POST /api/stats`

对应 CLI：

```bash
wechat-cli stats "AI交流群" --start-time "2026-04-01" --format text
```

JSON 请求体：

| 字段 | 类型 | 必填 | 默认 | 说明 |
|---|---|---|---|---|
| `chatName` | string | 是 | - | 联系人或群聊名称 |
| `startTime` | string | 否 | 空 | 起始时间 |
| `endTime` | string | 否 | 空 | 结束时间 |
| `format` | string | 否 | `json` | `json` 或 `text` |

WebUI 表单示例：

```json
{
  "chatName": "AI交流群",
  "startTime": "2026-04-01",
  "endTime": "2026-04-03",
  "format": "text"
}
```

curl 示例：

```bash
curl -X POST http://127.0.0.1:3088/api/stats \
  -H 'Content-Type: application/json' \
  -d '{"chatName":"AI交流群","startTime":"2026-04-01","format":"text"}'
```

返回内容通常包括：

- 消息总数
- 消息类型分布
- 发言 Top 10
- 24 小时活跃分布

## 8. 收藏

WebUI 左侧菜单：**收藏**

### `POST /api/favorites`

对应 CLI：

```bash
wechat-cli favorites --type article --query "计算机网络"
```

JSON 请求体：

| 字段 | 类型 | 必填 | 默认 | 说明 |
|---|---|---|---|---|
| `limit` | integer | 否 | 20 | 返回数量，范围 1-500 |
| `type` | string | 否 | 空 | `text`、`image`、`article`、`card`、`video` |
| `query` | string | 否 | 空 | 关键词 |
| `format` | string | 否 | `json` | `json` 或 `text` |

WebUI 表单示例：

```json
{
  "limit": 20,
  "type": "article",
  "query": "AI",
  "format": "json"
}
```

curl 示例：

```bash
curl -X POST http://127.0.0.1:3088/api/favorites \
  -H 'Content-Type: application/json' \
  -d '{"type":"article","query":"AI","limit":20}'
```

典型用途：

- 查收藏里的文章、图片、卡片或视频
- 按关键词找之前保存过的资料

## 9. 未读/新增

WebUI 左侧菜单：**未读/新增**

这一项在 WebUI 中有两个模式：`unread` 和 `new-messages`。

### `POST /api/unread`

对应 CLI：

```bash
wechat-cli unread --limit 10
```

JSON 请求体：

| 字段 | 类型 | 必填 | 默认 | 说明 |
|---|---|---|---|---|
| `limit` | integer | 否 | 50 | 返回数量，范围 1-500 |
| `format` | string | 否 | `json` | `json` 或 `text` |

WebUI 表单示例：

```json
{
  "limit": 10,
  "format": "json"
}
```

curl 示例：

```bash
curl -X POST http://127.0.0.1:3088/api/unread \
  -H 'Content-Type: application/json' \
  -d '{"limit":10,"format":"json"}'
```

### `POST /api/new-messages`

对应 CLI：

```bash
wechat-cli new-messages
```

JSON 请求体：

| 字段 | 类型 | 必填 | 默认 | 说明 |
|---|---|---|---|---|
| `format` | string | 否 | `json` | `json` 或 `text` |

WebUI 表单示例：

```json
{
  "format": "json"
}
```

curl 示例：

```bash
curl -X POST http://127.0.0.1:3088/api/new-messages \
  -H 'Content-Type: application/json' \
  -d '{"format":"json"}'
```

状态说明：

- `new-messages` 会读写 `~/.wechat-cli/last_check.json`
- 首次调用通常返回未读消息并保存状态
- 后续调用仅返回上次调用以来的新消息

## 10. 导出

WebUI 左侧菜单：**导出**

### `POST /api/export`

对应 CLI：

```bash
wechat-cli export "张三" --format markdown --limit 500
```

JSON 请求体：

| 字段 | 类型 | 必填 | 默认 | 说明 |
|---|---|---|---|---|
| `chatName` | string | 是 | - | 联系人或群聊名称 |
| `format` | string | 否 | `markdown` | `markdown` 或 `txt` |
| `limit` | integer | 否 | 500 | 导出数量，范围 1-10000 |
| `startTime` | string | 否 | 空 | 起始时间 |
| `endTime` | string | 否 | 空 | 结束时间 |
| `output` | string | 否 | 空 | 输出文件路径。不传则返回到 API `data` |

WebUI 表单示例：

```json
{
  "chatName": "张三",
  "format": "markdown",
  "limit": 500,
  "startTime": "2026-04-01",
  "endTime": "2026-04-03"
}
```

输出文件示例：

```json
{
  "chatName": "张三",
  "format": "txt",
  "output": "/tmp/zhangsan-chat.txt",
  "limit": 1000
}
```

curl 示例：

```bash
curl -X POST http://127.0.0.1:3088/api/export \
  -H 'Content-Type: application/json' \
  -d '{"chatName":"张三","format":"markdown","limit":100}'
```

安全提醒：

- `output` 会让本机写文件
- 只传你信任的路径
- 不建议让外部用户调用该接口

## 辅助接口

### `GET /api/health`

检查服务、`wechat-cli` 版本、配置文件和密钥文件状态。

```bash
curl http://127.0.0.1:3088/api/health
```

典型返回：

```json
{
  "ok": true,
  "service": "wechat-cli-webui",
  "cli": "wechat-cli, version 0.2.4",
  "host": "127.0.0.1",
  "port": 3088,
  "authEnabled": false,
  "state": {
    "configExists": true,
    "keysExists": true,
    "configFile": "/Users/you/.wechat-cli/config.json",
    "keysFile": "/Users/you/.wechat-cli/all_keys.json"
  }
}
```

### `GET /api/commands`

返回命令元数据，供前端或 AI 工具发现接口。

```bash
curl http://127.0.0.1:3088/api/commands
```

## 给 AI 工具的集成提示

可以把下面这段贴给支持 HTTP 调用的 AI Agent：

```text
本地微信查询服务运行在 http://127.0.0.1:3088。业务接口统一使用 POST JSON。

常用接口：
- POST /api/sessions body: {"limit":10,"format":"json"}
- POST /api/history body: {"chatName":"名称","limit":20,"format":"text"}
- POST /api/search body: {"keyword":"关键词","chat":["聊天名"],"limit":20,"format":"json"}
- POST /api/contacts body: {"query":"名称","limit":20}
- POST /api/members body: {"groupName":"群名","format":"json"}
- POST /api/stats body: {"chatName":"聊天名","startTime":"2026-04-01","format":"text"}
- POST /api/favorites body: {"query":"关键词","type":"article","limit":20}
- POST /api/unread body: {"limit":10,"format":"json"}
- POST /api/new-messages body: {"format":"json"}
- POST /api/export body: {"chatName":"名称","format":"markdown","limit":500}
```

如果启用了 `API_KEY`，请求头加：

```http
Authorization: Bearer your-key
```

## 安全建议

- 保持 `HOST=127.0.0.1`，不要监听 `0.0.0.0`，除非你明确知道风险。
- 不要部署到公网服务器。
- 不要分享 `~/.wechat-cli/all_keys.json`。
- `export.output` 会写本机文件。
- `new-messages` 会更新 `~/.wechat-cli/last_check.json`，是有状态接口。
