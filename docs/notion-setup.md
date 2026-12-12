# Notion 数据库搭建指南

Prompt Hub 使用一个 Notion database 作为数据源。按下面的结构创建后，把凭据填入 `apps/www/.env` 即可自动从示例数据切换为你的真实数据。

## 一、创建 Integration

1. 打开 <https://www.notion.so/my-integrations>，点击 **New integration**
2. 类型选 **Internal**，关联你的 workspace，创建后复制 **Internal Integration Secret**（即 `NOTION_TOKEN`）
3. Capabilities 只需 **Read content** 权限

## 二、创建 Database

在 Notion 中新建一个 **Table 类型的 database**（名字随意，如 `Prompts`），按下表配置属性（属性名需完全一致，区分大小写；括号内为兼容的中文名）：

| 属性名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `Name` | Title | ✅ | prompt 的名称，卡片标题 |
| `Type` | Select | ✅ | 卡片类型，选项见下方 |
| `Prompt` | Text (rich text) | ✅ | prompt 正文，复制按钮复制的就是它 |
| `Description` (`描述`) | Text | | 一句话介绍，展示在卡片上 |
| `Tags` (`标签`) | Multi-select | | 标签，可被搜索 |
| `Model` (`模型`) | Select | | 适用模型，如 `Midjourney v7`、`Claude` |
| `Media` (`媒体`) | Files & media | | 示例输出：图片 / 视频(mp4/webm) / 音频(mp3/wav)，或网页截图 |
| `Link` (`链接`) | URL | | 外部链接（网页类型的示例地址、来源等） |
| `Published` (`发布`) | Checkbox | | 勾选才会展示；不加此属性则默认全部展示 |

### Type 的 Select 选项（小写）

`text` 文本 · `image` 图片 · `video` 视频 · `audio` 音频 · `webpage` 网页 · `code` 代码 · `agent` Agent

> 类型不在上述列表内或为空时，按 `text` 处理。

## 三、授权并获取 Database ID

1. 打开该 database 页面 → 右上角 `...` → **Connections** → 添加你刚创建的 integration
2. 复制浏览器地址栏 URL 中的 database id：
   `https://www.notion.so/workspace/<DATABASE_ID>?v=...`（32 位十六进制，带不带连字符均可）

## 四、配置环境变量

```bash
# apps/www/.env
NOTION_TOKEN=ntn_xxxxxxxxxxxx
NOTION_DATABASE_ID=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

重启 `pnpm dev` 后，确认首页显示预期的已发布记录。应用使用这个数据库下的第一个数据源。

## 五、发布与故障排查

- 请确认数据库仅向站点提供计划公开的内容。没有 `Published` 或 `发布` 字段时，满足标题和提示词要求的有效记录默认可见。设置该字段后，请使用 Checkbox 类型并勾选需要展示的记录。小红书等其他发布状态不会改变站点的展示范围。
- 有效数据源中没有可展示的条目时，首页显示空列表。开发环境仅在两个 Notion 变量均未设置时显示示例。在生产环境或只填一个变量时，首页显示暂时不可用，请检查运行环境和集成授权。
- 分享地址使用 `/p/<notion-page-id>`。详情页会检查来源和发布状态。已撤下、已归档或不属于该数据源的记录显示 404。数据源暂时不可用时可以重试。站点地图失败时返回 503，避免缓存缺少内容的结果。
- 同一实例中并发读取列表的请求会共享一次完整查询。列表读取结束后不会继续复用内容。已打开的页面仍保留之前加载的列表，可刷新页面获取更新。媒体签名链接失效时，可重新打开详情页取得新地址。
- `NOTION_TOKEN` 只在服务端使用。已发布的提示词全文会随列表发送给浏览器，便于搜索和一键复制。
