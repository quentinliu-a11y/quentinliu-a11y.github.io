# 示意图蓝图：板凳龙（`cumcm2024`）

画法、字号、颜色、箭头的通用规则见 [figure-spec.md](../figure-spec.md)。这份蓝图只写这一张图特有的内容。所有坐标和尺寸都是画布单位（画布 297 × 420，原点在左上角，x 向右，y 向下）。同样的内容另有一份机器可读的版面数据：[layout/cumcm2024.json](layout/cumcm2024.json)。

## 一句话

把首尾相连的板凳龙抽象成螺线上一串等距的把手：先递推出每个把手的位置，再检查板凳会不会相撞，最后设计调头用的 S 形弯。

## 结构

三个面板自上而下：模型（整条龙盘在螺线上、一条板凳的尺寸、已知条件）、三步（位置、碰撞、最小螺距）、调头（路径图、约束与目标、最后一问）。全图唯一的红色是调头曲线。

主色相：沙（色相角 75）。四级色值：第 1 级 `#f8eddd`，第 2 级 `#edd5b5`，第 3 级 `#c49d67`，第 4 级 `#6b480c`。

用词与内容约定：

- 调头路径只画构造，不标弧长和半径数值。
- 最后一问只写做法。
- 螺线上的整条龙按题设的尺寸计算，样图脚本里有现成的把手坐标。

## 页面文字

这些文字用在网页上（抽屉标签、纸张旁的标题和简介），不在图里。

| 字段 | 简体中文 | English | Deutsch |
|---|---|---|---|
| 标题 | 板凳龙：阿基米德螺线上的运动与调头 | The bench dragon: motion and turnaround on an Archimedean spiral | Der Bankdrache: Bewegung und Wende auf der archimedischen Spirale |
| 抽屉短名 | 板凳龙 | Bench dragon | Bankdrache |
| 年份 | 2024 | 2024 | 2024 |
| 简介 | “板凳龙”是把几百条板凳首尾相连、沿螺线盘入再盘出的民俗活动。论文将把手看作螺线上的点：解微分方程得到龙头轨迹，逐个递推龙身，用矩形检测碰撞，再用两段相切圆弧设计调头路径。 | A “bench dragon” is a folk dance: hundreds of linked benches wind into a spiral and out again. Each handle is a point on the spiral. An ODE gives the head’s path, the body follows by recursion, rectangles detect collisions, and two tangent arcs form the turn. | Beim Brauch „Bankdrache“ rollen sich Hunderte Bänke zur Spirale ein und wieder aus. Jeder Griff ist ein Punkt der Spirale: Eine Differentialgleichung liefert die Kopfbahn, der Körper folgt rekursiv, Rechtecke zeigen Kollisionen, zwei Bögen bilden die Wende. |
| 事实条目 1 | 2024 | 2024 | 2024 |
| 事实条目 2 | 全国大学生数学建模竞赛 | China Undergraduate Mathematical Contest in Modeling | China Undergraduate Mathematical Contest in Modeling |
| 事实条目 3 | 微分方程 · 碰撞检测 · SQP 优化 | Differential equations · collision detection · SQP optimization | Differentialgleichungen · Kollisionserkennung · SQP‑Optimierung |
| 链接 1（地址待定） | 论文 | Paper | Paper |

链接一栏给的是链接文字；标了“地址待定”的链接在拿到地址之前不显示。

## 容器

三层：面板（最外层，带标题条）里放阶段（浅色底，左上角有标签）和卡片（白底带阴影），阶段里还可以放卡片。

