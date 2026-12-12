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

## 本地预览

```sh
python -m http.server 8000 --bind 127.0.0.1
```

在仓库根目录运行上述命令后，打开 [本地预览](http://localhost:8000/)。

## 测试

使用 Node.js 运行匹配规则测试。

```sh
node --test tests/search.test.cjs
```

## 部署

纯静态网站，无需安装依赖。开发分支为 `main`，GitHub Pages 发布 `gh-pages` 分支的根目录。

```sh
git push --atomic origin main:main main:gh-pages
```
