# 互动新方向｜把控制权交给观众，而不是把动效开大

检索窗口：2026-10-26 至 2026-12-26 UTC。与[34 项视觉、演示与动效参考](visual-research-2026-12.md)互补，这里只关心**人动了什么，对象因此怎样变化，能否纠错和验证**。日期分别标注为文章发表、编辑收录、仓库创建或模型提交，并非同一种事件。读的是公开项目、作者说明和模型卡，不把别人的演示说成本机实测。没有安装外部 Skill、下载示例站资产、申请模型推理或上传任何客户素材。

## 这次改变取舍的案例

| 可核日期与一手入口 | 可借鉴的具体原则 | 方寸的独立做法 |
|---|---|---|
| 12-23 [Codrops 收录](https://tympanus.net/codrops/2026/12/23/new-on-the-creative-web-2/) · [Eleveight 3D Camera Demo](https://demos.eleveight.studio/camera) · [操作说明](https://tympanus.net/codrops/discover/3d-camera-demo/) | 光圈是可调对象，物理按钮和键盘都能触发操作。材料的质感提示哪里可以碰。 | 把装配顺序、可拾取镜筒、橙色快门、光圈叶片和同画面曝光对照串起来。关动效仍能试拍。[代码 C53、C59] |
| 12-23 同期收录 · [分件浏览](https://delorean.evilrabbit.com/) · [编辑介绍](https://tympanus.net/codrops/discover/delorean-time-machine/) | 旋转和逐件展开是不同动作。收录说明能看见部件不等于有装配推理。 | 不搬车、模型或主题。原创概念机加入逆序受阻、局部拖回和吸附；无三维资料时另走透明画片。[代码 C53、C60] |
| 12-23 同期收录 · [Grid Studio](https://grid.berrielbrands.com/) | 工具能直接改几何、撤销和重试，过程本身就是作品。 | 导线跟随端点中心；改变连接后计算通路，而不是给图片加热点。[代码 C54、C56] |
| 12-16 [Qinghe Ban 自述三维棋盘实现](https://tympanus.net/codrops/2026/12/16/3d-chess-game-threejs-webgpu/) | 先有独立的规则状态，再给动作和场景表现。 | 先校验装配、目标与测量；WebGL2 与结构图共用同一份进度。没有搬运棋子或游戏系统。[代码 C52–C55] |
| 12-09 [Daiki Fujita 的两种浏览路径](https://tympanus.net/codrops/2026/12/09/daiki-fujita-portfolio-2026/) | 深度探索和快速查阅不应互相排斥。 | 投影整页与手机放大移动同一实验节点；电路实物图与符号图共用连接。[代码 C52、C54] |
| 11-25 [Brice Deguigne 的模拟式作品集](https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/) | 场景材质、物件行为和交互要协调，还要考虑图形能力差异。 | 玻璃灯丝、电木开关、黄铜旋钮、金属镜筒分别承载发光、拨动、旋转与抓取。保留非拖动操作，不要求 WebGPU。 |
| 11-14 [Sandbase 的拆解实现记录](https://sandbase.ai/blog/interactive-exploded-view-ai-3d-mesh/) | 要查中间间隙、终点及原位复合；网格表面片不能证明真实机构。 | 只采用可反向定位的进度与抽查方法。未调用文中的收费服务。 |

12 月 23 日是编辑文章日期，不代表这些网页均在当天上线，也不是用户量排名。刻意放弃三种做法：仅滚屏才自动拆解、点击任意处只浮一段说明、用一张“正确完成”的位图充当实验终态。三者都解释不了错误路径。

## 开发者关注度与可复用的提示思路

按 GitHub 公开仓库检索近期三维交互、可解释工程图和科学教学项目。下表为 2026-12-26 17:35 UTC 按仓库 API 复核的 `created_at` 与累计 `stargazers_count`，是筛选信号，不是本月新增或全网榜单；仓库条目可继续变化。只取产品理念，不引入任何一个作为播放依赖。

| 项目 | 仓库创建 / 星数快照 | 转译成我们自己的指令 |
|---|---|---|
| [Inkworks](https://github.com/Moh4696/inkworks-skill) | 11-25 / 1,200 | 用一个真实变量同时驱动器件几何和读数。先算角，再画光路、法线和刻度。 |
| [Atlas of Physics](https://github.com/nathanliow/atlas-of-physics) | 10-28 / 417 | 让练习就在概念旁边，读懂一页后立刻能验证，不把所有练习堆在尾页。 |
| [Homescape](https://github.com/muratozturkdev/homescape) | 11-07 / 360 | 几何能程序生成就别要求观众下载模型；只画这堂课能操作的部分。不接家庭设备。 |
| [Walk-In](https://github.com/Motionsites-AI/walk-in-skill) · [作者公开的提示词](https://github.com/Motionsites-AI/bakery-tour/blob/main/PROMPT.md) | 12-21 / 292 | 改变状态时保持视点和构图可比。A/B 曝光用同一张图，不让两次生图的内容漂移伪装成变量后果。 |
| [铜匠实验室](https://github.com/sdvch/tongjiang-lab) | 10-28 / 249 | 把一节科学内容压到一组可动、可测、能撤回的动作，不引入额外学习平台。 |

[可直接改写的五种原创玩法指令](../assets/labs/recipes.json) · [静物样片提示词](../assets/labs/meter-prompt.txt) · [画片提示词](../assets/labs/layer-prompts.json)。用户自己的图和事实须按新题重新校对。授课中的术语、数字、图例和任务用 HTML，不焊死在插图里。

## 生成模型：能准备素材，不替作者证明结构

- **有公开模型文件**：inclusionAI 的 [Ming-Image-0.2-Design-Layer 模型卡](https://huggingface.co/inclusionAI/Ming-Image-0.2-Design-Layer)与[提交记录](https://huggingface.co/inclusionAI/Ming-Image-0.2-Design-Layer/commits/main)显示，仓库 11-25 初始化，12-01 有大文件及卡片更新。可编辑 RGBA 和语义分层值得关注。分层不保证边缘、遮挡与层序都正确。方寸只定义透明素材的消费接口，不依赖这套模型。
- **有研究说明和权重路线**：11-09 [Meshy 团队 SAM3D-Part](https://huggingface.co/blog/meshy-ai-team/sam3d-part-interactive-part-generation-from-existi)从已有三维网格的视图选取部件并返回原坐标系；细镂空、大量遮挡仍是限制。不能从一张照片断言精确内部零件或真实装配步骤。
- **已实现**：本次用内置生图工具按原创文本分别生成一张静物、远山底片和两张透明画片，验证了橘色赤狐与前景松针的真实交叠。相机五组几何自行编写。没有运行上面两种外部模型，也没有把预览效果宣传为自动识别、CAD 逆向或任意设备数字孪生。
- **下一步，未发布能力**：在取得授权的部件数据后，可试每件坐标、父子关系、可移动轴与允许操作范围的导入。仍需来源校对与专业人员验收装配条件，不直接把 AI 补出的内构当作操作指南。

## 验证原理的旧资料与浏览器文档

以下为既有依据，复核于 2026-12-26 UTC，**不是 12 月刚发布**。

- 光圈与互易关系：[Sony，2019-08-21 更新](https://www.sony.com/electronics/support/articles/00025973)；可操作图解的经典例子：[Cameras and Lenses，2020-12-07](https://ciechanow.ski/cameras-and-lenses/)。本例只对比整档曝光，不模拟景深。
- 电路操作思路：[PhET 直流电路](https://phet.colorado.edu/en/simulations/circuit-construction-kit-dc)。定阻关系与功率核对 [OpenStax 公式](https://openstax.org/books/physics/pages/19-key-equations)、[电功率](https://openstax.org/books/physics/pages/19-4-electric-power)，镜面核对[反射定律](https://openstax.org/books/physics/pages/16-1-reflection)。只模拟屏内指定模型。
- [W3C 非拖动替代](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)与[指针目标最小尺寸](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)：不仅给键盘，也允许点两端和按钮。放大实验按钮目标用 44 CSS px，非宣称 WCAG 最低要求就是 44 或整稿已通过无障碍认证。
- [MDN 指针捕获](https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture)、[SVG 屏幕变换](https://developer.mozilla.org/en-US/docs/Web/API/SVGGraphicsElement/getScreenCTM)、[Three.js 拾取](https://threejs.org/docs/pages/Raycaster.html)和[渲染器](https://threejs.org/docs/pages/WebGLRenderer.html)。支持程度要用本机测试，不靠文档猜。