| 编号 | 层级 | 放在 | x | y | 宽 | 高 | 备注 |
|---|---|---|---|---|---|---|---|
| P1 | 面板 | 画布 | 12 | 43 | 273 | 104 |  |
| SPI | 卡片 | P1 | 94.5 | 58.5 | 84 | 84 |  |
| SB | 阶段 | P1 | 184.5 | 58.5 | 96 | 46 |  |
| SG | 阶段 | P1 | 184.5 | 110.5 | 96 | 32 |  |
| P2 | 面板 | 画布 | 12 | 153 | 273 | 118 |  |
| S1 | 阶段 | P2 | 16.5 | 168.5 | 82 | 98 | 编号 1 |
| S2 | 阶段 | P2 | 107.5 | 168.5 | 82 | 98 | 编号 2 |
| S3 | 阶段 | P2 | 198.5 | 168.5 | 82 | 98 | 编号 3 |
| P3 | 面板 | 画布 | 12 | 277 | 273 | 119 |  |
| TURN | 卡片 | P3 | 16.5 | 292.5 | 110 | 99 |  |
| SC | 阶段 | P3 | 132.5 | 292.5 | 148 | 55 |  |
| SQ | 阶段 | P3 | 132.5 | 353.5 | 148 | 38 |  |

## 文字

每个文字框给的是左上角和宽高；文字在框里按“对齐”一栏水平对齐，竖直方向居中。单元格里的换行就是图上的换行，不要让浏览器自动折行。阶段标签的底色块宽度等于文字宽度加左右留白，随语言变化。

