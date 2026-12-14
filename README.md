# 书屿 eBookisle

[打开书屿](https://dapengfeng.github.io/eBookisle/)，输入完整书名或作者全名，按回车或点击「搜索」。按 `/` 可以快速聚焦搜索框。

## 搜索示例

| 输入 | 匹配方式 |
| --- | --- |
| `《红楼梦》` | 书名可以带书名号。 |
| `Pride and Prejudice` | 英文书名忽略大小写，需保留副标题和版次等信息。 |
| `Jane Austen` | 查找作者全名与输入一致的作品。 |

书屿只显示精确匹配的结果。同名且作者一致的版本合并展示，点击版本链接即可前往原站。若只找到同名书目，可以用它核对作者和出版年份。

搜索由浏览器实时发起，书屿不保存书籍或搜索记录。

## Z-Library 和 PDF

若浏览器无法读取 Z-Library 的搜索页，点击「在 Z-Library 搜索」可携带当前书名或作者前往原站。普通网页无法读取新标签页的内容。

如需将结果带回书屿，可在桌面版 Edge 或 Chrome 中加载本仓库的可选扩展。

1. [下载仓库 ZIP](https://github.com/DapengFeng/eBookisle/archive/refs/heads/main.zip) 并解压。已克隆仓库可直接使用本地目录。
2. 打开 `edge://extensions` 或 `chrome://extensions`，启用开发者模式，选择「加载解压缩的扩展」，选中含 `manifest.json` 的 `extension` 目录。
3. 刷新书屿，搜索后点击「在 Z-Library 搜索」。原站正常展示书目后，保留该标签页并切回书屿查看精确匹配项。

只有原站返回明确的 PDF 下载链接，书屿才显示「下载 PDF」。点击后会检查文件内容，并以 `书名.pdf` 作为建议文件名。不能用于文件名的字符会替换为空格。可右键点击下载按钮复制原链接。

若原站没有返回结果、要求登录或拒绝访问，扩展无法获取相应内容。扩展仅处理从书屿打开的搜索页中的书目信息和用户点击的下载，不读取或保存账户凭据。

## 本地预览

```sh
python -m http.server 8000 --bind 127.0.0.1
```

在仓库根目录运行上述命令后，打开 [本地预览](http://localhost:8000/)。

## 测试

使用 Node.js 运行匹配规则测试。

```sh
node --test tests/search.test.cjs tests/zlibrary.test.cjs
```

## 部署

纯静态网站，无需安装依赖。开发分支为 `main`，GitHub Pages 发布 `gh-pages` 分支的根目录。

```sh
git push --atomic origin main:main main:gh-pages
```
