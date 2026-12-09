# 不会游泳的兔子

基于 [Astro Theme Pure](https://github.com/cworld1/astro-theme-pure)，保留上游 Apache-2.0 许可证和主题署名。

## 写文章

在 `src/content/blog/` 新建 Markdown 文件，例如 `my-first-post.md`。复制 `welcome.md`，修改标题、摘要、发布时间、标签和正文。用 `draft: true` 隐藏草稿，准备发布时改为 `draft: false`。

```markdown
---
title: '我的第一篇文章'
description: '用一句话介绍文章'
publishDate: '2026-10-20T12:00:00+08:00'
tags: ['生活']
draft: false
comment: false
---

## 今天想记录的事

这里开始写正文。
```

图片放到 `public/images/`，用 `![图片说明](/images/example.jpg)` 引用。文件名决定文章网址，发布后尽量不要修改。

## 网站导航与介绍

编辑 `public/navigation.json`：category 分类、name 名称、url 网址、description 说明、mark 缩写。导航使用 category 大类和 subcategory 子分类。已从爱达杂货铺首页及其 36 个可加载子分类导入 510 个不同站点，过滤可识别的推广内容，并保留原有收藏。

站名、简介与菜单在 `src/site.config.ts`，关于页在 `src/pages/about/index.astro`。

## 提交与发布

博客源码仓库：https://github.com/Wintbun/Wintbun.github.io 。正式网址：https://wintbun.github.io 。

GitHub Pages 自动发布文件已准备在 `.github/workflows/pages.yml`。使用个人站点仓库 `Wintbun/Wintbun.github.io`，在仓库 Settings → Pages → Source 选择 GitHub Actions。此仓库名可以使网站运行在域名根路径，主题内的链接无需加前缀。发布流程使用 GitHub 内置的临时令牌，无需配置个人访问令牌。

之后提交到 main 分支会自动安装依赖、生成静态页面并发布到 https://wintbun.github.io 。文章文件在 `src/content/blog/`，可以直接在 GitHub 网页上新增或编辑，点击 Commit changes 提交。

提交后可到仓库 Actions 页面查看进度；“发布个人博客”流程成功后，更新会出现在正式网址。如果流程失败，打开失败步骤查看原因。

## 搜索收录

网站提供 robots.txt、站点地图与文章元数据。公网可访问不等于已被搜索引擎收录；可以在百度搜索资源平台或 Google Search Console 验证网站并提交站点地图，收录时间与排名由搜索引擎决定。

## 首页壁纸与信息卡片

右上角“切换壁纸”可选择三张高清风景，浏览器会记住选择。图片位于 `public/wallpapers/`，来源见该目录的 SOURCES.md。

首页接入无需密钥的免费服务：Open-Meteo 天气（个人非商业使用）、一言诗词、Frankfurter / ECB 每日参考汇率。城市默认为北京，可在天气卡片切换。数据使用浏览器缓存减少请求，网络失败时显示提示，汇率标注实际数据日期。

接口说明：https://open-meteo.com/en/docs 、https://developer.hitokoto.cn/sentence/ 、https://frankfurter.dev/ 。

## 私有访问统计

已接入 Umami，登录 https://cloud.umami.is/ ，打开「不会游泳的兔子」查看访问量、每日趋势和热门页面。保持分享链接关闭，统计仅在你的登录后台查看。

配置在 `src/analytics.config.ts`，两个正式域名共用同一 Website ID，从接入后开始记录，不能补录历史。浏览器拦截脚本或启用 Do Not Track 时，访问可能不会计入。
## 导航来源排序

新增导航综合酷啦鱼、虫部落快搜、迷鹿导航、终极导航和 AIGCLIST。`public/navigation.json` 的 `sourceCount` 表示在这五个来源中的收录次数，`sources` 为公开来源网址；分类内按次数降序，多站收录的卡片显示「几站收录」。整理范围与去重规则见 `NAVIGATION-SOURCES.md`。原有个人收藏与书签继续保留。

## 任务工作台

首页「工作台」把网址按使用顺序整理为任务清单。点击导航条目旁的「＋」加入当前清单，展开工作台可改名、写备注、上移或下移步骤，并勾选完成。「下一步」打开第一个尚未完成的网站，不会自动同时打开多个标签页。

- 支持多份清单，每份最多 40 个网站，最多 20 份。
- 清单和完成状态只保存在当前浏览器，不随账号同步。清理浏览器站点数据会删除这些内容，建议定期导出 JSON 备份。
- 分享链接包含当前清单的网址和备注，不包含其它清单或完成记录。接收方可先查看网站名称和域名，确认导入后保存为独立副本。
- 导入备份会合并为新清单，不覆盖原清单；删除当前清单后可在同一页面撤销。
- 本站不会把工作台清单上传到服务器。分享链接的内容由获得链接的人查看。
