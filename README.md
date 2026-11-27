# 306 Helper / 西综题库

一个以静态内容为主的医学复习题库，覆盖政治、内科、病理、外科、生理、生化六类内容，包含题库练习、补充测试、口诀/数字速记、数字填空、讲义原页与逐题证据、浏览器本地作答记录。

基于[rray1228/neike-306-tiku](https://github.com/rray1228/neike-306-tiku)，由 965 重构自用。

> [!IMPORTANT]
> 项目包含大量讲义和题页图片：`public/` 约 209 MiB，`resources/` 约 118 MiB。仅做本地运行或部署时，请使用 `--depth 1` 浅克隆，避免下载完整历史图片。

## 快速开始（本地）

### 1. 环境要求

| 工具 | 建议版本 | 用途 |
| --- | --- | --- |
| Git | 任意近期版本 | 克隆仓库 |
| Node.js | 22.13.0 或兼容的 22+ | 开发、构建、测试 |
| pnpm | 11.9.0 | 安装依赖与运行脚本 |
| Python | 3.10+ | 可选，内容/图片审计工具 |
| FFmpeg + ffprobe | 近期版本 | 可选，AVIF 图片审计与转换 |

安装 pnpm：

```bash
corepack enable
corepack prepare pnpm@11.9.0 --activate
```

如果当前 Node.js 不带 Corepack，也可以使用：

```bash
npm install -g pnpm@11.9.0
```

### 2. 浅克隆仓库

```bash
git clone --depth 1 --single-branch --branch main https://github.com/WMK965/306-helper.git
cd 306-helper
```

只在需要查看或提交完整历史、合并旧分支时才使用普通克隆：

```bash
git clone https://github.com/WMK965/306-helper.git
```

### 3. 安装依赖

```bash
pnpm install --frozen-lockfile
```

### 4. 启动本地开发服务器

推荐使用跨平台 Node 命令，Windows PowerShell、macOS 和 Linux 均可用：

```powershell
node node_modules/vinext/dist/cli.js dev --hostname 127.0.0.1 --port 4173
```

打开：

```text
http://127.0.0.1:4173/
```

需要从手机或同一局域网的其他设备访问时：

```powershell
node node_modules/vinext/dist/cli.js dev --hostname 0.0.0.0 --port 4173
```

然后使用本机局域网 IP 访问，例如 `http://192.168.1.10:4173/`。

本地开发会直接读取 `public/`，所有图片都从本机服务加载，不依赖外部 CDN。

## 项目目录

```text
.
├── index.html                    # Vite 浏览器入口，挂载 src/main.jsx
├── app/                          # vinext / OpenAI Sites 外壳
│   ├── layout.tsx
│   └── page.tsx
├── src/                          # React 前端
│   ├── main.jsx                  # 浏览器启动入口
│   ├── App.jsx                   # 题库主界面
│   ├── NumericMemory.jsx         # 数字填空界面
│   ├── asset-path.js             # bundled/CDN 图片地址解析
│   ├── data/                     # 运行时题目、讲义、证据和目录 JSON
│   └── data/asset-delivery.json  # Sites 同源打包前缀清单
├── public/                       # 站点实际引用的图片
│   ├── biochemistry/
│   ├── med/
│   ├── pathology/
│   ├── physiology/
│   ├── politics/
│   ├── surgery/
│   └── tests/
├── resources/                    # 未引用/工具专用图片归档，不参与发布
├── tools/                        # 内容生成、审计、图片与部署工具
├── tests/                        # Node.js 测试
├── docs/                         # 部署、维护和历史报告
├── drizzle/                      # D1 数据库迁移
├── worker/                       # Cloudflare Worker 与访客统计接口
├── .openai/hosting.json          # OpenAI Sites 托管配置
├── .github/workflows/            # GitHub Pages 自动部署
├── vite.pages.config.ts          # GitHub Pages 静态构建配置
├── vite.config.ts                # vinext / Sites 构建配置
└── package.json
```

构建产物 `dist/`、`dist-pages/`，依赖目录 `node_modules/`，以及本地日志 `.wrangler/`、`tmp/` 都不应提交。

### 图片资源规则

`public/` 只保存运行时实际引用的图片，并统一使用 AVIF：

```text
public/
├── <subject>/lecture-pages/       # 普通讲义页
├── <subject>/lecture-collections/ # 已审核的合集页
├── med/numeric-memory/            # 数字填空讲义页
├── surgery/numeric-memory/
├── med/figures/ecg/               # 题干配图
├── politics/reference-pages/      # 政治参考资料
└── tests/
    ├── easy-review-2027/
    ├── stage-exams/
    ├── mock-exams/
    └── practitioner/
```

`resources/` 保存未引用、仅工具使用或历史格式的图片，不进入 Sites 或 GitHub Pages 发布产物。`public/` 与 `resources/` 均按学科/测试大类组织。

`src/data/asset-delivery.json` 声明哪些图片随 Sites 同源发布；其余 `public/` 图片通过 GitHub Pages 外部资产基址加载。前端和 Sites 构建插件共用这一份清单。

## 构建与本地部署

### GitHub Pages 静态构建

本地根路径预览：

```powershell
node node_modules/vite/bin/vite.js build --config vite.pages.config.ts
Copy-Item dist-pages/index.html dist-pages/404.html
node node_modules/vite/bin/vite.js preview --config vite.pages.config.ts --outDir dist-pages --host 127.0.0.1 --port 4173
```

打开 `http://127.0.0.1:4173/`。

按仓库实际的 GitHub Pages 子路径构建时：

```powershell
$env:BASE_PATH='/neike-306-tiku/'
node node_modules/vite/bin/vite.js build --config vite.pages.config.ts
Copy-Item dist-pages/index.html dist-pages/404.html
node node_modules/vite/bin/vite.js preview --config vite.pages.config.ts --outDir dist-pages --host 127.0.0.1 --port 4173
```

此时访问 `http://127.0.0.1:4173/neike-306-tiku/`。

macOS/Linux 可直接运行仓库脚本：

```bash
BASE_PATH=/neike-306-tiku/ pnpm build:pages
```

`dist-pages/` 是纯静态产物，可交给 Nginx、Caddy、Cloudflare Pages、GitHub Pages 或任意静态文件服务器。

### OpenAI Sites 构建

Sites 构建需要 `VITE_ASSET_BASE` 指向 GitHub Pages 资产基址：

```powershell
$env:VITE_ASSET_BASE='https://rray1228.github.io/neike-306-tiku/'
$env:WRANGLER_LOG_PATH='.wrangler/wrangler.log'
node node_modules/vinext/dist/cli.js build
node tools/check_sites_artifact_size.mjs
```

输出位于 `dist/`。Sites 构建只复制 `asset-delivery.json` 中声明的 bundled 图片，其余图片继续使用外部基址。

macOS/Linux：

```bash
VITE_ASSET_BASE=https://rray1228.github.io/neike-306-tiku/ WRANGLER_LOG_PATH=.wrangler/wrangler.log pnpm build
node tools/check_sites_artifact_size.mjs
```

部署前请阅读 [`docs/sites-deployment.md`](docs/sites-deployment.md)。

## 验证

运行全部 Node.js 测试：

```bash
node --test "tests/*.test.mjs"
```

检查图片格式、路径与新目录布局：

```bash
python tools/audit_site_images.py --summary-only
```

图片审计需要 Python 和 ffprobe。内容生成、讲义证据和导入工具的说明见 [`tools/README.md`](tools/README.md)。

## 常见问题

### 克隆非常慢或磁盘占用很大

请使用浅克隆：

```bash
git clone --depth 1 --single-branch --branch main https://github.com/WMK965/306-helper.git
```

完整历史包含大量图片版本，不适合只用于本地运行。

### Windows 下 `pnpm dev` 或 `pnpm build` 失败

这两个脚本包含 POSIX 风格的环境变量写法。Windows 建议直接使用本文档中的 Node 命令，或使用 Git Bash / WSL。

### 本地页面能打开，但图片缺失

先运行：

```bash
node --test "tests/*.test.mjs"
python tools/audit_site_images.py --summary-only
```

确认运行时数据中的图片路径位于 `public/`，没有被误放到 `resources/`；同时检查 `src/data/asset-delivery.json` 是否覆盖了需要同源发布的目录。
