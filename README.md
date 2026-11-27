# 306 Helper / 西综题库

一个以静态内容为主的医学复习题库，覆盖政治、内科、病理、外科、生理、生化六类内容，包含题库练习、补充测试、口诀/数字速记、数字填空、讲义原页与逐题证据，以及浏览器本地保存的作答记录。

> [!IMPORTANT]
> 项目包含大量讲义和题页图片：`public/` 约 209 MiB，`resources/` 约 118 MiB。仅做本地运行或部署时，请使用 `--depth 1` 浅克隆，避免下载完整历史图片。

基于[rray1228/neike-306-tiku](https://github.com/rray1228/neike-306-tiku)，由 965 重构自用。

## 主要更改内容
- 梳理文件位置
- 移除 OpenAI Site 和 访客统计
- 计划：深色模式、精简页面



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

只在需要查看历史或维护旧分支时才使用完整克隆：

```bash
git clone https://github.com/WMK965/306-helper.git
```

### 3. 安装依赖

```bash
pnpm install --frozen-lockfile
```

### 4. 启动本地开发服务器

```bash
pnpm dev
```

默认监听：

```text
http://127.0.0.1:4173/
```

从手机或同一局域网的其他设备访问：

```bash
pnpm exec vite --host 0.0.0.0 --port 4173
```

然后使用本机局域网 IP 访问，例如 `http://192.168.1.10:4173/`。

## 项目目录

```text
.
├── index.html                    # Vite 浏览器入口，挂载 src/main.jsx
├── src/                          # React 前端
│   ├── main.jsx                  # 浏览器启动入口
│   ├── App.jsx                   # 题库主界面
│   ├── NumericMemory.jsx         # 数字填空界面
│   ├── asset-path.js             # 静态图片路径解析
│   ├── data/                     # 运行时题目、讲义、证据和目录 JSON
│   └── *.css                     # 页面与功能样式
├── public/                       # 站点实际引用的图片
│   ├── biochemistry/
│   ├── med/
│   ├── pathology/
│   ├── physiology/
│   ├── politics/
│   ├── surgery/
│   └── tests/
├── resources/                    # 未引用/工具专用图片归档，不参与发布
├── tools/                        # 内容生成、审计、图片与构建辅助工具
├── tests/                        # Node.js 测试
├── docs/                         # 维护文档和历史报告
├── .github/workflows/            # GitHub Pages 自动部署
├── vite.config.ts                # Vite 开发与 GitHub Pages 构建配置
└── package.json
```

构建产物 `dist-pages/`、依赖目录 `node_modules/` 和临时目录 `tmp/` 不应提交。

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

`resources/` 保存未引用、仅工具使用或历史格式的图片，不进入 GitHub Pages 发布产物。`public/` 与 `resources/` 均按学科/测试大类组织。

## 构建与本地部署

### 本地静态构建

```bash
pnpm build:pages
pnpm preview
```

打开：

```text
http://127.0.0.1:4173/
```

`pnpm build:pages` 会生成 `dist-pages/`，并创建 `dist-pages/404.html` 作为 GitHub Pages 的 SPA 回退页。

### GitHub Pages 子路径构建

仓库当前使用 `/neike-306-tiku/` 作为 GitHub Pages 子路径。

Windows PowerShell：

```powershell
$env:BASE_PATH='/neike-306-tiku/'
pnpm build:pages
pnpm preview
```

此时访问：

```text
http://127.0.0.1:4173/neike-306-tiku/
```

macOS / Linux：

```bash
BASE_PATH=/neike-306-tiku/ pnpm build:pages
pnpm preview
```

`dist-pages/` 是纯静态产物，可部署到 GitHub Pages、Nginx、Caddy、Cloudflare Pages 或任意静态文件服务器。

仓库中的 `.github/workflows/deploy-pages.yml` 会在推送到 `main` 后自动构建并部署 `dist-pages/`。

## 验证

运行全部 Node.js 测试：

```bash
node --test "tests/*.test.mjs"
```

检查图片格式、路径和目录布局：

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

### 本地页面能打开，但图片缺失

先运行：

```bash
node --test "tests/*.test.mjs"
python tools/audit_site_images.py --summary-only
```

确认运行时数据中的图片路径位于 `public/`，并且没有被误放到 `resources/`。
