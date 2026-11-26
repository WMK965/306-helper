# Tools

本目录保存题库的离线内容生产、审计、媒体处理和构建辅助工具。

## 目录结构

```text
tools/
  *.py / *.mjs / *.swift   # 内容导入、生成、审计、修复与 OCR
  build/
    sites-vite-plugin.ts    # OpenAI Sites 构建资源复制插件
  pdf/
    build_image_pdf.py      # 将渲染页组成 PDF
    compress_embedded_images.py
```

生成结果去向：

- 运行时内容：`src/data/`
- 页面图片：`public/`
- 审计/修复报告：`docs/reports/`
- 临时文件：`tmp/`（已忽略，不应提交）

## 常用命令

从仓库根目录运行：

```bash
pnpm run audit:content
pnpm run audit:deployment-assets
pnpm run check:sites-artifact
pnpm run build
pnpm run build:pages
```

内容重导入命令保留在各科目说明和脚本 `--help` 中。例：

```bash
python3 tools/build_numeric_memory.py --source <306目录> --render
python3 tools/import_mnemonics.py <导出目录>
```

## 约束

- Python 内容脚本以仓库根目录为工作目录，使用 `tools/` 查找同目录辅助文件。
- 大多数构建脚本需要原始 PDF/DOCX，部分源文件不在仓库内。
- 不要手工编辑生成物后再运行不受控的导入；先确认内容负责人和对应修订记录。
- 新增工具优先进本目录，不把一次性临时文件留在仓库根目录。
