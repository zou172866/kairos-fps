# KAIROS FPS · 高速转刀清晰度专项优化技术规范 v2.1（审查修订版 · 已定稿）

> **目标读者**：负责 WebGL2 渲染管线、GLSL 着色器、ViewModel 视觉清晰度的专项 AI 工程师。
> **核心任务**：在**不放慢切刀动画、不减圈（4 整圈）**的前提下，提升 60/144/240/300Hz 下 6 把近战刀旋转时的**完整入画、边缘稳定、明暗不闪、帧节奏均匀**。
> **v2 说明**：v1 的锚点、数据与方案已逐条对照源码，并用真实网格做了数值复核（脚本见 §7）。v1 中经实测证伪或收益不成立的条目已删除或降级，修订摘要见 §0。
> **v2.1 说明（2026-12-09 产品已确认，可开工）**：§6 三项已决策——Q1 允许近匀速曲线、Q2 选 (a)、Q3 只提示不吸附；并补两处实现细节（闭手 snap 按握柄半径构图、`frameDt` 首帧/暂停哨兵）。实施顺序 **P0-2 → P0-1 → P0-3 → P1**，完成后按 §5 全绿验收并重打单文件。

---

## 0. 审查修订摘要（v1 → v2）

| # | v1 结论 | 源码/实测事实 | v2 处理 |
| :- | :- | :- | :- |
| 1 | 偏心旋转使 `r_max` 偏大 30%~45%，换质心后下降 25%~38% | 按真实顶点求 YZ 最小外接圆（MEC），降幅只有 **11.2%~19.9%**（§2.2） | 收益数字改为实测值 |
| 2 | `KNIFE_COM_OFFSET` 6 组常量 | `scythe` 给的 `[0,-0.04,-0.26]` 是包围盒中心，半径反而从 0.782 **增到 0.802**；`kunai` 偏 0.067 | 改用 MEC 圆心表（§2.2） |
| 3 | 换支点后 `tz` 可拉近 +0.05~+0.09，刀体再放大 25%~40% | **基线 6 把刀旋转期已全部出画**（NDC‑y 下沿 −1.12~−1.22）。换 MEC 后 16:9 安全拉近只有 0.035~0.05，4:3 为 0；`karambit`/`scythe` 换 MEC 后仍出画 | 目标从“放大”改为“完整入画 + 降线速度”，由构图求解约束定尺寸（§4 P0-1） |
| 4 | 绕质心旋转对 6 把刀通用 | `karambit`(snap) / `scythe`(snap) 全程**闭手**握刀自转，手直接跟随 `curPose.tx/ty/tz`（[fpsWebglRenderer.ts:5723-5730](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts#L5723-L5730)）；张手分支也 `lerp(curPose.tx, …, 0.62)`。支点外移会让刀脱手、手跟着画圈 | 支点权重乘“离手系数”，并为手单独导出未补偿锚点（§4 P0-1） |
| 5 | 整片刀面随旋转在阈值间跳闪 | 自转轴 = 本地 X = 宽刀面法线，宽面法线在自转中**不变**（`T·Ry·Rx·Rz·S`，[math3d.ts](file:///e:/kong/kairos-fps/src/engine/math3d.ts)）。只有斜刃、护手、柄等非 ±X 小面会闪 | 根因收窄到这些小面 |
| 6 | 用 `fwidth(ndl)` 做导数抗锯齿 | 网格是**逐面平直法线**（[meshBuilder.ts:86-107](file:///e:/kong/kairos-fps/src/engine/meshBuilder.ts#L86-L107)），小面内部 `fwidth(ndl)≈0`，结果恒取下限 0.035。60Hz 下每帧法线最多转约 0.33 rad，0.035 起不到平滑作用 | 改为 CPU 按每帧角步长下发 `uVmSpin.y` |
| 7 | 新色带 `0.66/0.88/1.12` | 现有 VM 色带实际是 `0.62/0.82/1.08`（`max(celBand, 0.62)`） | 保持原值，只把硬阶跃改成可控软边，避免擅自改美术 |
| 8 | 补“随相机固定的正向补光” | VM 以 `cameraPos=0`、视空间渲染，`uLightDir` 本来就是常量（[fpsWebglRenderer.ts:1292](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts#L1292)），主光已经跟相机绑定 | 删除 |
| 9 | ViewModel 2× 超采样 + 8× MSAA 离屏 FBO | ① 显存：1080p 时 3840×2160×8 采样×8 B ≈ **531 MB**，1440p ≈ **944 MB**；② `resolutionScale<1` 时 canvas **背缓冲本身就被降采样**（[fpsWebglRenderer.ts:1068-1073](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts#L1068-L1073)），由合成器拉伸上屏，VM 再清晰也超不过 canvas 分辨率；③ 峰值转速下刀尖每帧位移 30~170 px，此时清晰度上限由显示保持模糊决定，与空间 AA 无关 | 改为“世界低分辨率 FBO + 原生分辨率 canvas”，只在 `resolutionScale<1` 时启用；删除 SSAA |
| 10 | CAS 锐化合成 | 没有 TAA 软化，MSAA 结果本身不糊；对透明背景做锐化会在轮廓处产生暗边，还会放大旋转时的边缘闪烁 | 删除，最多作为默认关闭的实验开关 |
| 11 | 屏空间描边 1.25~1.75 px | 当前 VM 描边 = `0.0044 × clamp(w,0.72,1.2)`，VM 深度下恒为 0.72 档，约 **6.7 px@1080p / 9 px@1440p**。改成 1.5 px 会彻底改变漫画画风 | 降为 P2，必须先对齐现有像素宽度 |
| 12 | rAF 抖动需要对 `dt` 滤波 | 已使用 rAF 时间戳（Chromium 中对齐 vsync，[App.tsx:462](file:///e:/kong/kairos-fps/src/App.tsx#L462)）。真正的卡顿源是**非整除帧率上限**：选项 `[300,240,180,144,120,60]` 在 144/165/240/360Hz 屏上会产生 1:2 帧间隔交替；`--uncapped` 会关 vsync 并导致撕裂 | 删除 `dt` 滤波，改为修正帧率上限节奏（§4 P0-3） |
| 13 | `desynchronized: true` | 会引入撕裂线，撕裂线穿过高速旋转的刀刃对清晰度伤害最大 | 删除 |
| 14 | 车轮效应（根因 6 / Track P2） | 实测峰值角速度 18.3~20.9 rad/s，即 **17~20°/帧@60Hz**。刀体非对称，至少要接近 180°/帧才会出现倒转错觉 | 删除 |
| 15 | 300 FPS 预算写成 “CPU + GPU ≤ 3.33 ms” | CPU 与 GPU 并行执行，指标应为 `max(CPU提交, GPU帧) ≤ 3.33 ms`；v1 也没有给出测量方法 | 修正指标并补测量方法（§5） |
| 16 | 验收要求“不裁边、不挡准星” | 基线本身已出画，且旋转中有 2.5%~15.8% 的角度遮挡准星。4:3 下若要求零遮挡，刀盘半径最大只能约 0.62 NDC‑y | 改为可计算的 headless 约束；阈值按 §6 Q2 = (a) 定稿（16:9 零遮挡，4:3 ≤ 基线） |

---

## 1. 硬约束（Hard Invariants）

1. **转速不降**：[knifeGeometry.ts:110-119](file:///e:/kong/kairos-fps/src/engine/knifeGeometry.ts#L110-L119) `KNIFE_SNAP_DRAW` 的 `duration/lockSec` 不得变大，`spins` 保持整数 `≥ 4`。`spinCurve` **按 §6 Q1 决策替换为近匀速曲线** `f(t) = (13/12)(t − t¹³/13)`，必须满足 `f(0)=0`、`f(1)=1`（整圈数与平均转速不变）、`f'(1)=0`，除此之外不得再改。`p = 1` 时所有位移/旋转/补偿平移 C1 连续精确归零。
2. **不糊刀**：切刀自转期（`drawP > 0 && meleeP <= 0`）不开启 `smearProg`、整帧运动模糊、残影或大面积刀光。
3. **手刀耦合**（v2 新增）：闭手阶段，手的锚点到刀柄原点的屏幕距离必须保持在基线水平（±1 px@1080p）。
4. **美术不变量**（v2 新增）：VM 色带电平 `0.62/0.82/1.08`、描边像素宽度（≈6.7 px@1080p）、刃缘发光色保持不变。任何“提亮/变细”都属于美术决策，不在本专项范围内。
5. **300 FPS 预算**：`esports`/`balanced` 档 `max(CPU提交耗时, GPU帧耗时) ≤ 3.33 ms`，专项新增量 CPU `< 0.1 ms`、GPU `< 0.3 ms`（测量方法见 §5.B）。
6. **工程红线**：0 ms 近战打断、`3-1` 切枪手感、`npm run build:singlefile` 单文件零外部依赖；字体仅用 `Source Han Sans CN`；GLSL `smoothstep(lo, hi, x)` 严格满足 `lo < hi`（**表达式参数也必须满足**，见 §4 P0-2）；转刀期间不恢复循环风声。

---

## 2. 基线（已对照源码）

### 2.1 代码锚点

| 模块 | 位置 | 事实 |
| :- | :- | :- |
| 时序配置 | [knifeGeometry.ts:110-119](file:///e:/kong/kairos-fps/src/engine/knifeGeometry.ts#L110-L119) | `duration 1.72~1.96 s`、`lockSec 1.50~1.72 s`、`spins 4` |
| 旋转曲线 | [fpsWebglRenderer.ts:370-374](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts#L370-L374) | `spinCurve(t)=1.25(t − t⁵/5)`，`spinCurve'(t)=1.25(1−t⁴)`，**峰值在 t=0（入画瞬间）**（基线；v2.1 按 Q1 替换，见 §6） |
| 姿态求值 | [fpsWebglRenderer.ts:4980-5251](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts#L4980-L5251) | `faceOn = smoothstep(0,0.08,t)·(1−smoothstep(0.84,1,t))`（五次 C2）；`rotY ≈ 0.28+0.99~1.04`；自转写入 `rotX` 并累计到 `spinRotX` |
| 离手状态 | 同上 | snap：`butterfly/katana/phase/kunai` 有 `hop`（张手），**`karambit/scythe` 无 `hop`（全程闭手）**；toss：6 把都有 `tossArc`，其中 `karambit` 只覆盖到 `0.65·pl` |
| 近裁剪保护 | [fpsWebglRenderer.ts:5611](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts#L5611) | `tz = min(tz, −0.34)` |
| 模型矩阵 | [fpsWebglRenderer.ts:5643-5652](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts#L5643-L5652) | `mat4SetTRSUniformInto` = `T·Ry·Rx·Rz·S(0.245)` |
| 刀/手绘制 | [fpsWebglRenderer.ts:5680-5763](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts#L5680-L5763) | `vmOutlineW = comic ? 0.0044 : 0.0022`，`outlineMinClamp 0.72`；手的平移取自 `curPose.tx/ty/tz` |
| 3-Pass | [fpsWebglRenderer.ts:1266-1337](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts#L1266-L1337) | OUTLINE（正面剔除的反向外壳）→ CEL → CREASE（`gl.LINES` + 混合）；VM 的 `uHatchOffset=(0,0)`，即纯屏幕空间排线 |
| 着色器 | [shaders.ts:212-222](file:///e:/kong/kairos-fps/src/engine/shaders.ts#L212-L222)、[shaders.ts:337-390](file:///e:/kong/kairos-fps/src/engine/shaders.ts#L337-L390) | 色带 `if` 硬阶跃（L341-349），高光 `if (spec>0.42)`（L360），排线（L381-384），菲涅尔边缘光（L387-390） |
| 尺寸 | [fpsWebglRenderer.ts:1058-1076](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts#L1058-L1076) | canvas 背缓冲 = `cssW × min(dpr,2) × resolutionScale` |
| 主循环 | [App.tsx:446-491](file:///e:/kong/kairos-fps/src/App.tsx#L446-L491) | rAF 时间戳求 `dt`；帧率上限门控 `frameGateTime += minFrameMs`（L449-460） |
| 帧率选项 | [types.ts](file:///e:/kong/kairos-fps/src/game/types.ts) `FPS_LIMIT_OPTIONS` | `[0, 300, 240, 180, 144, 120, 60]`，默认 `0`（跟随 vsync） |
| 启动器 | [kairos-fps-300hz-standalone.bat:82-92](file:///e:/kong/kairos-fps/kairos-fps-300hz-standalone.bat#L82-L92) | 默认 vsync；`--uncapped` 时加 `--disable-frame-rate-limit --disable-gpu-vsync` |
| smoothstep 审计 | [headlessVerify.ts:396-411](file:///e:/kong/kairos-fps/src/game/headlessVerify.ts#L396-L411) | 正则**只匹配两个数字字面量**，表达式参数会被跳过 |
| MSAA | [App.tsx:67-76](file:///e:/kong/kairos-fps/src/App.tsx#L67-L76) | 默认开启（`antialias: msaaOn`） |

### 2.2 真实网格实测（§7 脚本 `knife_extents.mjs`）

| 刀 | 顶点 | Y 区间 | Z 区间 | 绕握柄 `r` | MEC 圆心 (y, z) | MEC `r` | 降幅 | 峰值 ω (rad/s) | °/帧 @60 / @300 |
| :- | -: | :- | :- | -: | :- | -: | -: | -: | :- |
| butterfly | 1332 | −0.698 ~ 0.956 | −0.148 ~ 0.108 | 0.961 | (0.129, −0.026) | 0.831 | 13.6% | 19.9 | 19.0 / 3.8 |
| karambit | 1836 | −0.605 ~ 0.543 | −0.577 ~ 0.165 | 0.740 | (−0.060, −0.224) | 0.634 | 14.4% | 20.4 | 19.5 / 3.9 |
| katana | 1176 | −0.716 ~ 1.155 | −0.142 ~ 0.142 | 1.163 | (0.219, −0.067) | 0.938 | 19.3% | 18.9 | 18.1 / 3.6 |
| phase | 1980 | −0.668 ~ 1.108 | −0.143 ~ 0.143 | 1.108 | (0.220, −0.016) | 0.888 | 19.9% | 19.4 | 18.5 / 3.7 |
| kunai | 2100 | −0.642 ~ 0.967 | −0.187 ~ 0.168 | 0.967 | (0.163, −0.005) | 0.805 | 16.8% | 20.9 | 20.0 / 4.0 |
| scythe | 1044 | −0.680 ~ 0.638 | −0.750 ~ 0.229 | 0.782 | (0.006, −0.098) | 0.694 | 11.2% | 18.3 | 17.4 / 3.5 |

> 整刀 X 包络为 ±0.057~±0.134（含护手、柄），刃身更薄。峰值 ω = `1.25 · 2π · spins / lockSec`。

### 2.3 旋转期构图实测（§7 脚本 `knife_framing.mjs`，snap、`faceOn=1`、静止站立、未计 hop）

| 16:9 | NDC‑y（握柄支点） | 遮挡准星的角度占比 | NDC‑y（MEC 支点） | 遮挡准星的角度占比 |
| :- | :- | -: | :- | -: |
| butterfly | −1.15 ~ 0.81 | 7.5% | −0.90 ~ 0.82 | 9.2% |
| karambit | −1.15 ~ 0.57 | 3.3% | −1.10 ~ 0.34 | 14.2% |
| katana | −1.19 ~ 0.93 | 2.5% | −0.78 ~ 0.90 | 6.7% |
| phase | −1.22 ~ 0.94 | 4.2% | −0.78 ~ 0.93 | 6.7% |
| kunai | −1.18 ~ 0.84 | 5.0% | −0.84 ~ 0.83 | 6.7% |
| scythe | −1.12 ~ 0.62 | 15.8% | −1.03 ~ 0.51 | 24.2% |

**结论**：只换支点而不重新求解平移，会让刀盘中心偏向屏幕中心，**遮挡准星反而变多**。支点修改必须和构图求解（§4 P0-1）一起做。4:3 下 X 方向也会出画（`ndcX` 上沿 1.11~1.45）。

---

## 3. 根因（按有效性重排）

| # | 根因 | 有效性 | 对应 Track |
| :- | :- | :- | :- |
| R0 | **显示保持模糊是物理下限**：模糊角 = ω × 保持时间，与 AA 无关。峰值时 1080p 刀尖每帧位移约 170 px@60 / 71@144 / 43@240 / 34@300。只有更高刷新率、背光频闪（ULMB/DyAc）或更低 ω 能缓解 | 不可由渲染消除 | 验收预期管理 |
| R1 | 绕握柄偏心 + 刀盘过大导致**旋转期出画**；偏心使同等尺寸下刀尖线速度高 11%~20% | ✅ 实测确认 | P0-1 |
| R2 | 斜刃/护手/柄等平直小面的法线扫过 `0.44 / 0.02 / spec 0.42` 硬阈值，整面突变（**时间域**跳变，不是空间锯齿） | ✅（宽面除外） | P0-2 |
| R3 | VM 屏幕空间排线不随刀动，产生“纱窗效应” | ✅ | P0-2 |
| R4 | 1 px `gl.LINES` 折痕线在高速斜移时断裂闪烁 | ✅ | P0-2 |
| R5 | 非整除帧率上限导致帧间隔 1:2 交替，表现为“一顿一顿”；`--uncapped` 关 vsync 导致撕裂 | ✅ | P0-3 |
| R6 | `resolutionScale<1` 时整个 canvas（含 VM）降采样；MSAA 关闭时 VM 边缘锯齿 | ✅（仅这两种配置） | P1 |
| — | 整片宽刀面闪烁 / 车轮效应 / rAF 时间戳抖动 / 描边压住刃缘 | ❌ 已证伪或无证据 | 删除 |

---

## 4. 实施蓝图

### P0-1：旋转构图求解 + 条件 MEC 支点（CPU 零 GPU 成本）

**1）支点补偿公式**（替换 v1 含义不明的 `S(u)` 写法）。设本地支点 `q = (0, c_y, c_z)`，权重 `w ∈ [0,1]`：

$$
\mathbf{x}_{world} = \mathbf{t} + s\,R(\theta)\,(\mathbf{v} - w\mathbf{q}) + s\,R_{ref}\,(w\mathbf{q})
$$

- `R(θ) = Ry(rotY)·Rx(rotX)·Rz(rotZ)`，`R_ref = Ry(rotY)·Rx(rotX − spinRotX)·Rz(rotZ)`（去掉自转分量），`s = knifeScale`。
- 实现时只改平移：`t' = t + s·(R_ref − R)·(w·q)`，仍调用 `mat4SetTRSUniformInto(t', …)`，用标量运算、零 GC。
- 性质：`w = 0` 或 `spinRotX ≡ 0 (mod 2π)` 时 `t' = t`，与原矩阵完全一致；`w`、`R`、`R_ref` 都是 C1，所以 `t'` 也是 C1。

**2）权重**：`w = faceOn · airborne`（`w` 只用于支点补偿，不影响 `spinRotX` 本身），其中 `airborne = smoothstep(0.08, 0.30, tossAlpha)`，阈值与张手网格切换点 `tossAlpha > 0.08` 对齐。

- snap 下 `karambit`、`scythe` 的 `tossAlpha ≡ 0`，所以 `w ≡ 0`，保持绕握柄自转（指环绕指转本来就该以握柄为轴）。
- `KNIFE_SPIN_PIVOT` 取 §2.2 的 MEC 圆心；对 karambit/scythe 只在 toss 风格下生效。

**3）手刀解耦**：`evalKnifePose` 额外输出 `anchorTx/Ty/Tz`（未补偿的 `t`）。手的两个分支（[5717](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts#L5717)、[5725-5727](file:///e:/kong/kairos-fps/src/engine/fpsWebglRenderer.ts#L5725-L5727)）改用锚点，避免手跟着刀柄画圈。刀光端点 `bladeWorldMat` 继续用含补偿的 `km`。

**4）构图求解**（替换 v1 的“拉近 +0.05~+0.09”）：为每把刀、每种风格定义构图偏移，用 `faceOn` 混入现有偏移。

> [!NOTE]
> **v2.1 实现结论**（[knifeDrawPose.ts](file:///e:/kong/kairos-fps/src/engine/knifeDrawPose.ts) `KNIFE_SPIN_FRAME`）：世界空间姿态对所有宽高比共用，但在 y 单位下屏幕宽度随宽高比变化。“16:9 零遮挡”和“4:3 完整入画”若共用一组偏移，会把刀盘压到 R ≈ 0.67。因此偏移按宽高比分为 `wide`（16:9 及更宽）/ `narrow`（4:3）两档并线性插值。数值由求解脚本在 #62 约束下搜索得到，优先最大化刀体（`dTz` 尽量近），其次平移最小；另加一条约束“不比基线更靠左”，避免刀飞到准星左侧。中间比例 1.5 / 1.6 / 21:9 实测全部入画（最大 |NDC| 0.970）。

**尺寸代价（如实）**：旋转期刀盘在屏幕上的 y 跨度，相对基线（基线本身已出画到 −1.2）为 16:9 **71%~91%**、约 1.5 宽高比 **64%~84%**。katana / phase snap 缩得最多，因为它们的 MEC 半径最大。这是“完整入画 + 16:9 零遮挡”的几何下限。若更看重尺寸，只能放宽 #62（例如允许柄尾出画）。

**构图半径 `r_eff` 必须与实际支点一致**：

| 场景 | `w` | `r_eff` |
| :- | :- | :- |
| snap · `karambit` / `scythe`（全程闭手） | `≡ 0` | **握柄半径** `0.740` / `0.782`（不得用 MEC 的 0.634 / 0.694，否则 #62 偏乐观） |
| toss · `karambit`（`ringArc` 止于 `0.65·pl`，之后 `tossAlpha` 回落） | 随 `p` 下降到 0 | 按下式逐帧取值 |
| 其余刀/风格 | `0..1` | 按下式逐帧取值 |

- 通用保守上界：`r_eff(w) = (1 − w)·r_grip + w·r_MEC`。依据：`p ↦ maxᵥ|v − p|` 是凸函数，支点在 `0` 与 `q` 之间线性插值时，真实旋转半径不超过两端半径的线性插值。
- 求解取该刀在 `p ∈ [pe, pl]` 内 `r_eff` 的最大值，即“最坏一帧也入画”；#62 用真实顶点复核，不依赖此上界。

可行域（在 y 单位下比较，x 乘以 aspect）：
- 不出画：`|cy| + R ≤ 0.98`，`cx + R/aspect ≤ 0.98`
- 不挡准星：`√((cx·aspect)² + cy²) ≥ R + margin`（建议 `margin = 0.04`）
- 推导结果：16:9 下 `R ≤ ≈0.82`，4:3 下 `R ≤ ≈0.62`。
- **按 §6 Q2 = (a) 执行**：以 **16:9 零遮挡**定 `R` 和锚点；4:3 只要求“完整入画 + 遮挡占比 ≤ 同刀同风格基线”，不为 4:3 零遮挡把刀盘压到 0.62。4:3 若出画，只沿 x/y 平移锚点，不缩小 `R`。

**5）收益（如实）**：6 把刀旋转期完整入画；同等屏幕尺寸下刀尖线速度和保持模糊宽度降低 **11%~20%**。

### P0-2：VM 防频闪着色（只改 `CEL_FRAG` 与 3 个 uniform 赋值）

新增 `uniform vec2 uVmSpin;`：`x` = 旋转包络 `faceOn`（0..1），`y` = 色带软化半宽。世界物体统一传 `(0,0)`，与现状逐像素一致。

**CPU 侧**（每帧计算，与 `spinCurve` 解析一致）：
```ts
// spinCurveDeriv(t) = (13/12)·(1 − t¹²)，与新 spinCurve 解析一致（§6 Q1），不得沿用旧的 1.25(1 − t⁴)
const omega = (2 * Math.PI * cfg.spins * spinCurveDeriv(t)) / cfg.lockSec; // rad/s
const rawDt = state.elapsed - this.lastVmElapsed;
// 哨兵：首帧、暂停恢复、时钟回拨时 rawDt ≤ 0 或跳变，按 smearLastElapsed 的同款规则回退 1/60
const frameDt = rawDt <= 0 || rawDt > 0.1 ? 1 / 60 : clamp(rawDt, 1 / 480, 1 / 30);
this.lastVmElapsed = state.elapsed; // 每帧无条件更新，包括 faceOn = 0 的帧
const soft = Math.min(0.22, 0.5 * omega * frameDt) * faceOn; // 峰值 ≈0.145@60Hz、≈0.029@300Hz
```
- `lastVmElapsed` 初值设为 `-1`，保证首帧必走哨兵分支。

**GLSL**（只替换 VM 分支，世界分支保留原 `if` 链）：
```glsl
float darkB = mix(0.48, 0.62, uLightMode);
float celBand;
if (uViewmodel > 0.5) {
  float k = max(uVmSpin.y, 0.001);                 // 运行期保证 lo < hi
  float bMid = smoothstep(0.02 - k, 0.02 + k, ndl);
  float bHi  = smoothstep(0.44 - k, 0.44 + k, ndl);
  celBand = mix(mix(max(darkB, 0.62), 0.82, bMid), 1.08, bHi); // 电平与现状一致
} else {
  if (ndl > 0.44) celBand = 1.08; else if (ndl > 0.02) celBand = 0.82; else celBand = darkB;
}
// 高光：k→0.001 时退化为原硬阶跃
float sk = max(uVmSpin.y * 0.5, 0.001);
baseCol += vec3(0.22, 0.24, 0.28) * smoothstep(0.42 - sk, 0.42 + sk, spec);
// 排线：只在旋转期对 VM 关闭，静止握持时保留漫画排线
float hatchGate = 1.0 - uViewmodel * uVmSpin.x;
baseCol = mix(baseCol, uInkColor, hatch * deepShadow * 0.24 * uLineworkStrength * hatchGate);
```
- 不使用 `fwidth`，也就不存在非统一控制流问题。
- **折痕**：VM 的 `creaseAlpha *= 1 − 0.85·faceOn`。
- **审计补强**：扩展 headless #10，表达式形式的 `smoothstep` 必须匹配 `smoothstep(C - k, C + k, x)` 且 `k` 来自 `max(…, 0.001)`，否则报错。
- 不加相机补光（主光已绑定相机）。边缘光增强放到 P2 作为美术选项。

### P0-3：帧节奏修正（替换 v1 的 dt 滤波与 desynchronized）

1. **刷新率探测**：在 `cap=0` 时统计 1 s 内 rAF 间隔的中位数，得到 `refreshHz`。
2. **非整除只提示，不吸附**（§6 Q3）：若 `refreshHz / cap` 与最近整数的偏差 `> 0.05`（如 144Hz 屏选 120、240Hz 屏选 180、165Hz 屏选 144），在设置面板帧率上限选项旁显示：
   > 当前 {refreshHz}Hz 屏选此上限会产生 1:2 抖动，推荐改用不限帧或整除档（{推荐值}）。
   - `{推荐值}` = `0`（不限帧）加上 `FPS_LIMIT_OPTIONS` 中满足整除条件的档位。
   - **禁止**静默改写玩家的 `fpsLimit`，也不弹模态框；刷新率未探测完成（不足 1 s 样本）时不显示提示。
   - 文案字体沿用 `Source Han Sans CN`。
3. **启动器文案**：`--uncapped` 标注为“仅基准测试（会撕裂）”，日常 300Hz 使用默认 vsync 路径。
4. 保持 `dt` 使用 rAF 时间戳，**不做滤波**：内容时间必须等于呈现时间，滤波会让画面与时钟错位。

### P1：分辨率解耦（仅 `resolutionScale < 1` 时启用）

**目标**：世界按比例降分辨率保帧率，VM 按原生分辨率绘制。

1. canvas 背缓冲固定为原生 `cssW × min(dpr,2)`（`antialias: msaaOn` 不变）。
2. 世界画进 `worldFbo`：尺寸 × `resolutionScale`，颜色/深度用 `renderbufferStorageMultisample`（`samples = msaaOn ? min(4, MAX_SAMPLES) : 0`）。
3. 先 `blitFramebuffer` 等尺寸解析到单采样纹理（多采样 blit 必须等尺寸），再用全屏三角形 `LINEAR` 放大到默认帧缓冲（后续可替换为 FSR1-EASU）。
4. `gl.clear(DEPTH_BUFFER_BIT)` 后直接在原生默认帧缓冲绘制刀与手（自带 MSAA）。
5. **必须审计**：VM 之后的所有绘制（粒子、刀光、屏幕特效）分别归入世界 FBO 或原生层；`renderOverlay2D` 的投影尺寸需与新背缓冲一致；FBO 切换时同步 `gl.viewport`。
6. **成本**：1440p 下 75% 世界 + 4× MSAA ≈ 66 MB，加上放大 pass 约 0.1~0.2 ms（集显）。`resolutionScale = 1` 时走原路径，零开销。`potato` 档或 `checkFramebufferStatus` 失败时回退原路径。
7. **不做**：VM SSAA、全屏 VM FBO、CAS。

### P2：可选美术/体验项（需逐项确认）

- **描边**：如需改成屏空间恒定宽度，`uOutlinePx` 必须按现状换算（≈6.7 px@1080p，随视口高度缩放），不得采用 1.25~1.75 px。若截图确认刀尖有黑刺，可用平滑法线长度作外扩权重（[meshBuilder.ts:609-638](file:///e:/kong/kairos-fps/src/engine/meshBuilder.ts#L609-L638) 归一化前的 `|Σn|/count`）在锐角处衰减。
- **暗主题边缘光**：`rimStep` 的 VM 增益上调不超过 +20%，需亮/暗双主题截图评审，并防止 `clamp` 后高光溢出、细节丢失。
- ~~峰值转速~~：已在 §6 Q1 决策，并入 P0-1 实施。

---

## 5. 验收

### A. 自动化（全绿）
```powershell
Set-Location "e:\kong\kairos-fps"
node scripts/verify-audio.mjs
npm run verify
npm run build:singlefile
```
- 现有 headless **59/59** 继续通过（2026-12-09 实跑基线为 59 项）。
- **新增 headless 检查**（纯数学，加入 [headlessVerify.ts](file:///e:/kong/kairos-fps/src/game/headlessVerify.ts)）：
  - **#60 支点恒等/连续**：`w=0` 或 `spinRotX≡0` 时 `t'=t`；在 `p=pl`、`p=1` 两侧有限差分，C1 误差 `< 1e-4`。
  - **#61 手刀耦合**：闭手阶段刀柄原点投影与手锚点的距离不超过基线值 + 1 px@1080p。
  - **#62 构图**：6 刀 × {snap, toss} × {16:9, 4:3} × 旋转展示窗 `t = p/pl ∈ [pe/pl, 0.84]`（`faceOn` 平台段。0.84 之后刀回到 idle 握持位，按设计从右下角伸出）采样 481 帧，**用真实顶点和实际 `w`**（snap karambit/scythe 即绕握柄）投影：
    - 两种比例 NDC 包络都在 ±0.98 内（完整入画）；
    - 16:9 准星遮挡占比 `= 0`（`margin = 0.04`）；
    - 4:3 准星遮挡占比 `≤` 同刀同风格基线值（基线用改动前的姿态函数在同一采样网格上算出，作为快照写入测试）。
  - **#63 时序与曲线**：
    - `KNIFE_SNAP_DRAW` 的 `duration/lockSec/spins` 数值快照不变；
    - 新 `spinCurve` 满足 `f(0)=0`、`f(1)=1`、`f'(0)=13/12`、`f'(1)=0`、在 `[0,1]` 单调不减；
    - 峰值 ω 比旧曲线下降 `≥ 10%`（理论值 13.3%）；
    - 入画后剩余圈数 `≥ 3`。
  - **#64 smoothstep 表达式审计**：见 P0-2。
  - **#65 帧率上限提示**（v2.1 新增）：刷新率中位数探测、非整除判定、推荐档位与提示文案；只提示，不改写 `fpsLimit`。

### B. 性能（Before/After，同机同场景）
- CPU：沿用 FPS 胶囊的 `avgCpuMs`（[App.tsx:465-470](file:///e:/kong/kairos-fps/src/App.tsx#L465-L470)）。
- GPU：优先用 `EXT_disjoint_timer_query_webgl2` 包住 VM 段和放大 pass；若不可用，用 `--uncapped` 启动器比较平均帧时间（仅作测量用途）。
- 判定：`max(CPU, GPU) ≤ 3.33 ms`，专项新增量满足 §1.5。

### C. 视觉（确定性截帧）
- 增加调试参数 `?knifeProbe=<skin>:<style>:<p>`，冻结 `knifeDrawProgress` 后逐帧截图（θ = 0/45/90/135/180/270°），矩阵为 6 刀 × 亮/暗主题 × 16:9/4:3。
- 检查：完整入画；斜刃/护手无整面跳闪（相邻 5° 帧亮度差下降）；无排线纱窗；无折痕断点；静止握持画面与基线逐像素差 `< 1%`（美术不变量）。
- `resolutionScale = 0.75` 时，VM 边缘与 `1.0` 档肉眼一致（P1）。
- 预期说明：60Hz 峰值段的保持模糊（R0）属于物理下限，不作为失败判据。

---

## 6. 产品决策（2026-12-09 已确认）

| 项 | 决策 | 落点 |
| :- | :- | :- |
| **Q1 峰值转速** | **允许**。`spinCurve` 由 `1.25(t − t⁵/5)` 换为 `f(t) = (13/12)(t − t¹³/13)`，`f'(t) = (13/12)(1 − t¹²)`。时长、4 整圈、平均转速不变，峰值 ω 从均速的 1.25× 降到 1.083×（−13.3%），直接减轻 R0 | §1.1、P0-1、P0-2 的 `omega`、#63 |
| **Q2 准星与 4:3** | **(a)**：16:9 完整入画且零遮挡；4:3 完整入画且遮挡 ≤ 基线，不为 4:3 把刀缩小 | P0-1 第 4 点、#62 |
| **Q3 非整除帧率上限** | **只提示，不自动吸附** | P0-3 第 2 点 |

> [!NOTE]
> Q1 的副作用：新曲线把减速集中在末段，`t = 0.84`（`faceOn` 开始淡出）时剩余约 0.39 圈（旧曲线约 0.22 圈），收刀会更“利落”。`f'(1)=0` 保证 C1 归零，`faceOn` 淡出区也会遮住大部分剩余旋转。视觉验收（§5.C）需额外截 `t ∈ {0.84, 0.92, 0.97}`，确认收刀没有顿挫感。

---

## 7. 执行顺序与复核脚本

1. **P0-2 → P0-1 → P0-3 → P1**（Q1~Q3 已定，无前置阻塞）：
   - P0-2：`shaders.ts` 加 `uVmSpin`，渲染器赋值 uniform、淡出折痕、实现 `frameDt` 哨兵；扩展 #10，新增 #64。
   - P0-1：替换 `spinCurve`（snap/toss 两处共用），新增 `KNIFE_SPIN_PIVOT`、`SPIN_FRAME` 构图求解，输出 `anchorTx/Ty/Tz`，手改用锚点；新增 #60~#63。
   - P0-3：刷新率探测、设置页非整除提示、启动器 `--uncapped` 文案。
   - P1：单独提交，并单独做性能 A/B。
2. **P2** 逐项评审，不随本专项合入。
3. 每个阶段完成后都跑一遍 §5.A；全部完成后执行 `npm run build:singlefile`，刷新 `kairos-fps.html`、`docs/index.html` 和 300Hz 启动器。
4. 复核脚本（会话 scratch 目录）：
   - `knife_extents.mjs`：网格包络、MEC、峰值 ω（先用 `esbuild` 把 `knifeGeometry.ts` 打包成 `knifeGeometry.bundle.mjs`）
   - `knife_framing.mjs`：旋转期 NDC 包络、准星遮挡、安全拉近量
