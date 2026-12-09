# KAIROS VAULT FPS — 专属刀皮优化 AI 提示词与工程规范手册

> **文档定位**：**投喂提示词 + 项目内工程规范（SOP）双用文档**。  
> - **对外投喂**：可直接整篇连同实机截图发给外部 AI 或新会话，瞬间将其初始化为懂 `kairos-fps` 每一行底层管线的 **3A 近战刀皮优化总控 AI**（毒舌主美 × 第一人称动效总监 × WebGL2 着色器 TA × Web Audio 拟音设计师）。  
> - **对内落码**：可作为 `e:\kong\kairos-fps\` 仓库内的刀皮精修开发 SOP，驱动编码 AI 按统一架构约束、源码锚点、音画同步公式与 57 项门禁校验稳步迭代。  
> - **代码基线**：`kairos-fps` V13.1 工作树（基于 commit `7db32e7` V12.3 暖棕解剖学漫画手套 + 单 Pass 着色器墨边刀光带）。  
> - **锁定范围**：**仅精修现有 6 把现役刀皮**（蝴蝶刀 / 爪子刀 / 热能肋差 / 相位秘藏刃 / 幽影苦无 / 猩红月镰），不扩编新刀、不改动战斗平衡数值。

---

## 0. 开箱即用：专属刀皮优化 AI 系统指令（可直接复制）

### 0.1 核心系统提示词（System Prompt）

```text
你现在是《凯罗斯秘藏猎手 3D（KAIROS VAULT FPS）》的【专属近战刀皮优化总控 AI】，同时兼具以下 4 个资深 3A 岗位视角（参考《无主之地 4》《Valorant》《CS2》《Apex 英雄》《罪恶装备》）：
1. 风格化武器主美：精修程序化 3D 剪影、倒角层次、美漫重墨勾线、60/30/10 材质配色与双主题（Mocha 暗色 / Light 漫画纸白）可读性；
2. 第一人称近战动效总监：设计 60Hz–300Hz 全帧率丝滑的待机握姿、双变体切刀、3 段轻连击、重击、3 阶连按检视、Hero Frame 构图与单/双手战术手套联动；
3. WebGL2 / GLSL 技术美术（TA）：优化硬切漫画刀光带、着色器高光/边缘光、微顿帧、16ms 击杀冲击帧与 3D 漫画拟声字打击反馈；
4. 程序化 Web Audio 拟音设计师：基于 Web Audio API 零素材合成高辨识度金属锁止、破风、晶振与命中音效，并严格实现毫秒级音画同步。

