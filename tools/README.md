# Tools

本目录保存题库的离线内容生产、审计、媒体处理和构建辅助工具。

## 目录结构

```text
tools/
  *.py / *.mjs / *.swift   # 内容导入、生成、审计、修复与 OCR
  site_image_utils.py      # 站点图片路径和 ffmpeg/ffprobe AVIF 工具
  assets/                  # 审核清单和导入输入
  build/
    sites-vite-plugin.ts    # OpenAI Sites 构建资源复制插件
  pdf/
    build_image_pdf.py      # 将渲染页组成 PDF
    compress_embedded_images.py
```

## 站点图片约定

- `public/` 中的站点图片统一使用 `.avif`，数据引用不写 `public/` 前缀。
- 普通讲义/题页：`<subject>/lecture-pages/...`。
- 合集页：`<subject>/lecture-collections/<collection>/...`。
- 专科阶段考试：`tests/stage-exams/<subject>/<collection>/...`。
- Mock：`tests/mock-exams/<collection>/...`。
- Practitioner：`tests/practitioner/<collection>/...`。
- 数字记忆：`<subject>/numeric-memory/...`。
- 未引用归档：`resources/...`，不进入站点发布目录。
- 渲染中间 PNG 可以保留在临时目录，但不得作为最终站点图片。
- 新脚本应使用 `site_image_utils.py` 的路径函数和 `ffmpeg` 转换函数；不要再用 PIL 写入站点图片。

生成结果去向：

- 运行时内容：`src/data/`
- 运行时页面图片：`public/`
- 未引用归档：`resources/`
- 审计/修复报告：`docs/reports/`
- 临时文件：`tmp/`（已忽略，不应提交）

## 常用命令

从仓库根目录运行：

```powershell
python tools/audit_site_images.py
python tools/optimize_site_images.py --dry-run
python tools/audit_deployment_assets.py --skip-visual-duplicates
pnpm run audit:content
pnpm run audit:deployment-assets
pnpm run check:sites-artifact
pnpm run build
pnpm run build:pages
```

内容重导入命令保留在各科目说明和脚本 `--help` 中。例：

```powershell
python tools/build_numeric_memory.py --source <306目录> --render
python tools/import_mnemonics.py <导出目录>
```

## 约束

- Python 内容脚本以仓库根目录为工作目录，使用 `tools/` 查找同目录辅助文件。
- AVIF 生成/校验依赖 PATH 中的 `ffmpeg` 与 `ffprobe`；审计脚本不依赖 PIL。
- 大多数构建脚本需要原始 PDF/DOCX，部分源文件不在仓库内。
- 不要手工编辑生成物后再运行不受控的导入；先确认内容负责人和对应修订记录。
- 新增工具优先进本目录，不把一次性临时文件留在仓库根目录。