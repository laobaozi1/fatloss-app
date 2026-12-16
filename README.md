# 减脂记录 PWA

纯静态网页 App，无后端。文件：index.html / style.css / app.js / data.js / sw.js / manifest.webmanifest / 图标。
- 数据存在手机浏览器 localStorage（key: fatloss.v1），设置页可导出/导入备份。
- AI 识图：OpenAI 兼容 /chat/completions，默认 DeepSeek `deepseek-flash`，Key 只存本机。
- Aldi 价格与营养在 data.js，价格日期见 ALDI_DATE。
- 需要 HTTPS 托管（如 GitHub Pages）才能安装到桌面和离线使用。
