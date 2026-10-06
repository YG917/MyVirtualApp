# Newshadow 介绍页

Newshadow 的静态介绍页，状态为“目前正在维护中”。展示应用多实例运行视图、三层结构，
以及当前 `ShadowSpace` / `shadow.space.api.*` 的公开接入接口。无构建依赖，不加载外部字体或分析服务。

## 页面内容

- 维护状态说明和公开 Host 接入示例入口。
- Application 生命周期接入示例，可复制代码。
- 分组接口速览，支持按方法名称或用途搜索，展开读取签名和调用条件。
- MAIN 进程、后台线程、请求提交、停止／删除登记等接口边界。
- 保留三层 SVG、滚动高亮、移动端目录和减少动效模式。

公开 Host 示例：https://github.com/YG917/Newshadow-Host

线上预览：https://yg917.github.io/MyVirtualApp/

## 目录

```text
index.html              页面、接口说明与原创 SVG
assets/css/style.css    样式和响应式布局
assets/js/main.js       目录、图形动效、接口搜索和代码复制
assets/img/favicon.svg  项目标记
.nojekyll               GitHub Pages 直接发布静态文件
```

## 本地预览

在此目录运行：

```text
python -m http.server 8080 --bind 127.0.0.1
```

打开 http://127.0.0.1:8080/ 。GitHub Pages 使用仓库 `main` 的根目录。
维护接口说明时以对应 SDK 版本的公开门面为依据；网站只提供说明，不执行 SDK 激活或分身操作。
