# Studio / 方寸独立模板

- 编辑 deck.json 后在本目录执行 `python -B build_deck.py`。文字、条形图、题库都是数据，图案来自 motifs.py；base.css 管版式，skin.css 管本款视觉，profile.json 管默认动效。交付前检查三屏，正文溢出要拆页。
- 样稿里的图片是为方寸生成的示意素材，不是实拍、真实产品或机构背书。示例数字属虚构。做新题目请替换内容、图片、Logo、问题和数字来源；无关素材不要随稿交付。正式立项请用生成入口和自己的 --config，而不是给样稿只换标题。
- images 以 ID 登记：每项需要 src（包内 PNG/JPEG/WebP）和 alt（非空描述），可选 focus（x、y，两项 0–100）。封面 cover、看图 plate、收束 closing 可用 image 引该 ID。看图页放大以 focus 为中心。移除 image 后还需去掉 points，改为矢量构图。稿件只用已获授权的本地素材。文件名及元数据避免私人信息。
- 实验页可直接操作，键盘和点按可替代拖动；手机用「放大操作」。题目和变量在 deck.json，脚本和样式在 modules/。新增未带入的机制，要通过原制作入口按这份配置重新导出，不能只把 lab 名字改掉。[代码 C52–C60]
- 概念相机的 image 仅作试拍对照，不调用摄像头。调光圈和快门观察相对曝光；不模拟景深与运动模糊。电路仅为屏内定阻模型。光箱使用三张已对位的画片，底层满版，其上两层为带 alpha 通道的 PNG；替换后要检查合成和错序。样板的画片和静物由 AI 生成，不是实拍或结构鉴定。
- 部分看图页的「动手找证据」对应 points 里的 target。换图需重新检查问题、原图中心百分比、两轴容差和解释，不能把旧坐标当作新图的答案。没有适合的证据就换玩法。
- 切换动效：从 recipes.json 选 ID，给单页或整稿填 motion；优先顺序为单页、整稿、profile 默认。none 禁用该页入场。motion.js 含实际时间线。系统减弱动效优先，底栏也能关闭舞台入场和视频；独立粒子开场可直接跳过，不受底栏重播控制。
- 背景默认静态。需粒子先用 --homepage particles 导出，随包携带本地 WebGL 依赖；使用 Python 本地服务。相机另带经典脚本版 Three.js（同一发行文件，仅改模块装配），无 WebGL2 时切换互动结构图。可选封面视频仅用本地 video 和 poster，声音关闭；不能与同页 image 混用。另有独立海洋风入口。
- 预置字库：Noto Sans SC、Barlow Condensed ExtraBold，以及仅宋体款携带的 Noto Serif SC。来源 https://github.com/google/fonts/tree/main/ofl ，各附 fonts/ 下 OFL 文件。字体按各自 SIL OFL 1.1 使用。保留 THIRD-PARTY-NOTICES.txt；有粒子或概念相机时保留 vendor/THREE-LICENSE.txt。方寸代码和模板遵循随附 LICENSE、NOTICE；用户稿件和独立第三方内容不自动改用该许可。
