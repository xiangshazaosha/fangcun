# 视觉工作台｜用同一段内容挑构图

**先试观众能不能操作，再比较哪种画面讲得清楚。** Studio 自带[互动工坊](interactive-studio.md)、四款构图和一个本地选样页，不是新平台，也不要求安装其他 skill。制作真实演示先走[需求入口](intake.md)，仍是累计最多五题。模板研究和素材挑选本身不触发制作问卷。

## 最快路径

直接交给已有 Agent：

> 用方寸把我的稿件做成互动演示。先找一段最难讲清的内容，让我能直接操作、犯错和修正，看看前后差别。再试三种构图。把文字、数据和证据留在 HTML。不要把示意图当实物。换成我的题材后，给我看能上手的样页。

运行方式：Python 3.10+。以下从仓库根执行；单独携带 skill 时把脚本路径改到该 skill，输出仍选新的项目目录。**不自动打开**，不要复用已存在的输出路径。[代码 C35、C47、C51]

```powershell
# 图谱：先试五种操控，再试四套各八页的版式。只看版式可加 --no-labs
python .agents/skills/fangcun/scripts/create_gallery.py --output decks/visual-atlas

# 一段可核对的合成文稿，同时试三种排法；不沿用样图
python .agents/skills/fangcun/scripts/create_gallery.py --styles folio signal frame --config tests/fixtures/reading-room.json --manuscript tests/fixtures/reading-room.md --output decks/reading-choices

# 选定后从本题配置独立生成，不搬入未采用的方向
python .agents/skills/fangcun/scripts/new_deck.py --style folio --config tests/fixtures/reading-room.json --manuscript tests/fixtures/reading-room.md --output decks/reading-final
```

双击图谱里的 `index.html`。在「互动工坊」里拆装、试拍、接线、转镜或重排画片。点「版式与动效」后左侧选款，顶部选页，拖时间轴查中间帧、试换入场。讲图还能试「找图挑战」。「提示词与代码」提供玩法或整稿指令、当前示例的生图词、配置片段与真实源文件。「复制给 Agent」不包含客户稿件、附件或答案。修改提示词后按弹窗内的复制按钮。网页无自动保存；试换后要让 Agent 把选中的 `motion` 写入源数据。系统减弱动效优先。[代码 C51、C57–C60]

「单独播放」打开原配方和真实底栏。小屏看细节用本页大字/放大答题。文件模式如受本机浏览器策略限制，用图谱里的 `python serve.py`。正式验收和显式粒子开场用本地 HTTP。用户只要图或动效素材时不必生成整份演示。

## 内容 → 操作 → 构图与动作

先定一处操作以及它的反例：观众能改变哪项状态？做错时画面和结论有什么不同？用本题材料建互动，原理、字段和边界见[互动工坊](interactive-studio.md)。无关选题不夹带实验示例。下面的风格比较围绕同一处可操作内容做，不拿更华丽的转场置换原来能玩的动作。

| 先找出文稿里的… | 适合方向 | 把原理变成新内容 | 避开 |
|---|---|---|---|
| 需要一起细看的样本 | [纸上图志](styles/folio.md) | 从全貌到可见证据，页边图形复用章节线稿 | 给历史照片凭空添细节 |
| 想解释的单个构件 | [暗场光学](styles/signal.md) | 先照亮局部，再把变量放在同一尺度比较 | 假仪表、无意义发光 HUD |
| 一次交接或动词 | [套印竞速](styles/press.md) | 让斜向主体把视线交给下一步 | 每页都冲刺、文字歪到读不清 |
| 一个有纵深的现场 | [光影长镜](styles/frame.md) | 用人或器物作尺度，三个景别共用一个视觉线索 | 把概念图写成已建成的实景 |

