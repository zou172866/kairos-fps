# KAIROS VAULT FPS — 美术风格与动效手感二审文档（V12.1 · Wave A + Wave B 后）

> **用途**：本文件用于直接投喂给外部审美 / 美术总监 / 动效设计 AI，对 **V11.7（初审 5.8/10）→ V12.1（commit `fc5efc3`，完成 Wave A + Wave B 全部 P0/P1/P2 整改）** 的最新实机画面、着色管线、第一人称手套、漫画刀光带、6 刀 Hero Frame、浅色漫画纸面主题及 HUD 做不留情面的二审复评。
> **配套截图**：全部 **15 张最新真实 WebGL2 实机截图（1280×720 原生 `ultra` 档）** 均已归档在 `e:\kong\kairos-fps\docs\screenshots\` 与 `docs/screenshots/review_v121/`，下方同时提供 **可点击本地链接** 与 **Markdown 内嵌预览**。

---

## 0. 给审美 AI 的二审指令（可直接连同本文档一起发送）

```text
请你继续扮演资深 3A 风格化射击游戏（参考《无主之地 4》《Valorant》《Apex 英雄》《罪恶装备》）的
主美 + 资深第一人称动效总监，基于下方《V12.1 二审文档》以及配套的 15 张最新实机 WebGL2 截图
（并可对照源码 shaders.ts / fpsWebglRenderer.ts / handGeometry.ts / fpsEngine.ts / overlay2d.ts），
对本作从 V11.7（初审 5.8/10）整改到 V12.1 后的表现做严格复评：

1. 禁止客套放水：逐条验收 V11.7 初审提出的 P0-1~P0-5、P1-1~P1-5、P2-1~P2-3 与动效参数体检
   是否真的落到位，明确标出「彻底解决 / 部分改善 / 仍有明显瑕疵」；
2. 重点补审一审缺失的「浅色漫画纸面主题（light）实机」、第一人称机械手套造型与握持比例、
   14 采样硬切漫画刀光带、全 6 把刀 Hero Frame 构图与按模式色彩剧本；
3. 尊重硬技术边界（零外部 PNG/GLTF/字体贴图、纯手写 WebGL2 + 2D Canvas + CSS、
   原生 300Hz 硬件 VSync 单帧 < 3.33ms 预算、全局唯一开源字体 Source Han Sans CN）；
4. 给出 V11.7 → V12.1 五维打分对比，并坦诚判断：哪些剩余问题真正值得再投大成本冲 9 分，
   哪些已经进入边际收益递减区、建议直接停手不改。