| 编号 | 放在 | x | y | 宽 | 高 | 字号 | 字重 | 对齐 | 颜色 | 简体中文 | English | Deutsch |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| H1（图标题） | 画布 | 12 | 12 | 273 | 11 | 一级 | 600 | 左 | 墨色 | 板凳龙：螺线上的运动与调头 | A bench dragon on an Archimedean spiral | Ein Bankdrache auf der archimedischen Spirale |
| H2（图副标题） | 画布 | 12 | 24.5 | 273 | 14 | 三级 | 400 | 左 | 次要文字 | 把首尾相连的 223 条板凳抽象成螺线上的一串把手：先递推每个把手的位置，<br>再检查板凳会不会相撞，最后设计调头用的 S 形弯。 | 223 benches linked end to end become a chain of handles on a spiral: place every handle,<br>check whether the benches collide, then design the S‑shaped turn that leads back out. | 223 verkettete Bänke werden zu Griffpunkten auf einer Spirale: erst alle Positionen berechnen,<br>dann auf Kollisionen prüfen und zuletzt die S‑förmige Wende entwerfen. |
| P1-t（面板标题） | P1 | 18 | 43 | 261 | 11 | 二级 | 600 | 左 | 墨色 | 模型：223 条板凳，224 个把手，都在一条等距螺线上 | The model: 223 benches, 224 handles, one Archimedean spiral | Das Modell: 223 Bänke, 224 Griffe, eine archimedische Spirale |
| SB-t（阶段标签） | SB | 188 | 58.5 | 88.5 | 8 | 三级 | 600 | 左 | 墨色 | 一条板凳 | One bench | Eine Bank |
| SB-l | SB | 217.5 | 66.5 | 30 | 6 | 四级 | 500 | 中 | 墨色 | 2.20 m | 2.20 m | 2,20 m |
| SB-h | SB | 217.5 | 91 | 30 | 6 | 四级 | 500 | 中 | 墨色 | 1.65 m | 1.65 m | 1,65 m |
| SB-n | SB | 187.5 | 97.5 | 90 | 6 | 四级 | 400 | 中 | 次要文字 | 龙头那条更长：3.41 m，孔距 2.86 m | Head bench: 3.41 m, holes 2.86 m apart | Kopfbank: 3,41 m, Lochabstand 2,86 m |
| SG-t（阶段标签） | SG | 188 | 110.5 | 88.5 | 8 | 三级 | 600 | 左 | 墨色 | 已知 | Given | Gegeben |
| SG-1 | SG | 187.5 | 121 | 90 | 6 | 四级 | 400 | 左 | 次要文字 | 等距螺线，螺距 P = 55 cm | Archimedean spiral, pitch P = 55 cm | Spirale mit Windungsabstand P = 55 cm |
| SG-2 | SG | 187.5 | 128 | 90 | 6 | 四级 | 400 | 左 | 次要文字 | 龙头前把手速度恒为 1 m/s | Front handle of the head: constant 1 m/s | Vorderer Kopfgriff: konstant 1 m/s |
| SG-3 | SG | 187.5 | 135 | 90 | 6 | 四级 | 400 | 左 | 次要文字 | 顺时针盘入 | Winds in clockwise | im Uhrzeigersinn einwärts |
| P2-t（面板标题） | P2 | 18 | 153 | 261 | 11 | 二级 | 600 | 左 | 墨色 | 三步：递推位置，检测碰撞，收紧螺距 | Three steps: place the handles, detect collisions, tighten the pitch | Drei Schritte: Positionen berechnen, Kollisionen erkennen, Spirale verengen |
| S1-n（编号） | S1 | 19.25 | 169.5 | 5.5 | 6 | 四级 | 600 | 中 | 墨色 | 1 | 1 | 1 |
| S1-t（阶段标签） | S1 | 26.5 | 168.5 | 68 | 8 | 三级 | 600 | 左 | 墨色 | 位置 | Positions | Positionen |
| S1-d | S1 | 40.5 | 193.5 | 30 | 6 | 四级 | 500 | 中 | 墨色 | 孔距 | hole spacing | Lochabstand |
| S1-note | S1 | 19.5 | 232.5 | 76 | 30 | 四级 | 400 | 左 | 次要文字 | 龙头：由速度恒为 1 m/s<br>列微分方程，解出轨迹。<br>龙身：以前一个把手为圆心、<br>孔距为半径画圆，与螺线的<br>交点就是下一个把手 | Head: an ODE from its constant<br>1 m/s gives the path.<br>Body: a circle centered on each<br>handle, radius = hole spacing,<br>meets the spiral at the next one | Kopf: Aus konstant 1 m/s folgt<br>eine Differentialgleichung.<br>Körper: Ein Kreis um jeden Griff,<br>Radius = Lochabstand, schneidet<br>die Spirale im nächsten Griff |
| S2-n（编号） | S2 | 110.25 | 169.5 | 5.5 | 6 | 四级 | 600 | 中 | 墨色 | 2 | 2 | 2 |
| S2-t（阶段标签） | S2 | 117.5 | 168.5 | 68 | 8 | 三级 | 600 | 左 | 墨色 | 碰撞 | Collisions | Kollision |
| S2-note | S2 | 110.5 | 232.5 | 76 | 30 | 四级 | 400 | 左 | 次要文字 | 把板凳当作矩形：<br>一个角点落进另一条板凳，<br>就算相撞。<br>螺距 55 cm 时，<br>约 412 s 后无法继续盘入 | Each bench is a rectangle:<br>a corner inside another bench<br>counts as a collision.<br>At a 55 cm pitch the dragon can<br>wind in for about 412 s | Jede Bank ist ein Rechteck:<br>Liegt eine Ecke in einer anderen<br>Bank, gilt das als Kollision.<br>Bei 55 cm Windungsabstand ist<br>nach etwa 412 s Schluss |
| S3-n（编号） | S3 | 201.25 | 169.5 | 5.5 | 6 | 四级 | 600 | 中 | 墨色 | 3 | 3 | 3 |
| S3-t（阶段标签） | S3 | 208.5 | 168.5 | 68 | 8 | 三级 | 600 | 左 | 墨色 | 最小螺距 | Minimum pitch | Min. Windungsabstand |
| S3-d | S3 | 224.5 | 196 | 30 | 6 | 四级 | 500 | 中 | 墨色 | 9 m | 9 m | 9 m |
| S3-note | S3 | 201.5 | 232.5 | 76 | 30 | 四级 | 400 | 左 | 次要文字 | 龙头要能不碰撞地盘入到<br>直径 9 m 的调头空间边界。<br>逐步缩小螺距并重做<br>碰撞检测，得到最小螺距：<br>约 45 cm | The head must reach the edge<br>of the 9 m turnaround circle<br>without a collision. Shrinking<br>the pitch and re‑checking gives<br>a minimum of about 45 cm | Der Kopf soll den Rand der<br>9‑m‑Wendefläche kollisionsfrei<br>erreichen. Schrittweises<br>Verengen und Prüfen ergibt<br>als Minimum etwa 45 cm |
| P3-t（面板标题） | P3 | 18 | 277 | 261 | 11 | 二级 | 600 | 左 | 墨色 | 调头：两段相切的圆弧拼成 S 形弯 | The turnaround: an S‑curve made of two tangent arcs | Die Wende: eine S‑Kurve aus zwei tangentialen Kreisbögen |
| T-in | TURN | 94 | 374.5 | 30 | 6 | 四级 | 500 | 右 | 墨色 | 盘入 | winding in | einwärts |
| T-out | TURN | 19.5 | 303.5 | 30 | 6 | 四级 | 500 | 左 | 墨色 | 盘出 | winding out | auswärts |
| T-area | TURN | 62 | 354.5 | 44 | 12 | 四级 | 400 | 中 | 次要文字 | 调头空间<br>直径 9 m | turnaround area<br>9 m across | Wendefläche<br>9 m Durchmesser |
| SC-t（阶段标签） | SC | 136 | 292.5 | 140.5 | 8 | 三级 | 600 | 左 | 墨色 | 约束与目标 | Constraints and objective | Nebenbedingungen und Ziel |
| SC-1 | SC | 141 | 303.5 | 136.5 | 6 | 四级 | 400 | 左 | 次要文字 | 螺距 1.7 m；调头空间是直径 9 m 的圆 | Pitch 1.7 m; the turnaround area is a circle 9 m across | Windungsabstand 1,7 m; Wendefläche mit 9 m Durchmesser |
| SC-2 | SC | 141 | 314 | 136.5 | 6 | 四级 | 400 | 左 | 次要文字 | 两段圆弧彼此相切，也与盘入、盘出螺线相切 | The two arcs are tangent to each other and to both spirals | Die zwei Bögen berühren einander und beide Spiralen |
| SC-3 | SC | 141 | 324.5 | 136.5 | 6 | 四级 | 400 | 左 | 次要文字 | 前一段圆弧的半径是后一段的 2 倍 | The first arc has twice the radius of the second | Der erste Bogen hat den doppelten Radius des zweiten |
| SC-4 | SC | 141 | 335 | 136.5 | 6 | 四级 | 600 | 左 | 墨色 | 目标：调头曲线尽量短，用 SQP 算法求解 | Objective: the shortest turnaround curve, found with SQP | Ziel: möglichst kurze Wendekurve, gelöst mit SQP |
| SQ-t（阶段标签） | SQ | 136 | 353.5 | 140.5 | 8 | 三级 | 600 | 左 | 墨色 | 再问一步 | One more question | Noch eine Frage |
| SQ-note | SQ | 135.5 | 364 | 142 | 24 | 四级 | 400 | 左 | 次要文字 | 沿这条路径走，所有把手的速度都不能超过 2 m/s。<br>逐个尝试龙头速度，直到有把手碰到上限，<br>就得到龙头能走的最大速度 | Along this path no handle may move faster than 2 m/s.<br>The head speed is raised step by step until one handle<br>reaches the limit: that is the fastest the head may go | Auf dieser Bahn darf kein Griff schneller als 2 m/s sein.<br>Die Kopfgeschwindigkeit wird schrittweise erhöht, bis ein<br>Griff die Grenze erreicht: schneller darf der Kopf nicht |
| F-flow（图例） | 画布 | 23 | 401.5 | 24 | 6 | 四级 | 400 | 左 | 弱文字 | 主流程 | main flow | Ablauf |
| F-sign（署名） | 画布 | 165 | 401.5 | 120 | 6 | 四级 | 400 | 右 | 弱文字 | Qiming Liu · CUMCM 2024 | Qiming Liu · CUMCM 2024 | Qiming Liu · CUMCM 2024 |

