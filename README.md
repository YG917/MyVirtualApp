# Newshadow 介绍页

Newshadow 的静态介绍页，状态为“目前正在维护中”。展示应用多实例运行视图、三层结构，
以及当前 `ShadowSpace` / `shadow.space.api.*` 的公开接入接口。无构建依赖，不加载外部字体或分析服务。

## 页面内容

- 首页「视图对照台」：切换工作／日常两本示例手记，给每个视图独立添加或清空标记。仅在当前页面内存中演示，不连接设备、不持久化；关闭 JavaScript 仍能切换图示。
- Application 生命周期接入示例，可复制代码。
- 接入手册按宿主接入、授权、分身管理、日志与诊断筛选，可再叠加关键词，展开读取签名和调用条件。
- 区分启动请求与实际就绪、停止与删除：停止保留数据，删除会尝试清理该分身的数据。
- 普通日志的单参数开关、无密码 ZIP 离线导出、显式上传，以及旧宿主升级时需要移除的调用。
- 分层 SVG 配备章节锚点与滚动高亮；支持键盘、移动端目录与减少动效偏好。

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
