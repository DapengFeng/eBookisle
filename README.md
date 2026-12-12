# 书屿 eBookisle

[打开书屿](https://dapengfeng.github.io/eBookisle/) · [中文图书](https://dapengfeng.github.io/eBookisle/#language=zh) · [资源导航](https://dapengfeng.github.io/eBookisle/#tab=sources)

书屿是一个在浏览器中运行的跨站电子书检索站。输入时先匹配站内书目，按回车或点「跨站搜索」后查询外部书库。点击书封可查看版本信息，前往原网站阅读或下载。站点只发布书目和链接。

## 检索范围

| 来源 | 查询方式 |
| --- | --- |
| Project Gutenberg | 本地官方书目快照和原站关键词检索 |
| 书格、Standard Ebooks | 提取原站公开搜索结果中的图书标题和链接 |
| 中文维基文库 | MediaWiki 检索，结果可能包含篇章 |
| OpenStax | 出版社书目接口 |
| Open Book Publishers | 在 Crossref 中按出版社 DOI 前缀查询专著与编著 |
| OAPEN、LibGen | 点击带关键词的外部链接后前往原站，不会自动查询 |

提交查询时，浏览器直接向五个在线来源发送关键词，不附带登录凭据。每个在线来源最多取首批 12 条，单站超时不影响其他结果。外部链接可用性和书籍许可由对应站点决定。OpenStax 和 Open Book Publishers 的备用检索链接使用必应限定站点查询。LibGen 收录了部分未经授权的副本。

- 中文支持常见繁简字形，部分外文名著可用中文译名检索。
- 可按语言、来源和分类筛选，切换网格或列表。分享链接可恢复站内关键词和筛选，收件人主动提交后才会查询外站。
- 按 `/` 聚焦搜索框。书架和外观偏好保存在当前浏览器的 localStorage 中。
- 收藏不在设备间同步。检索范围是书目信息，未包含书籍正文。

## 数据和使用

- `data/catalog.js` 由 [Project Gutenberg 官方 CSV](https://www.gutenberg.org/ebooks/offline_catalogs.html) 中的 Text 记录生成。日期为电子书上架日期，一部作品可以有多个版本。每条记录链接到[原站图书详情页](https://www.gutenberg.org/policy/linking.html)。
- `data/curated.js` 收录额外的开放教材与技术书，链接至作者、学校、项目或出版社提供的资源。版本和使用许可请核对原站。
- `data/zh.js` 为逐字搜索映射。网站插画和部分示意书封采用 AI 生成，其余书封由 CSS 排版。

## 本地预览和更新

双击 `index.html` 即可打开，也可以在项目目录执行 `python -m http.server 8000 --bind 127.0.0.1`，然后访问 [localhost:8000](http://localhost:8000/)。

以下命令在项目根目录执行，生成脚本只需 Python 3.10+ 标准库。

```sh
# 从官方压缩书目更新，不下载任何图书正文
python tools/build_catalog.py

# 或指定已下载的 CSV / CSV.GZ
python tools/build_catalog.py path/to/pg_catalog.csv.gz

# 可选，在 Windows 上重新生成繁简字形映射
python tools/build_zh.py
```

更新后检查书目数量、中文搜索、书架、筛选和原站链接，再提交变动。增加精选书时请在 `data/curated.js` 中使用唯一的英文短 ID 和正确的来源 URL，无需调整古登堡索引。

## GitHub Pages

开发分支为 `main`，Pages 的发布源为 `gh-pages` 分支根目录。入口和全部静态资源使用相对路径。合并更新后，可在确认当前提交是待发布版本后运行 `git push origin main:gh-pages`。不要强制推送。首次发布如果未自动启用，在仓库 Settings → Pages 中选择 Deploy from a branch，然后选择 `gh-pages` 和 `/(root)`。