## 连线

路径点依次连成折线，拐角处倒半径 2 的圆角。箭头在最后一个点上。

| 编号 | 样式 | 从 | 到 | 路径点 (x, y) | 备注 |
|---|---|---|---|---|---|
| A12 | 主流程（空心块状箭头） | S1 | S2 | (99.7, 217.5) → (106.3, 217.5) |  |
| A23 | 主流程（空心块状箭头） | S2 | S3 | (190.7, 217.5) → (197.3, 217.5) |  |

## 用代码画的图形

下面每一项都用代码画，不交给生图。“位置”是绘图框的左上角和宽高，说明里的局部坐标以这个左上角为原点（除非另有说明）。版面数据 JSON 里每一项都带一段可以直接参考的 SVG 片段。

### D-spiral

位置：(96.5, 60.5)，80 × 80，放在 SPI。

整条龙盘在螺线上的样子，按真实比例计算，不标坐标和时刻。局部坐标以 (96.5, 60.5) 为原点，框 80 × 80，螺线中心在 (40, 40)，比例 3.3 mm 对应 1 m，数学坐标的 y 轴向上（画的时候取反）。①螺线 r = aθ，a = 0.55 / 2π，θ 从 0 画到 r = 12.1 m，主色相第 3 级，线宽 0.3。②把手位置：龙头前把手的极角 θ₁ 由“从 θ = 32π 出发，沿螺线向内走过 300 m 弧长”解出（弧长公式 s(θ) = a/2 · [θ√(1+θ²) + asinh θ]）；其后每个把手在螺线上取 θ 更大的一侧、到前一个把手的直线距离等于孔距的第一个点（第 2 个把手的孔距 2.86 m，其余 1.65 m），一共 224 个。算出的把手坐标（单位 m）样图脚本已经给出，可以直接取用。③依次连接 224 个把手：先画一条第 3 级、线宽 1.15 的折线（板凳），再叠一条第 4 级、线宽 0.3 的细线；每个把手一个半径 0.42 的第 4 级圆点。④龙头那一条板凳（前两个把手之间）用墨色、线宽 1.5 重画；龙头前把手画成半径 1.3 的白底圆，墨色描边 0.6，带主色相光晕。