1. **先拆成证据和示意。** 从原文提炼一句主张、一条可展示的原句、一处值得放大的局部和一个现场选择。图表数据有出处、单位、范围才画；没有就换成图版或步骤。保护原始文稿和授权范围。
2. **先做两种密度。** 用真标题和一页正文做方向比较，至少一页含最长的中文句或最窄的数据标签。三张只有背景不同的封面不算三种构图。选完才扩整稿。
3. **先排空位再生图。** 在 1920×1080 舞台标出标题、安全区域、主体方向和裁切方式。给模型的任务是制作独立无字素材，不是烤一整页。用有权使用的资料和已经可用的模型，禁止擅自上传客户原件、调用付费接口。若不适合生图就用实物原照或无图线稿。[动效与配图手册](motion-cookbook.md)
4. **回读实际输出。** 从生成图或授权原图的像素重新确认主体、边缘、光向和观察点。标两个相距足够远的细节；点过去若找不到证据就改说明或删掉点。不能把模型猜测的焦点当真。
5. **在讲解时刻做动作。** 上一页的结构可以缩成索引，真实数据可以从同一基线展开。给讲者停顿处和返回入口；别让自动动画代替提问、答案依据和重玩。小屏用真实对话框，不改变舞台构图。
6. **只交所选款。** `--config` 是经过整理、允许公开给这场观众的播放数据，不是原始文稿。生成器将其随包保存，禁止塞入密钥、备忘、未公开资料、未经授权的图片或隐含个人信息。需要原文核对才另传纯文本 `--manuscript`；原稿放服务目录外。[代码 C44–C46]

## 数据从哪里改

查看任一风格的 `deck.json`： [folio](../assets/styles/folio/deck.json) · [signal](../assets/styles/signal/deck.json) · [press](../assets/styles/press/deck.json) · [frame](../assets/styles/frame/deck.json)。字段、动作优先级、坐标和限制统一见 [C47–C51](code-reference.md#c47同一文稿多种可运行构图)。

- 选择模板示意时不传 `--config`；正式稿务必传本题配置。只给 `--title` 仅更改样稿标题，不会改写整份内容。
- `--art none` 是检查不带图片还能否讲清的方法，不会自动改写含“放大这张图”的文案。禁图移除观察点和寻证；相机改用色阶测试图。光箱玩法本身依赖画片，默认图谱禁图时跳过它；明确选用光箱时不能禁图。没有声明图片就不取任何示意图片。禁图不代表用户明确选择的品牌或视频也被移除。
- 受控密度建议：封面首选 4–8 个汉字，大外文最多一个短词；提纲三行、每项说明 1–2 行；分镜三张、每张一句；讲图两个到三个 2–4 字按钮；数据标签及单位要短。超过先拆页，不要用整体缩字号救场。
- 图谱按同一页序比较，优先拿几页关键片段试；粒子和单稿的全部动作另验。碰到海浪、船模、用户自定义特殊布局，按[原有风格合同](style-catalog.md)处理，不偷换素材。
- 改选中的独立包后运行包内 `python -B build_deck.py`；有原文依据时重复传 `--manuscript`。不要直接编辑生成 HTML。技能维护则改样稿数据、共享源或该款皮肤，再生成新目录。

## 检查和修订

开发机装好锁定的 Playwright 与兼容浏览器后，按[检查表](qa-checklist.md)测试。普通播放不需 Node。图谱回归针对完整四款默认样本；真实稿按单稿命令逐一验收。

```powershell
node tests/atlas_regression.cjs decks/visual-atlas
node tests/lab_regression.cjs decks/visual-atlas
node scripts/qa_deck.cjs --deck decks/visual-atlas/workshop --out .qa/workshop
node scripts/qa_deck.cjs --deck decks/visual-atlas/frame --out .qa/frame
python -B -m unittest discover -s tests -v
```

看报告中的页、字段、阶段和截图；重点查动效中段是否扫过关键文字、图表比例、观察点露底、键盘和大字。先改源再重建，不用零报错代替目视。仍需另行在目标投影、真实手机和读屏环境确认。

参考依据：[两个月的视觉与动效调查](visual-research-2026-12.md)；资源许可和原创范围见各款提炼记录、[素材与字库](../assets/studio/ASSETS.md)与 [LICENSE](../LICENSE)。
