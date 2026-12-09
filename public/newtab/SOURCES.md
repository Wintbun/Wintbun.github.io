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