```

---

## 1. 项目定位与不可突破的技术边界

| 维度 | V12.1 当前实现（`fc5efc3`） | 给审美 AI 的硬约束 |
| :--- | :--- | :--- |
| **艺术方向** | 《无主之地 4（Kairos）》漫画重墨勾线 × 《罪恶装备》式硬切漫画动效 × 高对比战利品 FPS | 强调清晰前景/中景/远景分层、强战斗可读性与凌厉第一人称动作张力 |
| **渲染引擎** | 纯手写 **WebGL2 (GLSL ES 3.00)** + 同步 **2D Canvas 覆层** + **React 19 HUD** | **零外部 PNG/GLTF/贴图资源**，所有几何体、地砖网格、阴影与排线均由代码生成 |
| **性能与部署** | 在线页 + `1175.3 KB` 单文件离线 HTML（https://zou172866.github.io/kairos-fps/） | 实机 RTX 5070 Ti + 300Hz 原生 VSync 稳跑 **300 FPS · 0.3ms**；`render()` 内 **0 处每帧 `mat4*` 分配**，严禁引入重型后处理 FBO 链 |
| **字体硬红线** | 全局严格锁定开源字体 **`Source Han Sans CN`（思源黑体 CN）** | 严禁建议更换商用或系统字体；层级靠字重（`200–900`）、字号阶梯、墨描边与 `tabular-nums` 完成 |
| **自动化验收** | `npm run verify` **46/46 PASS**、49 处 GLSL `smoothstep(lo < hi)` 审计、`verify:fonts` 0 违规 | 所有 3D 网格须保持严格正签名体积（`computeSignedVolume > 0`），防光敏开关可一键关闭冲击帧 |

---

## 2. V11.7 → V12.1 整改对照清单（供二审逐项验收）

| 原初审条目 | V12.1 实际落地改法 | 源码锚点 |
| :--- | :--- | :--- |
| **P0-1 三层色板** | 环境金/青降级为工业黄铜 `ENV_BRASS` 与雾青 `ENV_MISTY_CYAN`；`uEmissiveCtrl` 区分环境灯条（`0.65` 常亮，无呼吸闪烁）与交互/敌人高光（`1.14`）；枪身大块面回归中性钢灰，元素/稀有色 ≤ 15% | [arenaGeometry.ts](file:///e:/kong/kairos-fps/src/engine/arenaGeometry.ts)、[weaponGeometry.ts](file:///e:/kong/kairos-fps/src/engine/weaponGeometry.ts)、[shaders.ts](file:///e:/kong/kairos-fps/src/engine/shaders.ts) |
| **P0-2 奶油双月与轨道弧缺口** | 主月缩小至奶油色（`normalize(0.46, 0.35, -0.82)`），新增冷银小卫星（`normalize(0.32, 0.44, -0.84)`）；`arcOcclude` 让青色轨道弧在双月墨环后截断，彻底消除“绿泥”混色 | [shaders.ts](file:///e:/kong/kairos-fps/src/engine/shaders.ts)（`SKY_FRAG`） |
| **P0-3 大气纵深与墨线衰减** | `CEL`/`OUTLINE`/`CREASE` 全管线接入与天空地平线同源的 `uFogColor / uFogParams / uFogScale`（环境 `1.0` / 敌人 `0.35` / 视模 `0.0`），远处墨边与折痕平滑退入大气雾 | [shaders.ts](file:///e:/kong/kairos-fps/src/engine/shaders.ts)、[fpsWebglRenderer.ts](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts) |
| **P0-4 敌人剪影优先级** | 三档描边宽（环境 `0.80×` / 交互 `1.00×` / 敌人 `1.60×` / 精英 `1.75×` / Boss `2.00×`）；8 类战斗敌人统一加 `#FF3B5C` 威胁自发光面罩/胸标/肩灯；世界标记缩至 20px 菱形并按 NDC `0.035..0.125` 准星避让淡出 | [enemyGeometry.ts](file:///e:/kong/kairos-fps/src/engine/enemyGeometry.ts)、[fpsWebglRenderer.ts](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts)、[overlay2d.ts](file:///e:/kong/kairos-fps/src/game/overlay2d.ts) |
| **P0-5 HUD 叠层与遮挡** | 顶部收敛为单行（波次横幅替换契约行不叠加）；`POINTER LOCK` 改为居中模态遮罩 `.lock-prompt-scrim`（`z-index: 19` 不挡暂停/HUD 按钮）；桌面 `.ammo-capsule` 去底板改 `32px` 墨描边大字；检视卡片压成 2 行停靠右下武器栏上方并延迟 `350ms` 入场；删除冗余 `ECHO-4 RADAR` 字样 | [FpsHud.tsx](file:///e:/kong/kairos-fps/src/components/FpsHud.tsx)、[fps-hud.css](file:///e:/kong/kairos-fps/src/styles/fps-hud.css)、[overlay2d.ts](file:///e:/kong/kairos-fps/src/game/overlay2d.ts) |
| **P1-1 视模明度分离** | `uViewmodel + uCamUp` 为视模朝上面追加 `0.22` 顶光带并将暗部下限抬升至 `0.62`，彻底告别枪身与暗地面粘连 | [shaders.ts](file:///e:/kong/kairos-fps/src/engine/shaders.ts) |
| **P1-2 第一人称漫画机械手套** | 新建 [handGeometry.ts](file:///e:/kong/kairos-fps/src/engine/handGeometry.ts)（炭钢灰 `#2A2F3A` + 护腕 + 青色指节灯，16 闭合盒体/手，严格正体积）；步枪右握把+左护木托握（开镜 0 遮挡）；6 把刀右手锚定右下腕部，抛刃滞空切张掌待接 `'open'`、落掌 `catchImpact` 瞬切紧握 `'closed'`，延伸袖口顺滑收出视口边缘 | [handGeometry.ts](file:///e:/kong/kairos-fps/src/engine/handGeometry.ts)、[fpsWebglRenderer.ts](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts) |
| **P1-3 硬切漫画刀光带** | 弃用旧版 4 层半透整刀残影，改用 **14 采样零 GC 环形缓冲（大步长圆弧中点插值）+ `SMEAR_VERT/FRAG`** 两阶硬切色带（内芯 `0.86` 提白 40%、外带 `0.36`、`vUv.x = 0.55` 硬切）+ 1 条 `#090B12` 墨色外轮廓 `GL_LINE_STRIP` | [shaders.ts](file:///e:/kong/kairos-fps/src/engine/shaders.ts)、[fpsWebglRenderer.ts](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts) |
| **P1-4 六把刀 Hero Frame & 马里旺 2+1** | 全 6 把刀主检视在 `p ∈ [0.34, 0.58]` 加入 ~300ms **Hero Frame 悬停**，刃面重心落 `(0.58, 0.52)`、四边留白 `≥ 16%`（彻底修复苦无/月镰出画与蝶刃截柄）；马里旺配色收敛为深紫 `#3B2A5C` + 霓虹粉 `#FF4FA3` + ≤10% 元素发光芯 | [fpsWebglRenderer.ts](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts)、[lootGenerator.ts](file:///e:/kong/kairos-fps/src/game/lootGenerator.ts)、[weaponGeometry.ts](file:///e:/kong/kairos-fps/src/engine/weaponGeometry.ts) |
| **P1-5 地面网格 / 墙脚 AO / 接触阴影 / 排线 / 岩柱折痕** | `fwidth()` 抗锯齿 4m/1m 程序化地砖网格（已提升至 uniform 控制流防边缘伪影）+ 压低平地掠射 Fresnel 泛白；`addBoxBoundsWithFootAo` 0.65m 烘焙墙脚假 AO；`SHADOW_VERT/FRAG` 地面椭圆接触阴影；`uHatchOffset` 相机角偏移消除“浴室门效应”；沙漠岩柱 `creaseMinDot: 0.35` 去除竖向线框感 | [shaders.ts](file:///e:/kong/kairos-fps/src/engine/shaders.ts)、[meshBuilder.ts](file:///e:/kong/kairos-fps/src/engine/meshBuilder.ts)、[enemyGeometry.ts](file:///e:/kong/kairos-fps/src/engine/enemyGeometry.ts) |
| **P2-1 击杀冲击帧（≤16ms）** | 爆头击杀 / 背刺处决 / 弹反触发 `16ms` 真实时间冲击帧：世界转漫画纸白 `#F2EEE6`、描边 `1.5×` 纯黑、并通过 `ImpactVictimPose` 快照保活阵亡敌人纯黑剪影；标题/暂停页提供「击杀冲击帧（防光敏可关）」持久化开关 | [fpsEngine.ts](file:///e:/kong/kairos-fps/src/game/fpsEngine.ts)、[fpsWebglRenderer.ts](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts)、[EndPauseModal.tsx](file:///e:/kong/kairos-fps/src/components/EndPauseModal.tsx) |
| **P2-2 3D 漫画拟声字** | 爆头/霰弹狙 `砰!`、背刺/近战杀 `嚓!`、破盾/破甲 `碎!`、弹反 `叮!`、爆炸杀 `轰!`（`>=0.14s` 限频、最多同屏 2 个），思源黑体 `900` + `4.5px` 墨边 + `-8°` 倾角 + `0.35s` 弹性弹出与防重叠推挤 | [fpsEngine.ts](file:///e:/kong/kairos-fps/src/game/fpsEngine.ts)、[overlay2d.ts](file:///e:/kong/kairos-fps/src/game/overlay2d.ts) |
| **P2-3 按模式色彩剧本** | `CEL_FRAG` 末尾单次 FMA `uGradeTint`（仅世界受影响、视模锁定 `[1,1,1]`）：广场冷钢青、空岛暮紫蓝、列车沙橙暖调 + 敌人反色冷青边缘光 `[0.12, 0.92, 1.0]`、堡垒/熔炉赤铜、速通高净度中性色 | [shaders.ts](file:///e:/kong/kairos-fps/src/engine/shaders.ts)、[fpsWebglRenderer.ts](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts) |
| **§5 动效体检：双层后坐力** | 拆分为 **快踢层**（`k=900, c=42, ω=30, ζ=0.70`，65% 冲量 ~115ms 干脆回弹）+ **慢抬层**（`k=135, c=18`，35% 冲量承接连射压枪，合成 clamp `[-0.06, 0.55]`） | [fpsEngine.ts](file:///e:/kong/kairos-fps/src/game/fpsEngine.ts) |

---

## 3. 核心动效与物理参数摘要（供参数体检）

| 系统 | V12.1 现行参数 | 说明 |
| :--- | :--- | :--- |
| **`3-1` 鬼畜抖枪** | 6-DOF `4ms` 子步进弹簧：`k=2600, c=50`（`ω≈51, ζ≈0.49`） | 连点 `3-1-3-1` 全程 C1 连续、0 镜头晃动、0 React 重绘 |
| **双层开火后坐力** | 快踢 `k=900, c=42`（65%）+ 慢抬 `k=135, c=18`（35%），`<=8ms` 子步进 | 单发 ~115ms 利落回弹，连射维持压枪上抬分量 |
| **切刀抛接 & 手套联动** | `tossParabola` + `catchImpact`（`0.72–0.74s`），`toss > 0.08` 切张掌 `'open'`，落掌瞬切 `'closed'` + 掌心下沉 | 手腕剥离高速自转角，避免前臂穿模乱甩 |
| **刀光带** | `SMEAR_MAX_SAMPLES = 14` + `stepDist > 0.11` 零 GC 圆弧中点插值 | 1 次 `TRIANGLE_STRIP` + 1 次 `LINE_STRIP`（`uFogScale=0`），Hero Frame 悬停自动收零 |
| **微顿帧 & 冲击帧** | 命中分档微顿帧 `0 / 18 / 28 / 32–85ms`；击杀冲击帧严格 `<= 16ms` 真实时间衰减 | 冲击帧在 `hitstopTimer` 之前按真实 `dt` 扣减，暂停/非战斗态立刻清零 |

---

## 4. 最新 V12.1 配套实机截图（全部 15 张 · 内嵌预览 + 本地链接）

> 所有截图均为 1280×720 原生分辨率、`ultra` 画质档、真实 WebGL2 渲染直出，无任何后期调色。

### 4.1 四大世界色彩剧本 + 浅色漫画纸面主题（5 张）

1. **标题首页（奶油双月 + 轨道弧缺口）** — [title.png](file:///e:/kong/kairos-fps/docs/screenshots/title.png)
   ![标题首页](./docs/screenshots/title.png)

2. **凯罗斯广场战斗（冷钢青调色 + 地砖网格 + 墙脚 AO + 步枪机械手套 + 无底板弹药）** — [combat-plaza.png](file:///e:/kong/kairos-fps/docs/screenshots/combat-plaza.png)
   ![凯罗斯广场战斗](./docs/screenshots/combat-plaza.png)

3. **浮空群岛（暮紫蓝大气雾纵深 + 20px 菱形标记 + 持枪手套）** — [sky-islands.png](file:///e:/kong/kairos-fps/docs/screenshots/sky-islands.png)
   ![浮空群岛](./docs/screenshots/sky-islands.png)

4. **武装列车（暖沙橙调色 + 砂岩柱去线框 + 敌人冷青边缘光与 `#FF3B5C` 威胁色）** — [train-heist.png](file:///e:/kong/kairos-fps/docs/screenshots/train-heist.png)
   ![武装列车](./docs/screenshots/train-heist.png)

5. **浅色漫画纸面主题实机（`light`，补齐一审盲区）** — [v121-light-theme-plaza.png](file:///e:/kong/kairos-fps/docs/screenshots/review_v121/v121-light-theme-plaza.png)
   ![浅色漫画纸面主题实机](./docs/screenshots/review_v121/v121-light-theme-plaza.png)

---

### 4.2 马里旺 2+1 副武器、漫画刀光带与全 6 把刀 Hero Frame（8 张）

6. **马里旺 2+1 副武器（深紫 `#3B2A5C` + 霓虹粉 `#FF4FA3` + 局部发光芯）** — [v121-sidearm-maliwan.png](file:///e:/kong/kairos-fps/docs/screenshots/review_v121/v121-sidearm-maliwan.png)
   ![马里旺 2+1 副武器](./docs/screenshots/review_v121/v121-sidearm-maliwan.png)

7. **两阶硬切漫画刀光带 + `#090B12` 墨色外轮廓 + 机械拳挥斩** — [v121-knife-slash-smear.png](file:///e:/kong/kairos-fps/docs/screenshots/review_v121/v121-knife-slash-smear.png)
   ![两阶硬切漫画刀光带](./docs/screenshots/review_v121/v121-knife-slash-smear.png)

8. **秘藏蝶刃 · 蝴蝶刀 Hero Frame（延伸手套 + 右停靠 2 行检视条）** — [v121-hero-butterfly.png](file:///e:/kong/kairos-fps/docs/screenshots/review_v121/v121-hero-butterfly.png)
   ![蝴蝶刀 Hero Frame](./docs/screenshots/review_v121/v121-hero-butterfly.png)

9. **极寒弯月 · 爪子刀 Hero Frame** — [v121-hero-karambit.png](file:///e:/kong/kairos-fps/docs/screenshots/review_v121/v121-hero-karambit.png)
   ![爪子刀 Hero Frame](./docs/screenshots/review_v121/v121-hero-karambit.png)

10. **炽焰肋差 · 热能短刃 Hero Frame** — [v121-hero-katana.png](file:///e:/kong/kairos-fps/docs/screenshots/review_v121/v121-hero-katana.png)
    ![热能短刃 Hero Frame](./docs/screenshots/review_v121/v121-hero-katana.png)

11. **秩序棱晶 · 相位秘藏刃 Hero Frame** — [v121-hero-phase.png](file:///e:/kong/kairos-fps/docs/screenshots/review_v121/v121-hero-phase.png)
    ![相位秘藏刃 Hero Frame](./docs/screenshots/review_v121/v121-hero-phase.png)

12. **幽影苦无 · 霓虹飞刃 Hero Frame（整刃 + 指环完整入画）** — [v121-hero-kunai.png](file:///e:/kong/kairos-fps/docs/screenshots/review_v121/v121-hero-kunai.png)
    ![幽影苦无 Hero Frame](./docs/screenshots/review_v121/v121-hero-kunai.png)

13. **猩红月镰 · 秘藏战镰 Hero Frame（整弯月镰刃 + 尾棘完整入画）** — [v121-hero-scythe.png](file:///e:/kong/kairos-fps/docs/screenshots/review_v121/v121-hero-scythe.png)
    ![猩红月镰 Hero Frame](./docs/screenshots/review_v121/v121-hero-scythe.png)

---

### 4.3 HUD 模态分层与防光敏设置（2 张）

14. **视角解锁居中模态遮罩（顶部零重影叠加，HUD 暂停按钮保持可点）** — [v121-unlocked-modal.png](file:///e:/kong/kairos-fps/docs/screenshots/review_v121/v121-unlocked-modal.png)
    ![视角解锁居中模态遮罩](./docs/screenshots/review_v121/v121-unlocked-modal.png)

15. **暂停面板「击杀冲击帧（防光敏可关）」与画质/分辨率/帧率设置卡** — [v121-pause-impact-toggle.png](file:///e:/kong/kairos-fps/docs/screenshots/review_v121/v121-pause-impact-toggle.png)
    ![暂停面板与防光敏开关](./docs/screenshots/review_v121/v121-pause-impact-toggle.png)

---

## 5. 请审美 AI 二审重点把关的 5 个问题

1. **浅色漫画纸面主题（图 5）**：在亮白地砖网格 + 浅灰蓝天空下，准星、无底板弹药大字、敌人剪影与奶油双月的对比度是否足够高？有无反光过曝或暗部过脏的地方？
2. **第一人称机械手套造型与可读性（图 2、6、7–13）**：刀皮检视下的右手手套与延伸前臂观感如何？步枪左下侧护木左手（图 2、4）是否足够一眼读出“手托护木”，还是依然偏像武器附件块？
3. **刀光带风格统一性（图 7）**：14 采样两阶硬切色带 + `#090B12` 外墨线是否已经和漫画刀身融为一体？内芯/外带比例、宽度与墨线粗细还有没有可精修处？
4. **敌人造型与建筑体块上限（图 2、4）**：在零贴图程序化网格 + 300Hz 约束下，目前敌人正面（如列车近景的狂徒）仍偏方块感、缺少行走摆臂/步态动画，这是不是现在拉低上限的最大短板？
5. **投入产出比与停手线判断**：对照初审 `5.8/10`，V12.1 现在到了什么段位？请直说哪些改动真能把视觉再往上拉一整档，哪些已经不值得继续折腾、可以直接收官。

---

## 6. 期望审美 AI 输出的二审报告格式

1. **V11.7 → V12.1 五维打分对比表**（美术风格完成度 / 色彩与可读性 / 3D 造型质感 / 第一人称动效手感 / HUD 版式审美 + 综合分 + 毒舌总评）。
2. **一审 P0/P1/P2 整改逐项验收结论**（彻底解决 / 部分改善 / 仍有瑕疵）。
3. **剩余最值得动刀的新 P0/P1（最多各 3 条，若无硬伤请直接写“无 P0，可收官”）**，附精确色值/参数/改法与性价比评估。
