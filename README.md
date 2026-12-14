# Newshadow

[官网](https://yg917.github.io/MyVirtualApp/) · [分身演示](https://yg917.github.io/MyVirtualApp/#demo) · [接入文档](https://yg917.github.io/MyVirtualApp/docs.html) · [Host 源码](https://github.com/YG917/Newshadow-Host)

Newshadow 是我做的 Android 多实例 SDK。同一款应用可以运行多个分身，各自保存数据，也能单独启动和停止。

我用一份待办清单做了[交互演示](https://yg917.github.io/MyVirtualApp/#demo)。工作和生活两个空间可以分别编辑，旁边同步显示对应的 Java 调用和启动结果。

## 本地预览

纯 HTML、CSS 和 JavaScript。GitHub Pages 直接发布 `main` 分支根目录。

```sh
python -m http.server 8080 --bind 127.0.0.1
```

[项目首页](http://127.0.0.1:8080/) · [接入指南和 API 参考](http://127.0.0.1:8080/docs.html)
