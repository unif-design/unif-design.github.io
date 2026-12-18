# Unif Design 文档站

独立的 Rspress 工程。当前聚合 Icons 的图形目录、使用指南和变更记录。网站读取源码，不要求先发布 npm 包或 HAR，不参与门户打包。

[正式文档站](https://unif-design.github.io/)由组织仓库 `unif-design/unif-design.github.io` 发布。库各自维护源码和包，文档按库名划分路径。主分支通过检查后部署到 GitHub Pages。仅 Icons 更新时，在文档站的 Actions 中重新运行 Rspress 工作流即可同步。

| 任务 | 入口 |
| --- | --- |
| 接入新库或调整示例 | [接入文档](.agents/skills/maintain-docs/SKILL.md) |
| 定位站点实现 | [源码地图](#源码地图) |
| 启动文档站 | [本地启动](#本地启动) |
| 只运行检查 | [验证](#验证) |

## 本地启动

将受信任的 `icons` 和 `website` 两个仓库放在同一个目录。在 website 根目录用 Node 24.14.1 和 npm 11 运行以下命令。

```sh
npm ci
npm run dev
```

浏览器打开 [本地文档站](http://127.0.0.1:4173/)。非同级布局可先设置 `export UNIF_ICONS_DIR=/path/to/icons`。同步脚本会执行该仓库中的图标校验器。

- 按 `/` 聚焦右上角的图标搜索框，支持中英文关键词。图标库实时筛选，文档页按回车前往结果，链接用 `?q=` 保留关键词。选择图标后，在预览面板调整颜色和尺寸、复制代码或下载 SVG。手机端点放大镜展开搜索。
- 使用指南左侧选平台，右侧选当前平台的步骤。变更记录左侧按版本定位。窄屏改用顶部下拉菜单。
- 点击「复制给 AI」可复制当前平台、版本、真实图标名、可用风格和参数。使用指南可单独复制一个平台的教程。复制只写剪贴板，不向外部模型提交内容。
- [微信小程序教程](http://127.0.0.1:4173/icons/usage#微信小程序) 支持直接打开。若整个站点连接失败，先确认开发服务仍在运行，端口与终端输出一致。`127.0.0.1` 只在运行服务的电脑上有效。
- [图标页](docs/index.mdx) 显示 SVG 预览。代码示例覆盖 RN、原生鸿蒙和微信小程序，原生交互及读屏效果应在设备上验证。
- `npm run sync` 重新生成站点输入。开发服务器启动前自动同步，修改其他仓库的文档或 SVG 后，在另一个终端手动执行一次此命令。

## 验证

```sh
npm test
npm run preview
```

测试先执行生产构建、类型检查，再检查三页输出、源清单和导航链接。构建结果在 `doc_build/`。开发服务和生产预览默认共用端口，选一个启动即可。CI 从同级目录检出 Icons 的 main，要求仓库已有推送内容且可读。私有仓可在 CI 配置只读的 `ICONS_READ_TOKEN`。

本地与 CI 的 `npm test` 均运行全部 `tests/*.test.mjs`。修改目录、安装命令或维护指引时，核对入口测试能识别任务互换、隐藏链接和错链。修改交互后用生产预览复验搜索、平台切换、复制、直达链接和窄屏显示。浏览器检查需单独执行。

## 模型资料

| 站点路径 | 内容 |
| --- | --- |
| `/llms.txt`、`/llms-full.txt` | 导航索引、完整 Markdown |
| `/icons/react-native.md`、`/icons/harmony.md`、`/icons/miniprogram.md` | 仅包含对应平台的接入教程 |
| `/index.md`、`/icons/catalog.json` | 分类名称目录、含风格及对应变体的结构化清单 |
| `/icons/usage.md`、`/icons/changelog.md` | 三端对照与版本变化 |

生产构建用 Rspress 的 Markdown 渲染输出首页，跳过浏览器控件。开发服务用同步脚本生成的纯文本提供同一组路径。开发和预览服务为 `.txt` 和 `.md` 声明 UTF-8。独立部署 `doc_build/` 时，静态服务器也应分别返回 `text/plain; charset=utf-8` 和 `text/markdown; charset=utf-8`。

使用指南按二级标题拆分三端，三级标题生成步骤目录。各平台的首条 `sh` 安装命令也用于「复制给 AI」。公开教程使用 npm 或 OHPM 包名，本地打包与联调保留在 Icons 的开发说明中。变更记录的每个二级标题对应一版，当前版本标为 `## 1.0.0（未发布）` 时，教程和模型资料自动附上发布状态提示。

## 源码地图

| 任务 | 维护源 | 验证 |
| --- | --- | --- |
| 同步库资料 | [同步脚本](scripts/sync.mjs)、[模型目录](src/ModelCatalog.tsx)、[指南工具](src/GuideTools.tsx) | [指南、清单和模型输出](tests/site.test.mjs) |
| 修改导航与搜索 | [导航配置](rspress.config.mjs)、[主题入口](theme/index.tsx)、[搜索框](src/IconSearch.tsx)、[文档目录](src/DocLayout.tsx) | [导航与锚点测试](tests/site.test.mjs) |
| 修改图标预览 | [交互目录](src/Gallery.tsx)、[代码示例](src/icons.ts)、[检索词](src/keywords.ts)、[页面样式](src/site.css) | [图标与平台示例测试](tests/site.test.mjs) |
| 调整维护入口与 CI | [根指引](AGENTS.md)、[工作流](.github/workflows/check.yml)、[文档检查](tests/guide.mjs) | [入口测试](tests/entries.test.mjs) |

同步脚本调用 Icons 的 `core/catalog.mjs`，读取 `core/categories.json`、`docs/usage.mdx`、`CHANGELOG.md` 和包清单。源图形、公开名称和原生用法由库维护。同步失败先确认配套仓库路径和版本，再检查源 SVG 与分类。不要手动修改生成内容。
