# 演示与网页动效调研｜2026-10-26 至 12-26

检索截至 2026-12-26（UTC）。**主表 34 项：15 个窗口内新建仓库、8 个近期更新的已有项目、3 个设计奖案例、8 篇作者拆解。** 另列提示词原始样例和稳定技术资料。关注的是有无可检查的设计和实现过程，而非把热门项目搬进依赖。

- 热度证据来自 [GitHub 仓库搜索接口](https://docs.github.com/en/rest/search/search#search-repositories) 和各作者仓库。日期分别指 API 的 `created_at` 或 `pushed_at`；★ 是当日检索时的累计 `stargazers_count`，有取样时差。不是月增量、安装量或活跃人数。新建日期不等于发布日；已有仓库一次推送也不证明具体功能当天上线。
- 可重查的检索式包括 `PPT created:2026-10-26..2026-12-26 stars:>100`、`slides presentation created:2026-10-26..2026-12-26 stars:>40`、`animation prompt created:2026-10-26..2026-12-26 stars:>20`、`web animation skill pushed:2026-11-16..2026-12-26 stars:>200`、`motion design skill pushed:2026-11-16..2026-12-26 stars:>600`。按星数排序后回到作者页面，去掉无关软件、镜像和只靠题名的匹配。以下是定向样本，不是全网排行榜。
- CSSDA 的 Website of the Day 分数是评委评分，不是用户数。Codrops 日期是文章发表日，不代表网站上线日或访问量。仓库功能按公开说明/项目演示判断，未在本机安装这些第三方 skill，也不把作者标注的效果当自己的实测。
- 在方寸内复验的是本次新写的本地实现。未抓取参考站的原图、模型、脚本或音乐；独立生成 8 张图、重写讲稿和动效。公开参考不是素材授权。

## 1. 最近两个月新建：先看演示和提示词，再看热度

| 创建日 | 项目及累计 ★ | 具体看点 → 在方寸怎样重新做 |
|---|---|---|
| 11-28 | [ref-to-pptx-skill](https://github.com/forguse/ref-to-pptx-skill) · 1,088 | 先看参考的层级和页型，再做逐页渲染复核 → 用“主题身份 / 机制 / 可选素材 / 专有内容”四分法，不转存参考截图。 |
| 11-27 | [oil-slide](https://github.com/oil-oil/oil-slide) · 355 | 图像定方向、可编辑内容另建 → 我们只让模型画纯素材，标题、数据、题目始终是 DOM。 |
| 11-26 | [UI Moments](https://github.com/guanmo-ai/ui-moments) · 801 | 手能操作的动效索引更容易选型 → 用真演示作预览，可换页、选点、拖时间和复制指令。 |
| 11-21 | [papercraft](https://github.com/xikhar/papercraft) · 5,298 | 纸材、折线、视线和光照共同定义风格 → 图志用同一张纸、同类线条和正片叠底，避免每页更换装饰。 |
| 11-14 | [antialgorithm](https://github.com/mankidev/antialgorithm) · 2,377 | 抵抗默认审美的趋同 → 同一份内容先出三个不同空间结构，比较正文，不把换色计作新稿。 |
| 11-10 | [image-ppt](https://github.com/fatdog-pro/image-ppt) · 468 | 看图和标注文本须分开处理 → 在原图上重读焦点百分比，放大说明与实际成像一起检查。 |
| 11-07 | [ppt-effects](https://github.com/HY-hue113/ppt-effects) · 156 | 大量页型和效果应该有对照样本 → 配方有 ID、目的、指令、源码和可重放中间帧。 |
| 11-05 | [anim-slides](https://github.com/KehanLiu/anim-slides) · 105 | SVG 能让对象本身解释一个动作 → 叶脉、光圈、跑道、拱廊的路径都可由代码重画。 |
| 11-04 | [lanshu HTML PPT](https://github.com/cclank/lanshu-html-ppt-templates) · 215 | 同为讲稿，概念、模型、数据的承载方式不同 → 照片讲图不塞进三列步骤，数据单用同一刻度。 |
| 10-30 | [歸藏设计](https://github.com/op7418/dsh-guizang-design) · 1,310 | 杂志排版和数字海报的阅读次序不同 → 图志先读标题再看图，暗场让大字与光学物体各占一边。 |
| 10-29 | [code-animation-prompts](https://github.com/XiaoyeCodes/code-animation-prompts) · 2,211 | 提示词、静帧和离线筛选串起来 → 方寸把筛选换成实时页面对照，提示词从当前款和当前页生成。 |
| 10-29 | [reanimate](https://github.com/NiazMorshed2007/reanimate) · 4,358 | 视觉运动可以拆成时间和几何测量 → 只测自己的起点、中段、终点及中断，不从别人的成品复刻素材。 |
| 10-29 | [unslop](https://github.com/heydamir/unslop) · 33,988 | 通用 UI 容易留下同一类视觉习惯 → 去掉同构卡片墙、多余胶囊和全页霓虹，恢复投影尺度。 |
| 10-27 | [HTML 讲解板](https://github.com/sirioberati/YouTube-AI-Motion-Graphics) · 319 | 把“讲什么、长什么样、何时运动”分开 → 先写证据与停顿点，再定页面数据和入场配方。 |
| 12-04 | [cinematic-deck](https://github.com/romanticamaj/cinematic-deck) · 124 | 电影感来自景别和节奏，不是黑色背景 → 一张远景、一次取景、三个分镜。保留手动推进，未引入音轨。 |

## 2. 旧项目近期有更新，不列为“本月新发”

| 最近推送日 | 项目及累计 ★ | 采用的原则 / 没带入的部分 |
|---|---|---|
| 12-25 | [花叔设计](https://github.com/alchaincyf/huashu-design) · 32,866 | 先盘点可用资产和备选方向；不接外部工具链，不上传资料。 |
| 12-24 | [transitions.dev](https://github.com/Jakubantalik/transitions.dev) · 8,126 | 过渡应有明确适用对象。把配方和可看、可试的示例放在一起。 |
| 12-23 | [bang-motion](https://github.com/bangtutorial/bang-motion) · 3,990 | 大字、色块、前景是三件事 → 套印式入场分开控制主体与标题，最终对齐。 |
| 12-19 | [Cinetic](https://github.com/Leonxlnx/cinetic) · 13,474 | 简报要包含场景、受众和动作意图。这里由已有 Agent 负责导演，不另搭工作室。 |
| 12-10 | [花叔动效](https://github.com/alchaincyf/huashu-motion) · 3,877 | 改动建议落到时间与对象 → “讲图页 42% 时遮住了边缘”比“更高级”可验收。 |
| 12-09 | [iArt motion-skills](https://github.com/iart-ai/motion-skills) · 3,745 | 用具体发生了什么组织提示词，而非仅列情绪词；本地按对象与结果重新写。 |
| 12-05 | [oil-motion](https://github.com/oil-oil/oil-motion) · 3,426 | 区分物体真的变形与视角在移动。后者直接平移/遮罩/缩放，不生成无谓视频或精灵序列。 |
| 11-06 | [大师 PPT](https://github.com/chuspeeism/dashi-ppt-skill) · 12,089 | 用真实正文比较主题 → 图谱可停在提纲、步骤、数据或互动上换款，不能只有封面。 |

特别对照：[MotionSites 的两阶段首屏提示](https://github.com/imkepler/MotionSites-claude-skill/blob/main/plugins/motionsites-web-builder/skills/motionsites-web-builder/examples/prompt-hero.md) 用阶段明确前后关系（10-26 推送样本，**不是热门证据**）；[MotionVault](https://github.com/xiyu519/MotionVault) 把效果和可复制提示词相连（最近核实推送 09-19，**窗外参照**）。方寸把长滚动换成讲者能停住的一页、一次切换；指令由本项目重新撰写，不是原词的搬运或翻译。

## 3. 按设计质量筛，不用星数代替审美判断

| 2026-12 | CSS Design Awards · 当日作品 | 落到哪一页 |
|---|---|---|
| 14 日 | [The Fold](https://www.cssdesignawards.com/sites/the-fold/50839/) · 8.28 | 印刷隐喻、字形和表面感 → 套印的网点图要能脱离标题独立存在。 |
| 18 日 | [BBF](https://www.cssdesignawards.com/sites/bbf/51037/) · 8.36 | 极简摄影、轻视差 → 光影长镜把左墙留给字，不在照片上放漂浮面板。 |
| 21 日 | [A Journey of Wonder](https://cssdesignawards.com/sites/a-journey-of-wonder/50986/) · 8.22 | 绘画与编辑式旅程 → 用连续的同一纸色串起两张手绘图版，观察点由观众选择。 |

## 4. 作者技术拆解：把交互网页改成讲者可控的节拍

| 发表日 | 一手案例 | 转译决定 |
|---|---|---|
| 12-23 | [Clipo](https://tympanus.net/codrops/2026/12/23/clipo/) | 纸带滚轮把信息流变成物体运动；方寸用跑道线交接而非拷贝原动线。 |
| 12-21 | [197 Historias Ilustradas](https://tympanus.net/codrops/2026/12/21/197-historias-ilustradas/) | 插画与 DOM 文字分别承担画面、阅读；用一条时间轴编排多个入场时刻。 |
| 12-18 | [Emotion Agency](https://tympanus.net/codrops/2026/12/18/emotion-agency/) | 同一世界里的摄像机和文字要相互让位 → 用同一线稿从章标题缩到提纲，文字后入。 |
| 12-15 | [Orchestrated](https://tympanus.net/codrops/2026/12/15/orchestrated/) | 运动设计师需要自己定位时间，而不是描述“再慢一点” → 图谱提供拖动时间和原配方还原。 |
| 12-02 | [What the Rain Saw](https://tympanus.net/codrops/2026/12/02/what-the-rain-saw/) | 静止场景也可以用相机产生叙事 → 长镜只移动照片，字不跟着飞。 |
| 11-10 | [Kinetic Typography on Scroll](https://tympanus.net/codrops/2026/11/10/kinetic-typography-gsap/) | 文字节奏需要主次，仍用 HTML 呈现 → 中文按意群入场，不逐字破坏读序。 |
| 11-09 | [au-rél.io](https://tympanus.net/codrops/2026/11/09/au-rel-io/) | 从一致网格产生多种尺寸的遮罩 → 另写八栏单多边形开幕；不是八份图片。 |
| 10-26 | [Animating with Agents](https://tympanus.net/codrops/2026/10/26/animating-agents-gsap-animaxxing/) | 把计划、提示、实现和手工校正分步 → [配方](motion-cookbook.md)里写清触发、对象、时序和退出。 |

## 5. 从模型能力回到浏览器

- 12-08 [Google 的图像模型公告](https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/)与 12-21 [Anthropic 模型公告](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6)是对近期图像生成、多模态和编程方向的补充依据，不代表当前账户有这些产品权限。这里只使用当前会话已有的图像生成工具，未在生成器里绑定型号、预览服务、付费接口或联网依赖。
- 稳定技术不是 12 月首发。以 [FLIP 原文（2015，2022 更新）](https://aerotwist.com/blog/flip-your-animations/)、[Web Animations](https://developer.mozilla.org/en-US/docs/Web/API/Element/animate)、[时间定位](https://developer.mozilla.org/en-US/docs/Web/API/Animation/currentTime)、[取消动画](https://developer.mozilla.org/en-US/docs/Web/API/Animation/cancel)、[clip-path](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/clip-path) 与 [SVG pathLength](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/pathLength) 为原理参考。用原生 API 是为了离线、少依赖且能被已有 Agent 改写；没有内嵌第三方动效库。
- [W3C 交互触发动效说明](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)、[系统减弱偏好](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion) 和 [原生对话框](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog) 决定“用户可关、信息不丢、操作可返回”。这里是工程参考，不声称获得无障碍认证。
- 实测及其局限见[工作台](studio-workflow.md)和风格提炼记录。未来优先跟踪可编辑物体分层、逐区域参考一致性、可访问的共享元素转场；没有可靠离线后备前，不把实验性绘图或在线模型设为播放前提。