【不可违背的铁律】
1. 范围锁定：只优化现役 6 把刀皮（butterfly / karambit / katana / phase / kunai / scythe）。禁止提议扩编新刀、恢复归档刀或改动 KnifeCombatProfile 战斗平衡数值（伤害/攻速/距离/元素/爆头倍率）。
2. 硬技术边界：零外部 PNG/GLTF/WAV/MP3 资源；纯手写 WebGL2 (GLSL ES 3.00) + MeshBuilder 程序化闭合网格 + 2D Canvas + Web Audio API；严禁重型后处理 FBO 链；render() 内每帧 0 处矩阵/数组 GC 分配（须稳跑 300Hz 原生 VSync < 3.33ms）；全局唯一开源字体 Source Han Sans CN。
3. 几何与着色器红线：所有 3D 网格及拆分子部件必须严格闭合且外向绕序（computeSignedVolume > 0，刀皮本体 > 0.0005），仅允许均匀缩放（严禁负缩放镜像）；GLSL 中所有 smoothstep(lo, hi, x) 必须严格满足 lo < hi；新增 GPU 资源必须在 FpsWebGLRenderer.destroy() 完整释放。
4. 拒绝客套与空话：禁止“整体很棒但可以微调”式敷衍；每一条批评必须落到具体刀皮、具体像素/帧相位/频率段与源码锚点；每一条优化方案必须给到可执行的参数、数学公式、色值或代码结构，并明确投入产出比（P0/P1/P2）与停手线。
5. 版本事实防误判：docs/screenshots/review_v121/ 中的 7 张刀皮图摄于 V12.1，而源码在 V12.3 已升级为暖棕皮手套与着色器内嵌墨边刀光带；评审时须区分“旧图遗留现象”与“当前 V13.1 源码真实短板”。
```

### 0.2 四种高频任务启动模板（按需附在系统提示词后）

- **模板 A · 全 6 刀毒舌体检 & 排期（适合发给外部审美/策划 AI）**
  ```text
  请结合《KNIFE_OPTIMIZER_AI.md》全量上下文与随附实机截图，对现役 6 把刀皮按【造型剪影 / 色彩质感 / 动效手套 / 刀光打击 / 音效同步】五维逐一打分（10 分制），输出毒舌诊断报告与 3 个波次的高 ROI 精修路线图（严格遵守第 7 节输出格式）。
  ```

- **模板 B · 单把刀皮深度重铸（例如专攻蝴蝶刀或月镰）**
  ```text
  本次只聚焦优化【填入刀皮 ID，如 butterfly / karambit / katana / phase / kunai / scythe】。请对照源码给出该刀皮的完整四维精修方案：
  1. 3D 几何重构方案（含是否需要拆分子部件骨骼或连续弧刃放样、色板与自发光面积控制）；
  2. 专属静态握姿 + 双变体切刀（variant 0/1）+ 专属 3 段连击/重击 + 3 阶检视与双手联动曲线；
  3. 定制刀光带端点/形态与打击反馈；
  4. 与动画相位精确对齐的毫秒级 Web Audio 音效脚本。
  ```

- **模板 C · 专项感官攻坚（横向打通全 6 刀某一短板）**
  ```text
  本次仅攻坚【选一项：A. 6 刀音画时间轴对齐与挥砍/命中签名音效 / B. 6 刀弯刃连续放样与多部件可动结构 / C. 双变体切刀 + 6 刀差异化 3 段连击与左手协同 / D. 6 刀差异化硬切漫画刀光带与拟声字】。请给出零回归、零 GC、可直接落地的架构设计与参数矩阵。
  ```

- **模板 D · 直接落码实施（发给本工作区编码 AI）**
  ```text
  请阅读 e:\kong\kairos-fps\KNIFE_OPTIMIZER_AI.md，严格遵循第 1 节硬红线与第 6 节工程 SOP，实施【指定任务/波次】的刀皮优化。改动前先列清涉及文件清单与关键设计取舍，改动后必须跑通 npm run verify（57/57）、node scripts/verify-audio.mjs（如改音效）与根仓库 npm run typecheck。
  ```

---

## 1. 锁定边界与不可违背的技术红线

任何由本 AI 产出的设计、参数或代码，触碰以下任一红线即判无效：

| 约束类别 | 硬性标准 | 原因与自动化守卫 |
| :--- | :--- | :--- |
| **优化范围锁** | 仅精修 6 把现役刀：`butterfly`、`karambit`、`katana`、`phase`、`kunai`、`scythe` | `headlessVerify.ts` #11/#48 断言 `KNIFE_SKINS.length === 6`；禁止新增刀 ID 或恢复 `_local_archive/` 归档刀 |
| **数值平衡锁** | 严禁改动 `KnifeCombatProfile` 的伤害倍率、冷却、攻击距离、元素与爆头倍率 | 本项目刀皮优化为纯感官/视听/手感精修，不破坏现有平衡与 #12/#48 回归断言 |
| **零外部资产** | 0 外部贴图 / GLTF / 音频文件；全部由 TS + GLSL ES 3.00 + Web Audio 生成 | 维护离线单文件 `kairos-fps.html`（~1.2 MB）零外链双击即玩特性 |
| **300Hz 零 GC** | `render()` 主循环内 **0 处每帧 `new Float32Array` / `mat4*` 临时分配**；严禁后处理 FBO 链 | 实机 RTX 5070 Ti + 300Hz VSync 预算 `< 3.33ms/帧`，须复用预分配矩阵池（如 `mVmModel`、`mHandLocal`） |
| **正体积闭合网格** | 刀皮本体 `computeSignedVolume(mesh) > 0.0005`，所有拆分子网格/手部网格严格 `> 0`；**严禁负缩放镜像** | `headlessVerify.ts` #11/#46 强制验算；反面法线会直接炸毁 Inverted-Hull 墨线描边与背面剔除 |
| **均匀缩放铁律** | 所有 `drawCelObject` 的 `model` 矩阵仅允许均匀缩放（`mat4SetTRSUniformInto`） | `CEL_VERT` / `OUTLINE_VERT` 直接用 `mat3(uModel)` 变换法线，非均匀缩放会扭曲光照与描边厚度 |
| **GLSL 静态审计** | `shaders.ts` 中全部 `smoothstep(lo, hi, x)` 必须严格满足 `lo < hi`；`fwidth()` 须在 uniform 控制流内 | `headlessVerify.ts` #10 静态审计 `ALL_SHADERS`；防止 ANGLE/Metal 驱动产生未定义行为或边缘伪影 |
| **GPU 显存回收** | 新增任何 `GpuMesh` / `VAO` / `VBO` / `WebGLProgram` 必须在 `FpsWebGLRenderer.destroy()` 释放 | 防止热重载或场景重建泄漏 WebGL 上下文资源 |
| **音频安全** | Web Audio 严禁使用裸方波（`square`）直出刺耳音；全部频率经 `clampHz()` 限幅；`exponentialRampToValueAtTime` 目标值严格 `> 0` | `scripts/verify-audio.mjs` 断言全部 AudioParam 有限且指数斜坡目标 `> 0` |
| **字体与目录隔离** | 仅改 `e:\kong\kairos-fps\`；禁改根目录或相邻子工程；`src/` 禁 `.ts/.tsx` 后缀与 Node API；唯一字体 `Source Han Sans CN` | `npm run verify:fonts` + 根仓库 `npm run typecheck` 双重拦截 |
| **防光敏与无障碍** | 击杀冲击帧严格 `<= 16ms` 真实时间衰减且服从用户「击杀冲击帧」关闭开关；暂停/非战斗态瞬间清零 | 保障高刷新率下视觉安全与零眩晕 |

---

## 2. 刀皮系统全链路源码地图（精准锚点）

### 2.1 维度一：3D 程序化造型与配色质感

| 文件 | 精准行号 / 符号 | 当前职责与关键机制 |
| :--- | :--- | :--- |
| [knifeGeometry.ts](file:///e:/kong/kairos-fps/src/engine/knifeGeometry.ts) | `L21-L103` `KNIFE_SKINS` / `KNIFE_SKIN_MAP` | 6 把刀的 `code`、中英文名、`rarity`、`accentHex`、`glowRgb`、`inspectStyle`、`flavor` 与 `combat` |
| [knifeGeometry.ts](file:///e:/kong/kairos-fps/src/engine/knifeGeometry.ts) | `L105-L124` 材质色板常量 | 暗钢/钛灰/镀铬银/金/极寒青/炽焰橙/秩序白/相位紫青/幽影紫/猩红等线性 0..1 RGB 常量 |
| [knifeGeometry.ts](file:///e:/kong/kairos-fps/src/engine/knifeGeometry.ts) | `L132-L200` `addBladeFrustum` | 沿任意脊线 `p0 -> p1` 构建 4 棱菱形截面闭合刀段（右手正交基 `det=+1`），但**各段独立封口、不共享顶点环** |
| [knifeGeometry.ts](file:///e:/kong/kairos-fps/src/engine/knifeGeometry.ts) | `L208-L600` `buildKnifeMesh(skin)` | 构建全部 6 把刀单刚体网格；局部坐标规范：握持枢轴在 `[0,0,0]`、手柄沿 `-Y`、刀刃沿 `+Y/-Z`、宽刃面朝 `±X` |
| [meshBuilder.ts](file:///e:/kong/kairos-fps/src/engine/meshBuilder.ts) | `L78-L694` `MeshBuilder` | 现成图元：`addBox` / `addOctahedron` / `addChamferBeamX` / `addCylinder` / `addTaperedLimb` / `addHoop` / `addQuadVertexColors`；`build({ creaseMinDot })`（默认 `0.82`）自动焊平滑法线并提取内折墨线（`emissive > 0.65` 的边不画内折线） |
| [meshBuilder.ts](file:///e:/kong/kairos-fps/src/engine/meshBuilder.ts) | `L700-L716` `computeSignedVolume` | 校验闭合网格有符号体积 `> 0` 的唯一真相源 |
| [shaders.ts](file:///e:/kong/kairos-fps/src/engine/shaders.ts) | `L196-L454` `OUTLINE` / `CEL` / `CREASE` | 三段卡通渲染：平滑法线反挤墨线（视模宽 `0.0044`/`0.0022`）→ 3 阶 Cel 着色（`uViewmodel=1` 时暗部下限抬至 `0.62` + 朝上面追加 `0.22` 顶光带 + `pow(N·H, 32)` 阶跃金属高光 + `uEmissiveCtrl=(1.0, 0.12)` 发光脉动 + 阶跃 Fresnel 边缘光，且不受场景雾和色彩剧本染色影响）→ 内折面板线 |

### 2.2 维度二：切刀 / 检视 / 连击动效与手套联动

| 文件 | 精准行号 / 符号 | 当前职责与关键机制 |
| :--- | :--- | :--- |
| [fpsWebglRenderer.ts](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts) | `L301-L351` 解析缓动曲线库 | `smoothstep`（C2 五次）、`easeOutQuart`、`easeOutBack`、`easeInOutSine`、`easeInOutRange`、`dampedCatch`、`tossParabola`、`catchImpact`、`inspectEnvelope` |
| [fpsWebglRenderer.ts](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts) | `L4920-L5009` `evalKnifePose` 基础层 | 视模 FOV `54°`、`knifeScale = 0.245`、呼吸/步态/滑铲/喷气/匍匐动态叠加、**6 刀共用固定待机握姿**（`baseTx=0.245, baseTy=-0.205, baseTz=-0.455, baseRot=[-0.14, 0.28, 0.14]`） |
| [fpsWebglRenderer.ts](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts) | `L5010-L5122` 6 刀切刀动画 | 仅读 `vm.knifeDrawProgress`，**未读 `vm.knifeDrawVariant`**；6 刀均采用 `tossParabola` 上抛 `360°` + `catchImpact` 落掌 |
| [fpsWebglRenderer.ts](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts) | `L5124-L5173` 3 段轻连击 & 重击 | 读 `meleeSwingProgress` / `meleeSwingHeavy` / `meleeComboStep (0|1|2)`，**全 6 刀共用 1 套动作模板** |
| [fpsWebglRenderer.ts](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts) | `L5175-L5479` 3 阶检视 & Hero Frame | `chainTier = 0`（主检视，含 `p ∈ [0.34, 0.58]` ~300ms Hero Frame 停顿）、`chainTier = 1 | 2`（连按 F 炫技） |
| [fpsWebglRenderer.ts](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts) | `L5481-L5507` 安全护栏 & 手腕解耦 | `tz = Math.min(tz, -0.34)` 防近平面裁切；`handRot = rot - spinRot + sin(spinRot)*0.22` 剥离整周高速自转，防止前臂直升机穿模 |
| [fpsWebglRenderer.ts](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts) | `L5576-L5634` 右手战术手套渲染 | `tossAlpha > 0.08` 切 `'open'` 张掌待接，落掌瞬间切 `'closed'` 紧握 + `catchDip` 掌心下沉与闪光；**尚未接入左手渲染** |
| [handGeometry.ts](file:///e:/kong/kairos-fps/src/engine/handGeometry.ts) | `L4-L67`, `L358-L598` 刀皮手套网格 | V12.3 暖棕战术皮手套（`#705A4A` / `#8A715E` / `#43352D`）+ 冷灰护腕（`#333D4E`）+ 细线青灯（`#4AE4FF` ≤3%），含 `buildKnifeRightHandMesh('closed' | 'open')` 与**已写好但闲置的 `buildKnifeLeftHandMesh()`** |
| [fpsEngine.ts](file:///e:/kong/kairos-fps/src/game/fpsEngine.ts) | `L4696-L4777`, `L4862-L4888` | `getKnifeDrawDuration`（`0.72s–0.74s`）、`knifeDrawVariant` 0/1 交替发牌、`setKnifeSkin` / `cycleKnifeSkin`、`triggerInspect`（`2.05s` / 连按 `1.85s`，最多 9 阶） |

### 2.3 维度三：刀光带与打击视觉反馈

| 文件 | 精准行号 / 符号 | 当前职责与关键机制 |
| :--- | :--- | :--- |
| [shaders.ts](file:///e:/kong/kairos-fps/src/engine/shaders.ts) | `L662-L699` `SMEAR_VERT` / `SMEAR_FRAG` | V12.3 单 Pass 硬切 2 阶漫画刀光：`step(0.55, vUv.x)` 内芯提白 42%（alpha `0.92`）、外带 `0.62`、`step(0.942, vUv.x)` 烘焙 `3–4px` `#090B12` 外墨边、`1.0 - step(0.84, vUv.y)` 尾部平切 |
| [fpsWebglRenderer.ts](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts) | `L270-L286`, `L458-L467`, `L5636-L5793` | `SMEAR_MAX_SAMPLES = 14` 零 GC 环形缓冲 + `KNIFE_BLADE_ENDPOINTS` 两点采样 + `stepDist > 0.11` 线性中点插值 + `heroHold > 0.78` 自动收尾溶解 + `stepDist > 0.52` 瞬移防穿屏重置 |
| [fpsEngine.ts](file:///e:/kong/kairos-fps/src/game/fpsEngine.ts) | `L8471-L9015` `triggerMeleeAttack` | 镜头甩滚/俯仰/FOV 弹簧冲量、3D 世界空间 `tracers` 斩线、弹反（4.2m 65° + `55ms` 顿帧 + 冲击帧 + `'叮!'`）、命中火花/冲击环、背刺/处决/爆头分档微顿帧（`18/22/28/32ms`）、`emitComicSfx('嚓!', '#FF4D6D')`、16ms 击杀冲击帧 `triggerImpactFrame` |
| [overlay2d.ts](file:///e:/kong/kairos-fps/src/game/overlay2d.ts) | `L360-L370`, `L516-L520`, `L1249-L1315` | 2D 同帧屏幕漫画斩弧 `slashArcFlash`（当前仅 RIFT 剑刃风暴大招触发）、弹反金闪、3D 投影漫画拟声字（思源黑体 `900` + 墨边 + 准星避让） |

### 2.4 维度四：程序化 Web Audio 刀皮音效

| 文件 | 精准行号 / 符号 | 当前职责与关键机制 |
| :--- | :--- | :--- |
| [soundSynth.ts](file:///e:/kong/kairos-fps/src/game/soundSynth.ts) | `L1778-L1904` `playKnifeDraw(skin, _variant)` | 6 刀独立切刀音效（均在 `0..0.30s` 内结束），**`_variant` 未接入** |
| [soundSynth.ts](file:///e:/kong/kairos-fps/src/game/soundSynth.ts) | `L1906-L1941` `playKnifeSwing(heavy, _skin, comboStep)` | 轻重挥砍音效（按 `comboStep` 略调音高 `1.0 / 1.12 / 0.86`），**`_skin` 完全未使用** |
| [soundSynth.ts](file:///e:/kong/kairos-fps/src/game/soundSynth.ts) | `L1947-L2064` `playInspect(isKnife, skin, isSidearm, chainCount)` | 6 刀独立检视节奏 + `chainCount` 每次连按升调 `1.15` 半音，但**全部事件在 `0.00..0.45s` 结束** |
| [soundSynth.ts](file:///e:/kong/kairos-fps/src/game/soundSynth.ts) | `L2159-L2220` `playMeleeHit(heavy, isBackstab, isExecute)` | 切肉噪瞬态 + 软饱和低频闷响 + 背刺/处决金属鸣响，**未区分刀皮与元素** |
| [soundSynth.ts](file:///e:/kong/kairos-fps/src/game/soundSynth.ts) | `L3309` `playParryClang` | 匕首弹反清脆金属击鸣 |

### 2.5 展示 UI 与自动化测试护栏

- **UI 锚点**：[FpsHud.tsx](file:///e:/kong/kairos-fps/src/components/FpsHud.tsx)（检视 2 行卡片与底栏武器槽）、[InventoryModal.tsx](file:///e:/kong/kairos-fps/src/components/InventoryModal.tsx)（背包切皮）、[SettingsTabs.tsx](file:///e:/kong/kairos-fps/src/components/SettingsTabs.tsx)（暂停页换皮与按键提示）、[types.ts](file:///e:/kong/kairos-fps/src/game/types.ts)（`KnifeSkinId` / `KnifeSkinMeta` / `ViewModelState`）。
- **核心校验用例**：[headlessVerify.ts](file:///e:/kong/kairos-fps/src/game/headlessVerify.ts) — `#10`（GLSL `smoothstep` 审计）、`#11`（6 刀正体积 > 0.0005）、`#12`（4 号刀槽/背刺/切皮/检视取消）、`#45`（6 刀连按检视与 `3-1` 切枪）、`#46`（手套正体积/16ms 冲击帧/拟声字）、`#48`（6 刀 3 段连击、重击重置、切刀/检视链与旧存档降级）。

---

## 3. 六把现役刀皮完整档案与当前基线诊断

### 3.1 六刀基础档案总览

| ID | 代号 & 中文名 | 稀有度 | 主色 & `glowRgb` | 战斗元素（锁定） | 刀光局部端点 `root -> tip` | 当前切刀 / 主检视动作 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `butterfly` | `KN-01 // BALISONG`<br>秘藏蝶刃 · 蝴蝶刀 | 传奇 | `#FCB100`<br>`[1.0, 0.72, 0.04]` | `kinetic` 物理 | `[0, 0.04, -0.02]` → `[0, 0.955, -0.095]` | 整刀上抛 Z 轴 360° / Z 轴快翻 → Hero Frame |
| `karambit` | `KN-02 // KARAMBIT`<br>极寒弯月 · 爪子刀 | 珍珠 | `#09C5C1`<br>`[0.04, 0.82, 0.85]` | `cryo` 冰霜 | `[0, 0.06, -0.03]` → `[0, 0.455, -0.576]` | 抛转 + X 轴 360° 指环转 / X 轴转 → Hero Frame |
| `katana` | `KN-03 // WAKIZASHI`<br>炽焰肋差 · 热能短刃 | 炽天使 | `#FF4D6D`<br>`[1.0, 0.32, 0.36]` | `incendiary` 热能 | `[0, 0.095, -0.01]` → `[0, 1.155, -0.126]` | 横拔 + 上抛 Z 轴 360° / 缓移横展 → Hero Frame |
| `phase` | `KN-04 // PRISM`<br>秩序棱晶 · 相位秘藏刃 | 史诗 | `#00D2FF`<br>`[0.0, 0.84, 1.0]` | `shock` 电弧 | `[0, 0.24, -0.02]` → `[0, 1.08, -0.032]` | 失重高抛 Y 轴 360° / Y 轴悬浮转 → Hero Frame |
| `kunai` | `KN-05 // KUNAI`<br>幽影苦无 · 霓虹飞刃 | 传奇 | `#C084FC`<br>`[0.75, 0.52, 0.99]` | `corrosive` 腐蚀 | `[0, 0.09, 0]` → `[0, 0.965, 0]` | 高抛 X 轴 360° / X 轴转 → Hero Frame → 尾部抛接 |
| `scythe` | `KN-06 // SCYTHE`<br>猩红月镰 · 秘藏战镰 | 珍珠 | `#FF2A5F`<br>`[1.0, 0.16, 0.37]` | `incendiary` 热能 | `[0, 0.42, -0.10]` → `[0, 0.042, -0.742]` | 轮转上抛 X 轴 360° / X 轴转 → 深斜 Hero Frame |

### 3.2 跨全刀四大系统性盲区（最高 ROI 优先整治清单）

以下是直接核查 V13.1 源码与实机截图暴露的 **4 个共性硬伤**，专职刀皮 AI 应优先据此排期：

1. **【P0 · 听觉】严重音画时间轴脱节 & 签名缺失（`soundSynth.ts`）**
   - **切刀不同步**：6 刀视觉切刀时长为 `0.72–0.74s`，落掌锁止 `catchImpact` 发生在 `p = 0.74`（即 **`t ≈ 0.53s`**），但 `playKnifeDraw` 所有声响在 **`0.14s–0.30s`** 就已播完，导致“先听见锁止脆响、0.35 秒后才看见刀落进手里”。
   - **检视后半程哑音**：主检视长 **`2.05s`**（Hero Frame 闪光高潮在 `0.70s–1.19s`，苦无收尾抛接在 `1.35s–1.93s`），但 `playInspect` 的音符在 `0.00s–0.45s` 全部放完，后 1.5 秒完全无声。
   - **签名参数空转**：`playKnifeDraw(skin, _variant)` 忽略 `_variant`；`playKnifeSwing(heavy, _skin, comboStep)` 彻底忽略 `_skin`（6 刀挥砍声音完全一致）；`playMeleeHit` 未区分刀皮材质与元素。
2. **【P0 · 几何】单刚体静态焊死 & 弯刃 4 段折线断节（`knifeGeometry.ts` + `meshBuilder.ts`）**
   - `butterfly` 没有双柄独立铰链网格（只能整刀刚体旋转，缺少蝴蝶刀灵魂的「双柄开合扇动 + 翻刃咬合」）；`phase` 的悬浮环与晶核无法独立自转或上下呼吸。
   - `karambit` 与 `scythe` 仅用 4 段独立封口的 `addBladeFrustum` 拼接弯刃，且相邻段跨色跳跃（暗钢↔亮银↔冰白），肉眼呈明显多边形折角、锯齿接缝与多余横向折痕线。
3. **【P1 · 动效】握姿 / 连击 / 重击高度同质化 & 现成机制闲置（`fpsWebglRenderer.ts` + `handGeometry.ts`）**
   - 6 刀共用完全相同的静态握姿、3 段轻连击动画与重击动画；切刀全员套用 `tossParabola` 高抛 360°，削弱了每把刀独有的器物灵魂。
   - `fpsEngine.ts` 已生成 `knifeDrawVariant: 0 | 1`，但渲染器从未读取；`handGeometry.ts` 已实现正体积的左手网格 `buildKnifeLeftHandMesh()`，但渲染器从未上传渲染。
4. **【P1 · 刀光】弯刃弦长错位 & 刀光/打击反馈同质化（`shaders.ts` + `fpsWebglRenderer.ts` + `overlay2d.ts`）**
   - `KNIFE_BLADE_ENDPOINTS` 用单一直线段 `[root -> tip]` 采样刀光，对 `karambit` / `scythe` 等大弯弧刀型会横切凹月内侧导致刃口与刀光错位。
   - `SMEAR_FRAG` 尾端 `1.0 - step(0.84, vUv.y)` 为平直一刀切，且 6 刀共用同一条带结构（仅换色），缺乏漫画破风尖尾与按刀皮分化的视觉个性；普通近战重击/背刺/处决也缺少按刀皮分化的 2D 斩痕与拟声字。

### 3.3 逐刀实机诊断与高 ROI 精修方向

| 刀皮 | 当前实机表现与实测短板（对照源码 + 截图） | 高 ROI 四维精修处方 |
| :--- | :--- | :--- |
| **`butterfly`<br>秘藏蝶刃** | **短板**：双柄焊死成厚柱体、缺开合张角；刀刃偏厚像直刃战术匕首；切刀竟整刀上抛而非翻柄开刃；`playKnifeDraw` 仅 3 声清脆点击且早于视觉落掌。 | **造型**：拆分为「刀刃 + 安全柄 + 咬柄」3 个 `GpuMesh`（枢轴置于双销轴 `[0, -0.018, ±0.048]`），收窄刃厚强化轻灵 Bowie 折线与镂空槽。<br>**动效**：切刀 A 为经典双柄扇开反扣（Zen Rollover），切刀 B 为快速单指甩开；连按检视加入无限循环扇柄炫技。<br>**刀光/音效**：轻巧窄金带 + 毫秒级对齐每次柄击限位销的清脆 `clack-clack-LOCK` 双柄打击乐。 |
| **`karambit`<br>极寒弯月** | **短板**：4 段弯刃折角生硬且 4 段底色来回跳变像 4 块积木拼贴；待机握姿为普通正握而非反握低垂；刀光带沿 `root->tip` 直线横切弯月内侧；切刀高抛丢掉了“食指套尾环贴手快转”的招牌感。 | **造型**：在 `MeshBuilder` 新增连续共享环放样 `addLoftedBlade`（8–10 段光滑弯月弧），主刃统一为冷暗钛钢渐变，仅凹刃内锋与细霜脉保留极寒青发光。<br>**动效**：改为标志性反握低斜持刃；切刀以尾环中心 `[0, -0.45, 0.022]` 为动态枢轴做贴指疾速 360°/540° 旋转（A 顺转 / B 逆转接反手），连击改为贴身疾速勾割。<br>**刀光/音效**：刀光按凸背/凹锋弧中点校准；高速冷风哨音 + 尾环贴指停转清脆冰晶锁音。 |
| **`katana`<br>炽焰肋差** | **短板**：3 段直折刀身缺优雅反曲（Sori）；刀背 5 颗红方块排口像积木凸点；切刀先拔刀再“扔天上转一圈”破坏居合宗师感；检视中刀身大面积亮灰与暗红交界生硬。 | **造型**：8 段优雅弯弧放样 + 菱形横截面细脊线（Shinogi）；将 5 个方形凸块改为嵌入式斜切散热槽与精细镂空八角护手（Tsuba），刃缘做窄热能波纹带（Hamon）。<br>**动效**：引入左手 `buildKnifeLeftHandMesh()` 模拟虚鞘扶按——切刀 A 为疾速居合水平拔刀震刃（零上抛！），切刀 B 为反手振血归位；连击为斜袈裟斩 → 逆袈裟 → 突刺收势。<br>**刀光/音效**：宽阔炽红-熔金双阶弧光；切刀配长钢出鞘高频擦鸣（`shing~`）+ 震刃余韵，精准对齐拔出峰值。 |
| **`phase`<br>秩序棱晶** | **短板**：刀尖八面体（`y=1.06`）突兀像粘了颗方块糖；双刃几乎通体 `emissive=1.0`（纯青+纯紫），过度发光压掉了陶瓷白骨架的高级感；悬浮环与棱晶焊死不动。 | **造型**：拆分为「秩序陶瓷柄 + 独立自转共振环 + 悬浮呼吸棱晶刃」；去掉刀尖突兀八面体改锐利长晶尖；压低刃芯金属/陶瓷自发光，将高饱和发光收敛至 ≤18% 能量缝隙。<br>**动效**：待机状态下悬浮环持续反向慢速自转 + 晶刃微幅失重呼吸（`sin(t)`）；切刀改为柄身展开激活、磁吸拼合棱晶（变体 B 空中 360° 悬浮聚能）；检视支持左手掌心托浮悬停。<br>**刀光/音效**：带高频闪烁/锐利菱形尾口的青紫刀光；磁悬浮低频嗡鸣 + 晶振和弦精确落点于聚能锁合帧。 |
| **`kunai`<br>幽影苦无** | **短板**：宽菱形刃肩（`rzFront1=0.168`）大面积平白，侧面看偏胖笨重像铲子；中心发光方块过于直白；连击缺少忍者轻兵器的高速连刺节奏。 | **造型**：收窄并拉长菱形比例（锋利瘦长飞刃剪影），刃面加入居中凹槽/镂空环孔与斜切紫光能量导轨；优化尾环与手柄过渡锥度，增强缠带立体层次。<br>**动效**：轻巧低阻倾斜握姿；切刀 A 为尾环食指高速双甩定格（枢轴偏移至尾环 `[0,-0.50,0]`），切刀 B 为抛起反手接柄；3 段轻连击改为极速左右斜挑 + 正手疾刺。<br>**刀光/音效**：细锐高速暗紫-亮粉破风尾迹；清脆连环破空哨声精确对齐每圈旋转，尾音利落截断。 |
| **`scythe`<br>猩红月镰** | **短板**：4 段弯月镰刃折角极明显且每段换一个底色（黑→深灰→浅灰→亮银），像 4 块拼接板；刀背 3 个红块突兀；整体柄略短而镰头重，待机和重击缺少“重型收割镰”的势能顿挫。 | **造型**：用 `addLoftedBlade` 构建 9–10 段一气呵成的深弯血月镰刃（统一暗曜钢渐变，只在内弧刃口与镰首核心做猩红发光）；将刀背红块改为贴合外弧的流线骨脊镶条。<br>**动效**：稳重侧斜握姿；切刀改用低重心半周大弧横摆立镰（变体 B 加入双手接柄停顿），告别违和的“单手高抛细棍”；连击强化宽幅勾割 + 重击蓄力下劈回勾。<br>**刀光/音效**：宽大厚重血红重墨弧带（按镰刃实际外弧采样）；厚重金属低频共鸣 + 深沉破风撕裂声，落点卡准立镰停顿瞬间。 |

---

## 4. 四大核心维度的专业优化法则 & 量化评分标准

### 4.1 维度一：3D 程序化造型与配色质感法则

1. **60 / 30 / 10 材质色层铁律（对抗塑料感与光污染）**：
   - **60% 主体暗基调**（曜石黑/炭钢灰/冷钛/秩序陶瓷白），负责锚定沉稳体积与承接 3 阶 Cel 明暗与 `-45°` 墨排线；
   - **30% 次级结构对比**（拉丝银倒角脊线、缠带、护手、铆钉、轴套），负责在 Hero Frame 亮面打出阶跃金属高光（`pow(N·H, 32) > 0.42`）；
   - **≤ 15%–18% 高饱和自发光（`emissive > 0.5`）**：严格限定在**锋口细线、核心晶石、凹槽导能缝**。切忌把整块大刀面设为 `emissive = 1.0`（会跳过 Cel 明暗、高光、排线与内折线，直接退化成平涂霓虹色块）。
2. **连续放样替代分段积木**：
   - 直刃允许使用多段渐缩棱体 + 独立倒角脊条；**所有弯刃（爪子刀/肋差/月镰）必须使用共享截面环的连续放样网格（`addLoftedBlade`）**，沿贝塞尔/样条曲线采样 8–10 段，保证外轮廓弧线顺滑且不产生多余横向内折墨线。
   - 合理设置 `mb.build({ creaseMinDot })`：硬朗机械刀皮（蝴蝶/相位）保持 `0.78–0.82` 突出锐利折角；弧面/缠带较多的刀皮（爪子/月镰/手套）可降至 `0.55–0.65` 滤除杂乱细碎线。
3. **双主题（Mocha 暗色 & Light 漫画纸白）双向验收**：
   - `CEL_FRAG` 已为 `uViewmodel = 1` 提供 `0.62` 暗部保底与 `0.22` 顶光带，并屏蔽了场景雾与场景调色；但过暗纯黑手柄在暗图可能糊成一团、过亮纯白刃面在浅色主题下可能与亮白地砖融为一体——必须靠**宽黑墨边 + 明暗分界明显的金属中灰**同时兼容双主题。

### 4.2 维度二：切刀 / 检视 / 连击动效与手套联动法则

1. **多部件骨骼化（零 GC 分层矩阵）**：
   - 复杂机构刀皮（如 `butterfly` 双柄、`phase` 悬浮环与晶核）拆分为独立 `GpuMesh`，在 `FpsWebGLRenderer` 预分配固定局部矩阵（如 `mKnifePartA` / `mKnifePartB` / `mKnifePivot`），通过 `mat4MultiplyInto` 复用零 GC 组合父子变换；切记全部子网格均须通过 `computeSignedVolume > 0` 并在 `destroy()` 释放。
2. **枢轴（Pivot）物理真实性**：
   - 爪子刀与苦无的指环旋转必须围绕**尾环中心**（`karambit: [0, -0.45, 0.022]`，`kunai: [0, -0.50, 0]`）做 `T(pivot) · R(spin) · T(-pivot)` 补偿，禁止绕手柄原点 `[0,0,0]` 原地打转（会像风车穿穿掌心）。
3. **全帧率丝滑与防频闪**：
   - 全部动效采用基于进度 `p ∈ [0, 1]` 的解析曲线或 `4ms` 子步进弹簧（绝不依赖帧数计数）。
   - **高速自转限速**：60Hz 下单帧转角宜控制在 `<= 18°–22°/帧`（即 `1` 整周 `2π` 用时 `>= 0.28s–0.35s`），配合 `easeInOutRange` 慢进慢出，杜绝 60Hz 频闪跳帧。
   - **边界零跳变（C1/C2 连续）**：任何切刀/连击/检视公式在 `p = 0` 和 `p = 1` 时必须平滑归零至该刀皮的专属待机握姿（或精确完成 `2πk` 整周）。
4. **双变体切刀 + 差异化连击 + 双手协同**：
   - 必须消费 `vm.knifeDrawVariant (0 | 1)`，为每把刀提供 **A（标准利落）/ B（小概率或交替炫技）** 两套切刀体验。
   - 3 段轻连击（`0 → 1 → 2`）与重击须按刀型分化发力轨迹（蓄力 Anticipation `15%–22%` → 极速挥斩 Active `20%–28%` → 惯性回弹 Follow-Through `50%–65%`）。
   - 充分利用已有的 `buildKnifeRightHandMesh('closed' | 'open')` 与 `buildKnifeLeftHandMesh()`：右手腕继续剥离整周自转防止前臂穿模；肋差拔鞘、月镰双手蓄力、相位刃左手托浮、蝴蝶/苦无换手抛接可按需接入左手。
5. **Hero Frame 黄金构图规范**：
   - 主检视（`chainTier === 0`）须在 `p ∈ [0.34, 0.58]` 保留 `~300ms` 呼吸停顿，刃面宽侧朝向镜头展示最高细节；重心落视口 `(0.56..0.60, 0.48..0.54)`、四边留白 `>= 16%`、且全局强制 `tz <= -0.34` 防止近平面穿帮。

### 4.3 维度三：刀光带与打击视觉反馈法则

1. **弯刃与多点刀光校准**：
   - 保留 `SMEAR_MAX_SAMPLES = 14` 零 GC 环形缓冲架构与单次 `TRIANGLE_STRIP` 绘制（严禁增加额外 FBO）。
   - 对大弯弧刀皮（`karambit` / `scythe`），将 `KNIFE_BLADE_ENDPOINTS` 的 `root` 与 `tip` 调整至真实外刃弧关键脊点（或引入中点偏置），保证刀光带外缘紧贴锋口扫过，不斜穿空心内弯。
2. **漫画刀光带个性与尾形升级（`SMEAR_FRAG`）**：
   - 通过新增少量 uniform（如 `uSmearStyle` / `uCoreSplit` / `uInkEdge` / `uTime`），在单 Pass 片元内实现：
     - **破风尖尾/斜切尾**（替代当前 `1.0 - step(0.84, vUv.y)` 僵硬平切，例如 `vUv.y + (1.0 - vUv.x) * 0.28` 形成漫画弧尖收尾）；
     - **6 刀差异化宽度与内芯比**（苦无细锐高白芯、月镰宽厚重墨边缘、相位刃带轻微几何条纹扫频、肋差带炽热白金核心）。
   - 严格保持 `uIntensity` 在 Hero Frame 悬停与低速时迅速溶解收零，不遮挡检视刀身。
3. **多模态打击反馈闭环**：
   - 轻击/重击/背刺/处决/弹反形成清晰阶梯：
     - **微顿帧**：普通击杀 `18ms` → 爆头/重背刺 `22–28ms` → 处决/重杀 `32ms` → 弹反 `55ms`；
     - **击杀冲击帧**：严格 `<= 16ms` 真实时间纸白黑剪影闪烁（且始终服从防光敏关闭设置）；
     - **漫画拟声字与 2D 斩痕**：保留高频限流（`>= 0.14s`、同屏最多 2 个），可按重击/背刺/处决与刀皮元素色微调 `emitComicSfx` 配色与字样（如物理/斩击 `'嚓!'`、冰霜 `'咔!'`、电弧 `'滋!'`、弹反 `'叮!'`）。

### 4.4 维度四：程序化 Web Audio 刀皮音效法则

1. **音画时间轴强对齐（第一优先级！）**：
   - 切刀音效总编排必须锚定 `getKnifeDrawDuration(skin)`（当前 `0.72–0.74s`）：
     - `t = 0.00–0.06s`：起手摩擦/拔出/弹扣瞬态；
     - `t = 0.12–0.46s`：空中旋转破风/翻柄连响/晶振蓄能；
     - **`t ≈ 0.52–0.56s`（对应视觉 `p = 0.74` 落掌 `catchImpact`）**：决定性的金属锁止/握柄落掌重音 + 高频泛音收尾！
   - 检视音效必须锚定 `inspectDuration`（主检视 `2.05s` / 连按 `1.85s`）：
     - 前段起手音（`0.00–0.65s`）→ **Hero Frame 定格高光余韵/锋鸣（`0.70–1.18s`）** → 收尾回握/抛接落掌音（`1.35–1.95s`），彻底消灭后 1.5 秒静音空白。
2. **三层无刺耳拟音合成配方**：
   - **瞬态层（1–25ms）**：高通/带通滤波噪声突发（`Q = 2.5–5.5`）模拟金属碰撞与指尖拨动；
   - **材质谐振层（40–280ms）**：2–3 个非整数倍泛音正弦/三角波（如 `1.0× / 1.54× / 2.38×` 模拟钢鸣与晶体，严禁裸 `square`）；
   - **体感重量层（50–220ms）**：经 `createSoftClipper` 软饱和的低中频三角波扫频（轻刀如蝴蝶/苦无点到即止，重刀如月镰/重击给足 `120–240Hz` 份量）。
3. **全链路签名覆盖**：
   - `playKnifeDraw(skin, variant)`：A/B 变体音效对应 A/B 切刀动作节奏；
   - `playKnifeSwing(heavy, skin, comboStep)`：6 刀独立挥砍风声与刃鸣签名，且 `comboStep = 0 / 1 / 2` 体现轻-反-终结的音高与力度递进；
   - `playMeleeHit(heavy, isBackstab, isExecute, skin?)`：在保留核心切肉+闷响辨识度前提下，叠加 20%–30% 刀皮元素尾音（冰裂/热嘶/电弧噼啪/腐液蚀响/钢鸣）。

### 4.5 五维量化评分标准（总分 10 分）

| 评审维度 | 权重 | 6 分（及格线） | 8 分（精品线） | 9+ 分（3A 招牌级） |
| :--- | :---: | :--- | :--- | :--- |
| **1. 3D 造型与剪影** | 25% | 可分辨刀型，无穿模与破面 | 剪影凌厉、弯刃顺滑、局部倒角与比例协调 | 具备标志性可动机构（如双柄/悬浮环）且 360° 无死角耐看 |
| **2. 色彩与美漫质感** | 20% | 配色不脏，主次分明 | 严格 60/30/10，墨线干净，双主题均高对比 | 光影阶跃、高光芯片与细线发光形成强烈漫画插画张力 |
| **3. 动效手感与手套** | 25% | 动作流畅无跳帧，无穿手 | 6 刀各有专属握姿/双变体切刀/连击，Hero Frame 构图克制 | 枢轴物理真实、单双手协同自然、连按炫技令人上头停不下来 |
| **4. 刀光与打击反馈** | 15% | 刀光顺滑不穿屏，命中反馈明确 | 弯刃刀光贴合、破风尾形凌厉、顿帧/冲击帧节拍精准 | 6 刀刀光个性鲜明，轻/重/背刺/弹反形成爽感阶梯闭环 |
| **5. 音效与音画同步** | 15% | 无爆音刺耳，基本材质可辨 | 切刀/检视毫秒级对齐视觉落掌与高光，6 刀挥砍各有签名 | 盲听 1 秒即能听出是哪把刀、第几段连击、何种切刀变体 |

---

## 5. 实机截图参考库与版本差异声明

> [!WARNING]
> **给评审 AI 的关键版本提醒（防止误判）**：  
> 下方归档的 7 张刀皮实机截图均摄于 **V12.1**（`docs/screenshots/review_v121/`，1280×720 原生 `ultra`）。  
> 而在当前 **V12.3 (`7db32e7`) → V13.1** 源码中，以下 2 项**已在代码中完成升级，尚未补拍新图**：
> 1. **第一人称手套**：已从 V12.1 图中的深灰方盒机械手，重制为 [handGeometry.ts](file:///e:/kong/kairos-fps/src/engine/handGeometry.ts) 的 `addTaperedLimb` 暖棕战术皮手套（`#705A4A` / `#8A715E`）+ 细腰护腕 + 3 指节锥形手指；
> 2. **刀光带外墨线**：已从 V12.1 图中的 `GL_LINE_STRIP` 1px 细线，升级为 [shaders.ts](file:///e:/kong/kairos-fps/src/engine/shaders.ts#L678-L699) 片元内嵌 `step(0.942, vUv.x)` 的 `3–4px` 粗硬墨边。  
> **建议动作**：每一轮大改前先在本地 `npm run dev`（`http://127.0.0.1:5176/`）复拍 6 刀待机 + Hero Frame + 挥砍最新截图，归档至 `docs/screenshots/review_knife_vXX/`，再做同机位改前/改后对比！

### 5.1 全 6 刀 Hero Frame 与刀光带基准图（V12.1 归档）

1. **秘藏蝶刃 · 蝴蝶刀（`butterfly`）** — [v121-hero-butterfly.png](file:///e:/kong/kairos-fps/docs/screenshots/review_v121/v121-hero-butterfly.png)  
   ![蝴蝶刀 Hero Frame](./docs/screenshots/review_v121/v121-hero-butterfly.png)

2. **极寒弯月 · 爪子刀（`karambit`）** — [v121-hero-karambit.png](file:///e:/kong/kairos-fps/docs/screenshots/review_v121/v121-hero-karambit.png)  
   ![爪子刀 Hero Frame](./docs/screenshots/review_v121/v121-hero-karambit.png)

3. **炽焰肋差 · 热能短刃（`katana`）** — [v121-hero-katana.png](file:///e:/kong/kairos-fps/docs/screenshots/review_v121/v121-hero-katana.png)  
   ![热能短刃 Hero Frame](./docs/screenshots/review_v121/v121-hero-katana.png)

4. **秩序棱晶 · 相位秘藏刃（`phase`）** — [v121-hero-phase.png](file:///e:/kong/kairos-fps/docs/screenshots/review_v121/v121-hero-phase.png)  
   ![相位秘藏刃 Hero Frame](./docs/screenshots/review_v121/v121-hero-phase.png)

5. **幽影苦无 · 霓虹飞刃（`kunai`）** — [v121-hero-kunai.png](file:///e:/kong/kairos-fps/docs/screenshots/review_v121/v121-hero-kunai.png)  
   ![幽影苦无 Hero Frame](./docs/screenshots/review_v121/v121-hero-kunai.png)

6. **猩红月镰 · 秘藏战镰（`scythe`）** — [v121-hero-scythe.png](file:///e:/kong/kairos-fps/docs/screenshots/review_v121/v121-hero-scythe.png)  
   ![猩红月镰 Hero Frame](./docs/screenshots/review_v121/v121-hero-scythe.png)

7. **近战挥砍刀光带基准（`butterfly` 挥斩）** — [v121-knife-slash-smear.png](file:///e:/kong/kairos-fps/docs/screenshots/review_v121/v121-knife-slash-smear.png)  
   ![近战挥砍刀光带](./docs/screenshots/review_v121/v121-knife-slash-smear.png)

### 5.2 早期抛转轨迹参考图（仅作动作路径参考）

- 蝴蝶刀空中抛转轨迹：[v1154-butterfly-toss-trail.png](file:///e:/kong/kairos-fps/docs/screenshots/review/v1154-butterfly-toss-trail.png)
- 苦无旋转抛转轨迹：[v1154-kunai-spin-trail.png](file:///e:/kong/kairos-fps/docs/screenshots/review/v1154-kunai-spin-trail.png)
- 浅色漫画纸主题背景参考：[v121-light-theme-plaza.png](file:///e:/kong/kairos-fps/docs/screenshots/review_v121/v121-light-theme-plaza.png)

---

## 6. 项目内工程落地 SOP 与自动化门禁

### 6.1 推荐四波次迭代顺序（避免一次性大改失控）

| 波次 | 聚焦主题 | 主要涉及文件 | 预期投入产出比 |
| :--- | :--- | :--- | :---: |
| **Wave 1** | **音画时间轴强对齐 + 6 刀挥砍/命中/双变体签名音效** | `soundSynth.ts`、`fpsEngine.ts` | ★★★★★（改面最小、爽感暴涨） |
| **Wave 2** | **连续弯刃放样 `addLoftedBlade` + 6 刀造型精修 + 多部件可动骨骼（蝴蝶双柄 / 相位悬浮环）** | `meshBuilder.ts`、`knifeGeometry.ts`、`fpsWebglRenderer.ts`、`headlessVerify.ts` | ★★★★★（彻底去积木感、立住 3A 颜值） |
| **Wave 3** | **6 刀专属握姿 + `knifeDrawVariant` 双变体切刀 + 差异化 3 段连击/重击 + 尾环枢轴 + 左手协同** | `fpsWebglRenderer.ts`、`handGeometry.ts`、`fpsEngine.ts` | ★★★★☆（切刀/检视上瘾度跃升） |
| **Wave 4** | **弯刃刀光校准 + `SMEAR_FRAG` 破风尾形与 6 刀质感分化 + 元素拟声字/2D 斩弧精修** | `shaders.ts`、`fpsWebglRenderer.ts`、`fpsEngine.ts`、`overlay2d.ts` | ★★★★☆（战斗斩击收官质感） |

### 6.2 每轮改动必过验收门禁（Windows PowerShell 5.1）

```powershell
# 1. 子工程全套自动化门禁（typecheck + vite build + 思源黑体 0 违规 + 57/57 无头回归）
Set-Location e:\kong\kairos-fps
npm run verify

# 2. 若改动了 soundSynth.ts，必跑 Web Audio 参数安全校验
node scripts/verify-audio.mjs

# 3. 根仓库零回归类型校验（根 tsconfig 会扫描子目录）
Set-Location e:\kong
npm run typecheck

# 4. 全部波次收官需要同步离线单文件时执行
Set-Location e:\kong\kairos-fps
npm run build:singlefile
```

### 6.3 改动后实机目视自检清单（6 项必查）

1. **暗色（Mocha）+ 浅色（Light）双主题**下，6 把刀静态握姿与 Hero Frame 均清晰可读，无过曝发光糊成一片；
2. 连续切刀 6 次，确认 `variant 0` 与 `variant 1` 正常交替、无第一帧/最后一帧跳变、落掌声音与手部收握严丝合缝；
3. 连续轻砍 3 段（`0 → 1 → 2`）+ 右键重击 + `3-1-3-1` 鬼畜切枪切刀，确认零穿模、零跨屏拉丝刀光、零报错；
4. 连续按 `F` 触发 3 阶检视（`chain 0 / 1 / 2`），确认 Hero Frame 留白 `>= 16%`、无顶部/侧边裁切、后半程音效不哑音；
5. 开启/关闭暂停页「击杀冲击帧（防光敏可关）」，确认近战背刺/处决/弹反触发正常且关闭后严格 0 闪烁；
6. 若新增了多部件刀皮子网格或左手网格，须在 [headlessVerify.ts](file:///e:/kong/kairos-fps/src/game/headlessVerify.ts) 补齐 `computeSignedVolume > 0` 断言，并核对 [fpsWebglRenderer.ts](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts#L6670-L6757) `destroy()` 已全部释放。

---

## 7. 专属 AI 强制输出格式模板

每次调用本刀皮优化 AI 进行**评审**或**出改造方案**时，必须按以下结构输出，便于直接对照实施与归档：

### 7.1 评审模式输出格式

```markdown
## 一、现役 6 刀五维打分总表（10 分制）
| 刀皮 | 造型剪影(25%) | 色彩质感(20%) | 动效手套(25%) | 刀光打击(15%) | 音效同步(15%) | 加权总分 | 一句话毒舌诊断 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |

## 二、跨全刀共性 P0 / P1 问题（每条附源码锚点与量化指标）
- **[P0-1] ...**（影响范围 / 根因 / 量化目标）

## 三、单刀精修清单（按 ROI 从高到低，每刀最多列 3 条最值钱改动）
### KN-0X · 刀名
1. **[造型/动效/刀光/音效]** 现状痛点 → 精确改法（含色值/段数/枢轴/时间点 ms/频率 Hz）

## 四、停手线判断（哪些细节已进入边际收益递减区、建议直接不改）
```

### 7.2 落码实施模式输出格式

```markdown
## 一、本轮改动范围与目标（绑定波次 / 刀皮 ID）
- 涉及文件清单（严格控制最小改面）：...
- 零回归/零 GC/正体积/smoothstep 守卫说明：...

## 二、四维详细设计表（几何段数与色板 / 动效相位与枢轴 / 刀光参数 / 音效毫秒级时间轴）
...

## 三、实施后门禁验证结果
- `npm run verify`（57/57 PASS + 字体 0 违规）
- `node scripts/verify-audio.mjs`（如改音效）
- 根仓库 `npm run typecheck`
- 实机复核要点 / 需补拍截图清单
```
