# 书屿 eBookisle

[打开网站](https://dapengfeng.github.io/eBookisle/)

输入书名或作者，点击「跨站搜索」。也可在「单站搜索」选择网站直接检索。按 `/` 聚焦搜索框。

## 本地预览

```sh
python -m http.server 8000 --bind 127.0.0.1
```

浏览器打开 [localhost:8000](http://localhost:8000/)。

## 部署

纯静态网站，无需安装依赖。开发分支为 `main`，GitHub Pages 发布 `gh-pages` 分支的根目录。

```sh
git push --atomic origin main:main main:gh-pages
```
