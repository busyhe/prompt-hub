# Prompt Hub

从 Notion 读取已发布的提示词，在卡片墙中检索、预览、复制和分享。支持文本、图片、视频、音频、网页、代码和 Agent。站点只读取数据，内容编辑和发布仍在 Notion 完成。

## 本地运行

项目需要 Node.js 22.12.0 或更高版本。建议与 CI 一样使用 Node.js 22 和 pnpm 10.27.0。在仓库根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

安装依赖时沿用当前环境的包源配置。如需使用镜像，可单次运行 `pnpm install --frozen-lockfile --registry=https://registry.npmmirror.com`。

打开 [localhost:3000](http://localhost:3000)。开发环境未提供任何 Notion 配置时会使用[内置示例](./apps/www/src/lib/prompts/mock.ts)。要接入自己的内容，请按 [Notion 配置指南](./docs/notion-setup.md) 创建数据源，将 [apps/www/.env.example](./apps/www/.env.example) 复制到 `apps/www/.env`，填写配置后重启。

| 变量 | 用途 |
| --- | --- |
| `NOTION_TOKEN` | 服务端读取 Notion 的集成密钥 |
| `NOTION_DATABASE_ID` | 数据库 ID，应用读取其中第一个数据源 |
| `VITE_SITE_URL` | 对外站点地址，供规范链接、分享元数据和站点地图使用。构建前设置，末尾不加斜杠 |
| `VITE_GA_ID` | 可选的 Google Analytics 衡量 ID |

生产环境缺少配置、仅提供一项 Notion 配置或请求失败时，页面提示暂时不可用。生产环境不会显示示例内容。密钥仅供服务端读取，请勿添加 `VITE_` 前缀。

## 检索与分享

- 输入多个词会同时匹配标题、提示词原文、描述、类型、标签和模型。可组合类型、标签和模型进一步筛选，按 Esc 清空搜索。
- 默认先渲染 24 张卡片，可逐批展开。搜索覆盖全部已发布记录，复制会保留完整原文和换行。
- 桌面端可悬停预览静音视频，开启减少动态效果后改为手动播放。触屏用户可以点按播放。音频使用浏览器控件。
- 通过卡片打开详情，再返回列表时恢复筛选、展开数量和滚动位置。列表网址会带上筛选参数。分享单条内容只使用 `/p/<id>`。
- 用户取消系统分享时不会写入剪贴板。浏览器无法自动复制时会展示可手动选择的文本。

## 数据读取与故障处理

首页和站点地图同时读取同一数据源时，同一服务实例共享正在执行的查询。每页最多读取 100 条，后续按游标继续。服务端保留数据源 ID，查询结束后释放列表。分批渲染减少首屏元素和媒体开销，完整的已发布列表仍会发送给浏览器以支持本地全文搜索。

详情页单独读取记录并检查归属和发布状态。缺失、未发布或已归档的记录返回 404。上游故障时详情页允许重试，详情和站点地图返回不可缓存的 503。首页区分空库和加载失败。正常的站点地图响应允许缓存一小时。

## 开发与检查

项目基于 [tanstack-starter](https://github.com/busyhe/tanstack-starter)，采用 TanStack Start、React 19、Vite 8、Tailwind CSS 4 和 Nitro。使用 pnpm workspace 和 Turborepo 管理应用与共享包。公共依赖版本由 [pnpm-workspace.yaml](./pnpm-workspace.yaml) 管理。

| 目录 | 职责 |
| --- | --- |
| [apps/www/src/routes](./apps/www/src/routes) | 首页、详情页、站点地图、健康检查等文件路由 |
| [apps/www/src/lib/prompts](./apps/www/src/lib/prompts) | 数据类型、Notion 读取、搜索和媒体识别 |
| [apps/www/src/server](./apps/www/src/server) | 服务端函数 |
| [apps/www/src/components/prompts](./apps/www/src/components/prompts) | 卡片墙、详情、媒体画廊、复制和分享 |
| [packages/ui](./packages/ui) | 共享组件及样式 |

| 命令 | 说明 |
| --- | --- |
| `pnpm lint` | ESLint 检查，警告上限为 0 |
| `pnpm check-types` | TypeScript 类型检查 |
| `pnpm test` | Vitest 和 Testing Library 测试，使用模拟 Notion 和浏览器接口 |
| `pnpm build` | 生产构建 |
| `pnpm format` | 用 Prettier 格式化源码和 Markdown |
| `pnpm clean` | 删除构建产物和依赖目录 |
| `pnpm commit` | 使用 czg 创建规范化提交 |
| `pnpm release` | 使用 bumpp 更新工作区版本 |

## 部署

为构建环境设置公开站点地址，在运行环境中提供 Notion 变量。默认 Node 构建完成后可以启动 Nitro 服务。

```sh
pnpm build
node --env-file-if-exists=apps/www/.env apps/www/.output/server/index.mjs
```

仓库还提供 [Dockerfile](./Dockerfile)。构建上下文排除了 Git 元数据和本地环境文件。使用 `--build-arg VITE_SITE_URL=https://example.com` 指定公开地址，可选传入 `VITE_GA_ID`。仅在运行容器时注入 `NOTION_TOKEN` 和 `NOTION_DATABASE_ID`。

## License

MIT
