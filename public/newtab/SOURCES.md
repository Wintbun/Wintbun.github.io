# 新标签页设计参考与素材

此版本重新实现了布局，保留本站原有数据结构、收藏、工具与在线更新逻辑。

设计参考（仅参考布局与交互，没有引入这些项目的源代码）：
- Bonjourr：https://github.com/victrme/Bonjourr ，https://online.bonjourr.fr/ 。参考时钟、日期、首屏留白，以及按需打开设置。
- Tabliss：https://github.com/joelshepherd/tabliss ，https://web.tabliss.io/ 。参考全幅壁纸、低干扰入口。
- nightTab：https://github.com/zombieFox/nightTab ，https://zombiefox.github.io/nightTab/ 。参考分类、编辑状态和网站整理操作。
- 柠檬起始页：https://github.com/Redlnn/lemon-new-tab 。参考搜索与快速访问并存的结构。

网站图标：Simple Icons（CC0），https://github.com/simple-icons/simple-icons 。下载时保留 SVG 的 title；自带的 GitHub、Notion、Bilibili、YouTube、Gmail、小红书、知乎、豆瓣图标存放在 assets/icons 中，不在运行时访问第三方图标服务。网站商标归各自所有者。

背景复用本站 public/wallpapers 的 lake.webp 与 forest.webp。原始照片与 Unsplash 许可见 ../wallpapers/SOURCES.md。

用户的收藏、便签、待办与偏好仍保存在当前浏览器，不写入仓库。

## 第三方壁纸目录

- 必应：使用必应每日图片接口 https://www.bing.com/HPImageArchive.aspx 获取近 8 日目录；保留每张图片的版权信息和原始来源链接。
- Wallhaven：使用 https://wallhaven.cc/api/v1/search 获取月度热门，固定 purity=100 且再次筛选 purity=sfw；展示原始作品页，不代理或重新托管原图。
- Deepin 静态与动态：来自 https://github.com/linuxdeepin/deepin-wallpapers 的 deepin/ 与 deepin-livewallpapers/；原作者为 Deepin Technology Co., Ltd.，许可见该仓库 LICENSE（CC BY 4.0），不使用 nonfree 目录。构建时可能生成缩小、裁切的预览图；原图和视频直接从官方仓库加载。
- 自定义文件只保存在当前浏览器，视频使用 IndexedDB，不写入备份或仓库。

同源目录由 scripts/refresh-newtab-wallpapers.mjs 在发布前更新，发布工作流每 6 小时触发一次；来源暂不可用时保留上次成功的目录并显示状态。GitHub 定时任务的实际执行时间可能延迟。

## 2.0 桌面启动器设计

独立实现的应用图标网格、列表视图、带键盘控制的站点搜索、右侧设置抽屉与底部实用工具栏。仍使用原有 `rabbit-newtab-v1` 数据键，添加可选字段，不要求重新安装扩展。新增 OpenAI 图标来自 Simple Icons 13.0.0（CC0）；内置海岸、沙丘、远山背景复用本站原有 Unsplash 素材。

## 2.1 照片与搜索

参考必应首页的全幅摄影背景、以搜索为中心的布局与底部图片信息。使用本站自己的品牌、分类收藏和工具菜单，独立实现，未复制必应代码或品牌素材。

## 2.2 完整日历

公历、农历、节气与常见节日计算使用 lunar-javascript 1.7.7（6tail，MIT）：https://github.com/6tail/lunar-javascript 。脚本本地托管并压缩，完整许可证见 vendor/lunar-LICENSE.txt。节日不等同于法定放假或调休安排，日历未据此标注休息日。周数按 ISO 8601 计算。
