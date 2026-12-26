# 资源与发布边界

| 资源 | 本机 | Git 仓库 | 边界 |
|---|---|---|---|
| 方寸默认 Logo | 有 | 有 | 用户确认本项目默认使用；项目公开不据此另授商标许可，自有受保护部分依根 LICENSE |
| Noto Sans SC 完整字体 | 有 | 有 | 随 fonts/OFL.txt 保留 SIL OFL；完整字体避免换中文缺字 |
| Noto Serif SC、Barlow Condensed ExtraBold | 有 | 供随模板分发 | 来自 Google Fonts，保留 [Noto Serif SC OFL](https://github.com/google/fonts/blob/main/ofl/notoserifsc/OFL.txt) 和 [Barlow Condensed OFL](https://github.com/google/fonts/blob/main/ofl/barlowcondensed/OFL.txt)；宋体只随使用它的款式导出 |
| 视觉图谱的 8 张示意图、封面预览 | 有 | 供作为示例 | 本次独立文字提示生成，主图与细节图各四张；[原始提示词入口](../.agents/skills/fangcun/references/motion-cookbook.md)。不声称 AI 图独占版权、事实准确或任意用途商用授权，不含参考站原图 |
| 试拍静物、雪山、赤狐、松枝和互动操作截图 | 有 | 供作为示例 | 本次用内置生图工具按原创文字生成四张图，后两张有透明通道。[静物提示词](../.agents/skills/fangcun/assets/labs/meter-prompt.txt)、[三层画片提示词](../.agents/skills/fangcun/assets/labs/layer-prompts.json)；不是客户图或参考站截图，不保证独占或商用权 |
| Three.js | 有 | 有 | 官方发行文件，vendor/THREE-LICENSE.txt 保留 MIT；概念相机由程序建模，输出包中使用同一库的本地经典脚本适配，不含第三方模型或材质包 |
| 固定舞台 CSS | 有 | 有 | 来源 frontend-slides；根 THIRD-PARTY-NOTICES.txt 保留 MIT |
| 海岸与锦鲤图 | 有 | 有 | 原项目已确认生成素材；本次项目公开仅在依法有权许可的范围内适用根 LICENSE，不声称独占版权或任意商用授权 |
| 旧默认海浪视频/poster | .private-assets/waves | **无** | 已有本地示例，公开再分发权未确认；不自动上传 |
| 用户船模 150 帧/15 张图 | .private-assets/carrier | **无** | 用户素材，公开再分发权未确认；不自动上传 |
| 客户稿件、附件、成品 | decks/ 等 | **无** | 防止内容和敏感资料误提交 |

本机的私有媒体仅在明确选择后由 `new_deck.py` 复制进本次稿件。克隆后的缺失素材不会自动从旧 D 盘或外网取回；须提供授权文件，否则采用 none。用户已要求按非商业条件公开项目；自有部分适用根 [LICENSE](../LICENSE)，第三方原许可保持独立。公开不代表权利来源已获司法确认，新增资源仍须核验授权。

源码/文档来源 hash 见 skill 的 `references/provenance.json`。这是来源与适配证据，不是自动证明版权授权。保留效果，不带旧 CSSC 品牌或业务底稿；不提交旧单位的成品归档 JSON。

Studio 共享源和分款证据见 [提炼目录](../.agents/skills/fangcun/references/extractions)。默认图谱携带示意图的原始提示词。使用自己的配置时不带这些词；演示数据、复用的证据文字、答案、图片原始字节及可能的元数据仍在交付物内，请先做授权和隐私复核。图谱试稿也属于客户内容，不得纳入公共仓库。
