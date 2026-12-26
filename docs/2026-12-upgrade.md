# 方寸｜文稿到互动演示的本地升级

核查日：2026-12-26（Asia/Shanghai）。本次维护的是方寸 Skill 和海洋风启动器，不是替作者制作演示，也不升级用户的历史副本。

## 为什么优先做这几件事

旧版的用户是把讲稿交给现有 Agent 的培训者和需要在小屏自主学习的读者。原样运行基线后发现：

- 要求根据内容做游戏，但启动器不接受判断页，也不带可复用模块。模块里的结语还假设用户正在上 Agent 课。
- 合成稿的收束页给四项，只留下三项；四栏中的一段 300 字中文被裁切，原浏览器 QA 仍通过。反过来，只有一个步骤的合法稿会被“应有两步”的断言拒绝。
- 390 像素宽的手机完整显示 1920 宽的舞台时，25 像素的设计字号只剩约 5 个 CSS 像素。保持固定画面有必要，但只验证比例不能证明学生能完成阅读和操作。

## 一手资料与取舍

| 时间与状态 | 查到的变化 | 本地取舍 |
|---|---|---|
| 2026-12-21，厂商发布 | [Anthropic 视觉与空间能力说明](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6)提到密集图表、文档和前端可视化。 | 让可看图的 Agent 对照图例、时间、分母和渲染截图；把可精确判断的引用关系与几何检测留给本地程序。厂商对比不等于本项目实测。 |
| 2026-12-08，已发布，能力按产品而异 | [Google 生成式设计更新](https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/)说明独立图层、局部编辑和可编辑文字。 | 生成素材与事实文字分开，保留 HTML 文字、题库和可替换原句，不把整页做成一张图。未接入任何生图服务。 |
| 2026-12-14 合并；12-16 为 **Beta** | [Presenton #1062](https://github.com/presenton/presenton/pull/1062)与[版本记录](https://github.com/presenton/presenton/releases/tag/v0.9.13-beta)说明限制字数仍可能溢出，并在字体就绪后测量。 | 借鉴实际尺寸检查，不采用挤压字号的策略。报告定位到源页和字段，由 Agent 拆页。 |
| 2026-12-17，已发布复现基线 | [DeepPresenter v1.1.39](https://github.com/icip-cas/PPTAgent/releases/tag/v1.1.39)与[维护记录](https://github.com/icip-cas/PPTAgent/pull/263)将模拟输入测试和真实浏览器导出验证分开。 | 本地合成素材做确定性测试，另测全新解压目录的 HTTP 播放；不把单测当浏览器验收。 |
| 2026-12-14，正式浏览器版本 | [WebKit / Safari 27.3](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/)记录特定字体回退路径下的就绪问题及 VoiceOver 激活修正。 | 字体等待设超时，交互用原生按钮、键盘与文本反馈。实际测试的是 Chrome，不将这些修复当 Safari 已通过的证据。 |
| 2026-12-21 更新的现行规范，并非本月新 API | [WHATWG 惰性子树与模态框](https://html.spec.whatwg.org/multipage/interaction.html#inert-subtrees)、[WAI 对话框模式](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)。[Playwright 的可见性定义](https://playwright.dev/docs/actionability#visible)依然把透明度为零的元素视为可见。 | 不仅查透明度，还要隔离未揭示内容、检查焦点迁移和退出，还原同一轮答题。 |

以下是已有依据而非 12 月新发布：[2026-11-16 Google 从资料生成互动网页](https://blog.google/innovation-and-ai/products/gemini-notebook/interactive-sites/)、[2026-10-19 从来源复核演示提纲](https://blog.google/innovation-and-ai/products/gemini-notebook/co-create-slides-videos/)、[2024-12-12 WCAG 2.2 的目标尺寸及例外](https://www.w3.org/TR/WCAG22/#target-size-minimum)、[MDN 对均衡换行的支持说明](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/text-wrap)。这些资料支持设计方向，不证明方寸自动理解图像、核实结论或达到某一合规等级。

## 复现与边界

从[项目入口](../README.md)运行合成例子。字段、私有资料边界、大字操作及排版复测见 [C44–C46](../.agents/skills/fangcun/references/code-reference.md#c44原文核对与判断页)。无新增运行依赖。旧配置可以继续用；超过三项的收束页现在明确报错而非截掉数据。旧独立稿不会自动更新。

本地环境：Windows、Python 3.13.12、Node 22.22.1、仓库锁定的 Playwright 1.58.2、Chrome 159.0.8154.113 无头模式。用本机 Chrome 时把 `BROWSER_PATH` 设为其可执行文件，先按 README 安装开发依赖。

- `python -m unittest discover -s tests -v`：19 项通过，包括引文匹配、页码随首页变化、原文哨兵未随包复制、失败同路径重试、配置与许可。另运行 `node tests/test_judgement_game.cjs` 验证计分、重复提交、重玩与监听器清理。
- `python tests/browser_regression.py`：在全新目录解压并播放 4 页合成稿；另测双游戏、单步文稿。故意超长标题、中英文裁切的案例在三种视口均按预期失败，回归脚本核对原因后才通过。
- 另用 `npm run qa -- --deck <目录>` 测 6 页中文粒子、5 页内置锦鲤背景。验证粒子重组交接、跳过、三条鱼、逐项操作、深链、减弱动效下的末页键。所有正常稿在 1920×1080、1280×720、390×844 下验证，拦截非本地来源的页面 HTTP 请求，查看代表性截图。
- 临时使用本地脚本补测触控阅读、连续滚轮锁、Tab/Space/Esc、前后键及 Home，核对可访问性树快照没有提前出现下一步。没有让真实讲师完成试讲，不能据此量化学习效果。

**未测**：真机及屏幕阅读器、Safari/Firefox、私有海浪与船模、客户原稿、打印和 PDF。网络隔离是浏览器层面，非操作系统物理断网。几何检查不判断截图语义、动态对比度或任意第三方组件。后续优先跟踪浏览器字体和辅助技术变化、可本地验证的图表数据与原图标注关联；不预设将来模型效果。