### D-bench

位置：(184.5, 58.5)，96 × 46，放在 SB。

一条龙身板凳的俯视图，带两道尺寸线。坐标是画布坐标减去 (184.5, 58.5)。板凳：66 × 9 的圆角矩形（圆角 1），左上角 (15, 18.5)，白底，描边第 4 级 0.5。两个把手孔：圆心 (23.25, 23) 和 (72.75, 23)，半径 1.3，填第 4 级。板长的尺寸线在板凳上方 y = 16，从 x = 15 到 81；孔距的尺寸线在板凳下方 y = 30.5，从 x = 23.25 到 72.75。尺寸线是次要灰实线、线宽 0.45、两端带反馈样式的小箭头；各有两条竖直的尺寸界线（线宽 0.35）：上方 y 从 14.5 到 17.5，下方 y 从 25.5 到 32。

### D-eq

位置：(184.5, 110.5)，96 × 32，放在 SG。

螺线方程，公式字体的真实文字，字号 5，右对齐到 x = 277.5，基线 y = 117.5：“r = Pθ / 2π”，r、P、θ 斜体。

### D-recur

位置：(19.5, 179.5)，76 × 50，放在 S1。

“画圆找下一个把手”的示意，比例不是真实的。局部坐标以 (19.5, 179.5) 为原点，框 76 × 50。三段同心圆弧代表相邻三圈螺线：圆心 (38, 148)，半径 115、124、133，角度从 −107° 到 −73°；中间一条用第 4 级、线宽 0.8，另外两条第 3 级 0.5。前一个把手 A = (25.04, 24.68)：半径 1.5 的第 4 级实心圆。以 A 为圆心、半径 22 画圆：填第 2 级（不透明度 0.35），次要灰虚线描边 0.45（虚线 1.6/1.2）。圆与中间那条弧在右侧的交点 B = (47.04, 24.33) 是下一个把手：半径 1.9 的白底圆，描边第 4 级 0.7，带主色相光晕。A 到 B 一条墨色直线，线宽 0.6，表示孔距。

### D-coll

位置：(110.5, 179.5)，76 × 50，放在 S2。

“角点落进另一条板凳”的示意。局部坐标以 (110.5, 182.5) 为原点（比框的上沿低 3）。板凳甲：44 × 11 的圆角矩形（圆角 1），左上角 (6, 20)，绕 (28, 25.5) 转 −8°，白底，描边第 4 级 0.6。板凳乙：同样大小，左上角 (30, 18)，绕 (52, 23.5) 转 18°，填第 2 级（不透明度 0.7），描边第 4 级 0.6。乙的左下角落在甲里面，位置是 (29.38, 21.93)：画一个半径 1.7 的墨色实心圆，带主色相光晕。从这个点向甲的四条边各作一条垂线（次要灰虚线 0.4，虚线 1.2/1），在甲的旋转坐标系里就是从 (29.87, 22.15) 到 y = 20、y = 31、x = 6、x = 50。

### D-pitch

位置：(201.5, 179.5)，76 × 50，放在 S3。

“螺线收紧到刚好能进调头空间”的示意，比例不是真实的。局部坐标以 (201.5, 179.5) 为原点，框 76 × 50。调头空间：圆心 (38, 25)、半径 14 的圆，白底（不透明度 0.75），次要灰虚线描边 0.5。螺线：r = qθ，q = 3.6 / 2π（相邻两圈间隔 3.6），从 r = 14 画到 r = 24，x = 38 + r cos θ，y = 25 − r sin θ，第 4 级，线宽 0.7。螺线在 r = 14 处的起点画龙头：半径 1.9 的白底圆，墨色描边 0.7，带主色相光晕。圆内一条两端带小箭头的次要灰实线 (24.6, 29)–(51.4, 29)，表示直径。

### D-turn

位置：(22, 292.5)，99 × 99，放在 TURN。

调头路径，全图唯一的红色在这里。局部坐标以 (22, 292.5) 为原点，框 99 × 99，螺线中心在 (49.5, 49.5)，比例 9 mm 对应 1 m，数学坐标的 y 轴向上（画的时候取反）。下面的坐标都是数学坐标，单位 m。①调头空间：圆心 (0, 0)、半径 4.5，填主色相第 1 级，次要灰虚线描边 0.5。②盘入螺线 r = bθ，b = 1.7 / 2π，从 r = 4.5 画到 r = 5.02（约 110° 的一段），第 4 级，线宽 0.9；盘出螺线是它关于原点的中心对称像，第 3 级。两条螺线上各有一个墨色的信号箭头头部（长 2.6、宽 2.2，不画线身）表示行进方向：盘入螺线上的指向切入点，盘出螺线上的背离切出点，位置都在离调头空间边界约 70° 的地方。③调头曲线是按题设（螺距 1.7 m、调头空间直径 9 m、两段圆弧半径 2 : 1、处处相切）作出的两段圆弧，红色、线宽 1、带红色发光：第一段圆心 (−0.760009, −1.305726)、半径 3.005418，从切入点 (−2.711856, −3.591078) 顺时针转 173.12° 到两弧的切点 (0.903952, 1.197026)；第二段圆心 (1.735932, 2.448402)、半径 1.502709，从切点逆时针转 173.12° 到切出点 (2.711856, 3.591078)。④切入点和切出点各画一个半径 1.5 的白底圆（墨色描边 0.6），两弧的切点画一个半径 1.2 的红色实心圆，原点画一个半径 0.8 的次要灰圆点。图上不标弧长、半径等数值。

### D-cdots

位置：(134.5, 303.5)，5 × 40，放在 SC。

四行文字前各一个实心圆点，圆心 x = 137，y = 306.5 起每行加 10.5，半径 1.4，主色相第 4 级。

## 插画素材位

这些位置放生图得到的透明底插画。图片按原比例等比缩放到框内、居中，不裁切、不拉伸。素材没到位时画一个浅灰的占位块。

| 素材 | 内容 | 放在 | x | y | 宽 | 高 |
|---|---|---|---|---|---|---|
| C-01 | 板凳龙 | P1 | 16.5 | 58.5 | 72 | 84 |

## 图例和署名

图例在左下角，基线 y = 404.5：主流程箭头从 x = 12 画到 21；文字见上表的“图例”几行。只列出这张图用到的箭头样式。

署名在右下角，右对齐到 x = 285，按语言给出：简体中文 `Qiming Liu · CUMCM 2024`，English `Qiming Liu · CUMCM 2024`，Deutsch `Qiming Liu · CUMCM 2024`。
