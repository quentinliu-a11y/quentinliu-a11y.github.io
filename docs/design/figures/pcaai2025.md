# 示意图蓝图：送风风机布局优化（`pcaai2025`）

画法、字号、颜色、箭头的通用规则见 [figure-spec.md](../figure-spec.md)。这份蓝图只写这一张图特有的内容。所有坐标和尺寸都是画布单位（画布 297 × 420，原点在左上角，x 向右，y 向下）。同样的内容另有一份机器可读的版面数据：[layout/pcaai2025.json](layout/pcaai2025.json)。

## 一句话

在一个封闭的长方体空间里，用 CFD 仿真算出风速场和温度场，用 LSTM 加快仿真，再用遗传算法搜索送风风机的布局。

## 结构

三个面板自上而下：对象（立体示意、起始布局、目标）、方法（①CFD 仿真和②LSTM 加速在左列，由主流程箭头相连；③遗传算法搜索在右列，②与③之间不画箭头）、结果（起始布局与优化得到的布局并排）。全图唯一的红色是“优化得到的布局”那张卡片和里面的两台风机。

主色相：紫（色相角 300）。四级色值：第 1 级 `#f1ebfd`，第 2 级 `#ded2f6`，第 3 级 `#ad99d2`，第 4 级 `#574477`。

用词与内容约定：

- fan 是室内的送风风机：英文 supply fan，德文 Zuluftventilator。
- 场所只称“封闭空间”或“房间”。
- 多孔介质块只是示意，不标尺寸。
- 目标风速只写“目标风速范围”，不写数值。
- LSTM 与遗传算法之间不画连线。
- 结果一栏标明是论文报告的数值。

## 页面文字

这些文字用在网页上（抽屉标签、纸张旁的标题和简介），不在图里。

| 字段 | 简体中文 | English | Deutsch |
|---|---|---|---|
| 标题 | 用遗传算法优化室内送风风机的布局 | Optimizing the layout of indoor supply fans with a genetic algorithm | Anordnung von Zuluftventilatoren mit einem genetischen Algorithmus optimieren |
| 抽屉短名 | 风机布局优化 | Fan layout | Ventilatoranordnung |
| 年份 | 2025 | 2025 | 2025 |
| 简介 | 一项仿真研究：在 10 × 3 × 2 m 的封闭空间里，用 CFD 计算耦合的风速场和温度场，用 LSTM 加快仿真，再用遗传算法搜索风机的数量、位置、高度、送风速度和送风温度。 | A simulation study. In an enclosed 10 × 3 × 2 m room, CFD computes coupled velocity and temperature fields, an LSTM shortens the simulation, and a genetic algorithm searches over the number, position, height, air speed and air temperature of the supply fans. | Simulationsstudie: In einem geschlossenen Raum (10 × 3 × 2 m) berechnet CFD Strömung und Temperatur gekoppelt, ein LSTM verkürzt die Simulation, ein genetischer Algorithmus sucht Anzahl, Position, Höhe, Zuluftgeschwindigkeit und ‑temperatur der Ventilatoren. |
| 事实条目 1 | 2025 | 2025 | 2025 |
| 事实条目 2 | PCAAI 2025 会议论文 | Conference paper, PCAAI 2025 | Konferenzbeitrag, PCAAI 2025 |
| 事实条目 3 | 第一作者 | First author | Erstautorschaft |
| 链接 1（地址待定） | 论文 | Paper | Paper |

链接一栏给的是链接文字；标了“地址待定”的链接在拿到地址之前不显示。

## 容器

三层：面板（最外层，带标题条）里放阶段（浅色底，左上角有标签）和卡片（白底带阴影），阶段里还可以放卡片。

| 编号 | 层级 | 放在 | x | y | 宽 | 高 | 备注 |
|---|---|---|---|---|---|---|---|
| P1 | 面板 | 画布 | 12 | 43 | 273 | 96 |  |
| ROOM | 卡片 | P1 | 16.5 | 58.5 | 150 | 76 |  |
| SI | 阶段 | P1 | 172.5 | 58.5 | 108 | 41 |  |
| ST | 阶段 | P1 | 172.5 | 105.5 | 108 | 29 |  |
| P2 | 面板 | 画布 | 12 | 145 | 273 | 150 |  |
| S1 | 阶段 | P2 | 16.5 | 160.5 | 130 | 62 | 编号 1 |
| MESH | 卡片 | S1 | 82 | 171.5 | 60 | 26 |  |
| S2 | 阶段 | P2 | 16.5 | 231.5 | 130 | 59 | 编号 2 |
| S3 | 阶段 | P2 | 155.5 | 160.5 | 125 | 130 | 编号 3 |
| P3 | 面板 | 画布 | 12 | 301 | 273 | 95 |  |
| BEF | 卡片 | P3 | 16.5 | 316.5 | 127.5 | 75 |  |
| AFT | 卡片 | P3 | 153 | 316.5 | 127.5 | 75 | 关键（红色描边） |

## 方块和标签

| 编号 | 类型 | 放在 | x | y | 宽 | 高 | 备注 |
|---|---|---|---|---|---|---|---|
| S1-c1 | 标签 | S1 | 21 | 171.5 | 56 | 6.5 | 白底，第 3 级描边 |
| S1-c2 | 标签 | S1 | 21 | 180.7 | 56 | 6.5 | 白底，第 3 级描边 |
| S1-c3 | 标签 | S1 | 21 | 189.9 | 56 | 6.5 | 白底，第 3 级描边 |
| S1-c4 | 标签 | S1 | 21 | 199.1 | 56 | 6.5 | 白底，第 3 级描边 |
| S1-c5 | 标签 | S1 | 21 | 208.3 | 56 | 6.5 | 白底，第 3 级描边 |
| S3-c1 | 标签 | S3 | 160 | 179 | 36.5 | 6.5 | 白底，第 3 级描边 |
| S3-c2 | 标签 | S3 | 199.75 | 179 | 36.5 | 6.5 | 白底，第 3 级描边 |
| S3-c3 | 标签 | S3 | 239.5 | 179 | 36.5 | 6.5 | 白底，第 3 级描边 |
| S3-c4 | 标签 | S3 | 160 | 188 | 56.5 | 6.5 | 白底，第 3 级描边 |
| S3-c5 | 标签 | S3 | 219.5 | 188 | 56.5 | 6.5 | 白底，第 3 级描边 |
| B1 | 方块 | S3 | 181 | 202.5 | 80 | 16 |  |
| B2 | 方块 | S3 | 181 | 227.5 | 80 | 16 |  |
| B3 | 方块 | S3 | 181 | 252.5 | 80 | 16 |  |

## 文字

每个文字框给的是左上角和宽高；文字在框里按“对齐”一栏水平对齐，竖直方向居中。单元格里的换行就是图上的换行，不要让浏览器自动折行。阶段标签的底色块宽度等于文字宽度加左右留白，随语言变化。

| 编号 | 放在 | x | y | 宽 | 高 | 字号 | 字重 | 对齐 | 颜色 | 简体中文 | English | Deutsch |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| H1（图标题） | 画布 | 12 | 12 | 273 | 11 | 一级 | 600 | 左 | 墨色 | 室内送风风机的布局优化 | Optimizing the layout of supply fans in a room | Optimierte Anordnung von Zuluftventilatoren im Raum |
| H2（图副标题） | 画布 | 12 | 24.5 | 273 | 14 | 三级 | 400 | 左 | 次要文字 | 一项仿真研究：在 10 × 3 × 2 m 的封闭空间里，用 CFD 算出风速场和温度场，<br>用 LSTM 加快仿真，再用遗传算法搜索送风风机的布局。 | A simulation study of an enclosed 10 × 3 × 2 m room: CFD computes air speed and temperature,<br>an LSTM shortens the simulation, and a genetic algorithm searches for a better fan layout. | Simulationsstudie: In einem geschlossenen Raum (10 × 3 × 2 m) berechnet CFD Strömung und<br>Temperatur, ein LSTM verkürzt die Rechnung, ein genetischer Algorithmus sucht die Anordnung. |
| P1-t（面板标题） | P1 | 18 | 43 | 261 | 11 | 二级 | 600 | 左 | 墨色 | 对象：一个封闭空间，一台送风风机，一块多孔介质 | The setting: an enclosed room, one supply fan, one porous block | Ausgangslage: geschlossener Raum, ein Zuluftventilator, ein poröser Block |
| R-fan | ROOM | 19.5 | 61 | 46 | 6 | 四级 | 500 | 左 | 墨色 | 送风风机 | supply fan | Zuluftventilator |
| R-blk | ROOM | 100.5 | 61 | 63 | 6 | 四级 | 500 | 右 | 墨色 | 多孔介质块 | porous block | poröser Block |
| R-pl | ROOM | 19.5 | 124.5 | 76 | 6 | 四级 | 500 | 左 | 墨色 | 评价平面，离地 0.5 m | evaluation plane, 0.5 m up | Auswerteebene in 0,5 m Höhe |
| R-T0 | ROOM | 100.5 | 124.5 | 63 | 6 | 四级 | 400 | 右 | 次要文字 | 室内初始温度 20 ℃ | room starts at 20 °C | Raum anfangs 20 °C |
| R-10 | ROOM | 68.5 | 117 | 24 | 6 | 四级 | 400 | 中 | 次要文字 | 10 m | 10 m | 10 m |
| R-3 | ROOM | 146 | 116.5 | 12 | 6 | 四级 | 400 | 左 | 次要文字 | 3 m | 3 m | 3 m |
| R-2 | ROOM | 17 | 88.3 | 11 | 6 | 四级 | 400 | 右 | 次要文字 | 2 m | 2 m | 2 m |
| SI-t（阶段标签） | SI | 176 | 58.5 | 100.5 | 8 | 三级 | 600 | 左 | 墨色 | 起始布局 | Starting layout | Startanordnung |
| SI-l1 | SI | 204.5 | 68.5 | 53 | 6 | 四级 | 400 | 左 | 次要文字 | 风机数量 | Fans | Ventilatoren |
| SI-v1 | SI | 257.5 | 68.5 | 20 | 6 | 四级 | 600 | 右 | 墨色 | 1 台 | 1 | 1 |
| SI-l2 | SI | 204.5 | 75.5 | 53 | 6 | 四级 | 400 | 左 | 次要文字 | 中心离地高度 | Center height | Einbauhöhe (Mitte) |
| SI-v2 | SI | 257.5 | 75.5 | 20 | 6 | 四级 | 600 | 右 | 墨色 | 1.3 m | 1.3 m | 1,3 m |
| SI-l3 | SI | 204.5 | 82.5 | 53 | 6 | 四级 | 400 | 左 | 次要文字 | 送风速度 | Supply air speed | Zuluftgeschwindigkeit |
| SI-v3 | SI | 257.5 | 82.5 | 20 | 6 | 四级 | 600 | 右 | 墨色 | 2 m/s | 2 m/s | 2 m/s |
| SI-l4 | SI | 204.5 | 89.5 | 53 | 6 | 四级 | 400 | 左 | 次要文字 | 送风温度 | Supply air temperature | Zulufttemperatur |
| SI-v4 | SI | 257.5 | 89.5 | 20 | 6 | 四级 | 600 | 右 | 墨色 | 40 ℃ | 40 °C | 40 °C |
| ST-t（阶段标签） | ST | 176 | 105.5 | 100.5 | 8 | 三级 | 600 | 左 | 墨色 | 目标 | Goal | Ziel |
| ST-note | ST | 175.5 | 114.5 | 102 | 19 | 四级 | 400 | 左 | 次要文字 | 离地 0.5 m 的平面上，尽可能多的位置<br>同时落在目标温度 23–26 ℃<br>和目标风速范围内 | On the plane 0.5 m above the floor,<br>as many points as possible within<br>23–26 °C and the target air speed range | In 0,5 m Höhe sollen möglichst viele Punkte<br>zugleich bei 23–26 °C und im Zielbereich<br>der Luftgeschwindigkeit liegen |
| P2-t（面板标题） | P2 | 18 | 145 | 261 | 11 | 二级 | 600 | 左 | 墨色 | 方法：CFD 算流场，LSTM 加快仿真，遗传算法找布局 | Method: CFD fields, an LSTM speed‑up, a genetic algorithm for the layout | Methode: CFD‑Simulation, LSTM‑Beschleunigung, genetischer Algorithmus |
| S1-n（编号） | S1 | 19.25 | 161.5 | 5.5 | 6 | 四级 | 600 | 中 | 墨色 | 1 | 1 | 1 |
| S1-t（阶段标签） | S1 | 26.5 | 160.5 | 116 | 8 | 三级 | 600 | 左 | 墨色 | CFD 仿真 | CFD simulation | CFD‑Simulation |
| S1-c1（标签文字） | S1 | 23.5 | 171.5 | 51 | 6.5 | 四级 | 500 | 中 | 墨色 | 连续性方程 | continuity | Kontinuität |
| S1-c2（标签文字） | S1 | 23.5 | 180.7 | 51 | 6.5 | 四级 | 500 | 中 | 墨色 | 动量方程 | momentum | Impuls |
| S1-c3（标签文字） | S1 | 23.5 | 189.9 | 51 | 6.5 | 四级 | 500 | 中 | 墨色 | 能量方程 | energy | Energie |
| S1-c4（标签文字） | S1 | 23.5 | 199.1 | 51 | 6.5 | 四级 | 500 | 中 | 墨色 | k‑epsilon 湍流模型 | k‑epsilon turbulence | k‑Epsilon‑Modell |
| S1-c5（标签文字） | S1 | 23.5 | 208.3 | 51 | 6.5 | 四级 | 500 | 中 | 墨色 | 多孔介质模型 | porous medium | poröses Medium |
| S1-note | S1 | 82 | 199.5 | 60 | 18 | 四级 | 400 | 左 | 次要文字 | 耦合的风速场和温度场，<br>取离地 0.5 m 平面<br>上的数据 | Coupled velocity and<br>temperature fields, taken<br>on the plane at 0.5 m | Geschwindigkeit und<br>Temperatur, gekoppelt;<br>Ebene in 0,5 m Höhe |
| S2-n（编号） | S2 | 19.25 | 232.5 | 5.5 | 6 | 四级 | 600 | 中 | 墨色 | 2 | 2 | 2 |
| S2-t（阶段标签） | S2 | 26.5 | 231.5 | 116 | 8 | 三级 | 600 | 左 | 墨色 | LSTM 加速 | LSTM speed‑up | LSTM‑Beschleunigung |
| S2-a | S2 | 47 | 243.5 | 52 | 6 | 四级 | 500 | 左 | 墨色 | CFD 迭代 | CFD iterations | CFD‑Iterationen |
| S2-b | S2 | 102.5 | 243.5 | 40.5 | 6 | 四级 | 500 | 左 | 墨色 | LSTM 预测 | LSTM prediction | LSTM‑Prognose |
| S2-note | S2 | 47 | 261 | 96 | 24 | 四级 | 400 | 左 | 次要文字 | CFD 迭代的同时训练 LSTM。<br>在监测点上，LSTM 的预测与 CFD<br>足够接近之后，后面的迭代<br>就由 LSTM 的预测来代替 | The LSTM is trained while the CFD iterates.<br>Once its predictions are close enough<br>to CFD at the monitor points, they stand<br>in for the remaining iterations | Das LSTM lernt, während die CFD iteriert.<br>Liegen seine Prognosen an den<br>Monitorpunkten nah genug an der CFD,<br>ersetzen sie die übrigen Iterationen |
| S3-n（编号） | S3 | 158.25 | 161.5 | 5.5 | 6 | 四级 | 600 | 中 | 墨色 | 3 | 3 | 3 |
| S3-t（阶段标签） | S3 | 165.5 | 160.5 | 111 | 8 | 三级 | 600 | 左 | 墨色 | 遗传算法搜索 | Genetic algorithm search | Genetischer Algorithmus |
| S3-h | S3 | 160 | 171 | 116 | 6 | 四级 | 500 | 左 | 墨色 | 要决定的五个量 | Five decision variables | Fünf Größen sind festzulegen |
| S3-c1（标签文字） | S3 | 162.5 | 179 | 31.5 | 6.5 | 四级 | 500 | 中 | 墨色 | 数量 | number | Anzahl |
| S3-c2（标签文字） | S3 | 202.25 | 179 | 31.5 | 6.5 | 四级 | 500 | 中 | 墨色 | 位置 | position | Position |
| S3-c3（标签文字） | S3 | 242 | 179 | 31.5 | 6.5 | 四级 | 500 | 中 | 墨色 | 高度 | height | Höhe |
| S3-c4（标签文字） | S3 | 162.5 | 188 | 51.5 | 6.5 | 四级 | 500 | 中 | 墨色 | 送风速度 | supply air speed | Zuluftgeschwindigkeit |
| S3-c5（标签文字） | S3 | 222 | 188 | 51.5 | 6.5 | 四级 | 500 | 中 | 墨色 | 送风温度 | supply air temperature | Zulufttemperatur |
| B1（方块名） | S3 | 183 | 204 | 76 | 7 | 三级 | 600 | 中 | 墨色 | 候选布局 | Candidate layouts | Kandidaten |
| B1-s（方块副文） | S3 | 183 | 211 | 76 | 6 | 四级 | 400 | 中 | 次要文字 | 由起始布局生成初始种群 | seeded from the starting layout | aus der Startanordnung erzeugt |
| B2（方块名） | S3 | 183 | 229 | 76 | 7 | 三级 | 600 | 中 | 墨色 | 评价 | Evaluation | Bewerten |
| B2-s（方块副文） | S3 | 183 | 236 | 76 | 6 | 四级 | 400 | 中 | 次要文字 | 用适应度函数打分 | scored by a fitness function | mit einer Fitnessfunktion |
| B3（方块名） | S3 | 183 | 254 | 76 | 7 | 三级 | 600 | 中 | 墨色 | 下一代 | Next generation | Nächste Generation |
| B3-s（方块副文） | S3 | 183 | 261 | 76 | 6 | 四级 | 400 | 中 | 次要文字 | 选择、交叉、变异 | selection, crossover, mutation | Selektion, Kreuzung, Mutation |
| S3-note | S3 | 160 | 273 | 116 | 12 | 四级 | 400 | 中 | 次要文字 | 直到评价平面上足够多的位置<br>同时落在目标温度和风速范围内 | Stops once enough of the evaluation plane<br>lies within both target ranges | Ende, sobald genügend Punkte der Ebene<br>in beiden Zielbereichen liegen |
| P3-t（面板标题） | P3 | 18 | 301 | 261 | 11 | 二级 | 600 | 左 | 墨色 | 结果：论文报告的优化布局 | Result: the optimized layout reported in the paper | Ergebnis: die optimierte Anordnung laut Paper |
| BEF-h | BEF | 21 | 319.5 | 118.5 | 7 | 三级 | 600 | 左 | 墨色 | 起始布局 | Starting layout | Startanordnung |
| BEF-v1 | BEF | 25.25 | 357 | 54 | 8.5 | 二级 | 600 | 左 | 墨色 | 1 台 | 1 | 1 |
| BEF-l1 | BEF | 25.25 | 365.5 | 54 | 6 | 四级 | 400 | 左 | 次要文字 | 风机数量 | Fans | Ventilatoren |
| BEF-v2 | BEF | 81.25 | 357 | 54 | 8.5 | 二级 | 600 | 左 | 墨色 | 1.3 m | 1.3 m | 1,3 m |
| BEF-l2 | BEF | 81.25 | 365.5 | 54 | 6 | 四级 | 400 | 左 | 次要文字 | 中心离地高度 | Center height | Einbauhöhe (Mitte) |
| BEF-v3 | BEF | 25.25 | 373 | 54 | 8.5 | 二级 | 600 | 左 | 墨色 | 2 m/s | 2 m/s | 2 m/s |
| BEF-l3 | BEF | 25.25 | 381.5 | 54 | 6 | 四级 | 400 | 左 | 次要文字 | 送风速度 | Supply air speed | Zuluftgeschwindigkeit |
| BEF-v4 | BEF | 81.25 | 373 | 54 | 8.5 | 二级 | 600 | 左 | 墨色 | 40 ℃ | 40 °C | 40 °C |
| BEF-l4 | BEF | 81.25 | 381.5 | 54 | 6 | 四级 | 400 | 左 | 次要文字 | 送风温度 | Supply air temperature | Zulufttemperatur |
| AFT-h | AFT | 157.5 | 319.5 | 63 | 7 | 三级 | 600 | 左 | 墨色 | 优化得到的布局 | Optimized layout | Optimierte Anordnung |
| AFT-n | AFT | 221.5 | 320 | 54.5 | 6 | 四级 | 400 | 右 | 次要文字 | 规格相同，对称布置 | identical and symmetric | baugleich, symmetrisch |
| AFT-v1 | AFT | 161.75 | 357 | 54 | 8.5 | 二级 | 600 | 左 | 墨色 | 2 台 | 2 | 2 |
| AFT-l1 | AFT | 161.75 | 365.5 | 54 | 6 | 四级 | 400 | 左 | 次要文字 | 风机数量 | Fans | Ventilatoren |
| AFT-v2 | AFT | 217.75 | 357 | 54 | 8.5 | 二级 | 600 | 左 | 墨色 | 1.03 m | 1.03 m | 1,03 m |
| AFT-l2 | AFT | 217.75 | 365.5 | 54 | 6 | 四级 | 400 | 左 | 次要文字 | 中心离地高度 | Center height | Einbauhöhe (Mitte) |
| AFT-v3 | AFT | 161.75 | 373 | 54 | 8.5 | 二级 | 600 | 左 | 墨色 | 2.15 m/s | 2.15 m/s | 2,15 m/s |
| AFT-l3 | AFT | 161.75 | 381.5 | 54 | 6 | 四级 | 400 | 左 | 次要文字 | 送风速度 | Supply air speed | Zuluftgeschwindigkeit |
| AFT-v4 | AFT | 217.75 | 373 | 54 | 8.5 | 二级 | 600 | 左 | 墨色 | 33 ℃ | 33 °C | 33 °C |
| AFT-l4 | AFT | 217.75 | 381.5 | 54 | 6 | 四级 | 400 | 左 | 次要文字 | 送风温度 | Supply air temperature | Zulufttemperatur |
| F-flow（图例） | 画布 | 23 | 401.5 | 24 | 6 | 四级 | 400 | 左 | 弱文字 | 主流程 | main flow | Ablauf |
| F-sign（署名） | 画布 | 165 | 401.5 | 120 | 6 | 四级 | 400 | 右 | 弱文字 | Qiming Liu · PCAAI 2025 | Qiming Liu · PCAAI 2025 | Qiming Liu · PCAAI 2025 |

## 连线

路径点依次连成折线，拐角处倒半径 2 的圆角。箭头在最后一个点上。

| 编号 | 样式 | 从 | 到 | 路径点 (x, y) | 备注 |
|---|---|---|---|---|---|
| A12 | 主流程（空心块状箭头） | S1 | S2 | (81.5, 223.7) → (81.5, 230.3) |  |
| A-b12 | 信号（细实线） | B1 | B2 | (221, 219.7) → (221, 226.3) |  |
| A-b23 | 信号（细实线） | B2 | B3 | (221, 244.7) → (221, 251.3) |  |
| A-loop | 信号（细实线） | B3 | B2 | (262.2, 260.5) → (270, 260.5) → (270, 235.5) → (262.2, 235.5) |  |
| A-res | 主流程（空心块状箭头） | BEF | AFT | (145.2, 354) → (151.8, 354) |  |

## 用代码画的图形

下面每一项都用代码画，不交给生图。“位置”是绘图框的左上角和宽高，说明里的局部坐标以这个左上角为原点（除非另有说明）。版面数据 JSON 里每一项都带一段可以直接参考的 SVG 片段。

### D-room

位置：(16.5, 58.5)，150 × 76，放在 ROOM。

封闭空间的立体示意图，全部用代码画。局部坐标以白卡片左上角 (16.5, 58.5) 为原点。空间里的点 (x, y, z)（单位 m：x 沿长度 0–10，y 沿宽度 0–3，z 向上 0–2）按下式投影到局部坐标：X = 28.5 + 10.83x − 5.06y，Y = 31.1 + 1.91x + 4.24y − 11z。按这个顺序画：①地面四边形（z = 0），填页面浅灰 #f5f5f7。②看不见的三条棱（从 (0, 0, 0) 出发，分别到 (10, 0, 0)、(0, 3, 0)、(0, 0, 2)）：主色相第 3 级，线宽 0.35，虚线 1.6/1.2。③多孔介质块的下半截：x 从 2 到 9，y 从 0.5 到 2.5，z 从 0 到 0.5，只画朝前（y = 2.5）和朝右（x = 9）两个面，朝前的面填第 2 级，朝右的面填第 3 级，描边第 4 级 0.35。块的大小只是示意，图上不要标它的尺寸。④评价平面：z = 0.5 的整块四边形，填第 2 级（不透明度 0.5），描边第 4 级 0.35 虚线。⑤多孔介质块的上半截：z 从 0.5 到 0.8，画朝前、朝右和顶面（顶面填第 1 级）。⑥风机：x = 0 那面墙上的一个四边形，y 从 1.25 到 1.75，z 从 1.05 到 1.55（中心离地 1.3 m），填第 4 级，带主色相光晕；一条墨色信号箭头从 (0.3, 1.5, 1.3) 指到 (1.8, 1.5, 1.3)，表示水平送风。⑦看得见的九条棱：第 4 级，线宽 0.5。⑧三条引线（次要灰 0.35 细线，末端一个半径 0.7 的圆点）：局部 (12, 9) 到风机上沿中点 (0, 1.5, 1.55)；局部 (128, 9) 到块顶面上的 (8.5, 1.5, 0.8)；局部 (14, 65.5) 到评价平面前沿上的 (1.2, 3, 0.5)。

### D-mesh

位置：(85, 176.4)，54 × 16.2，放在 MESH。

俯视的计算网格示意，比例 5.4 mm 对应 1 m。局部坐标以 (85, 176.4) 为原点。房间：54 × 16.2 的矩形，填第 1 级，描边第 4 级 0.5。网格：每隔 2.7 一条线，竖线 19 条、横线 5 条，第 3 级，线宽 0.2。多孔介质块：虚线矩形，左上角 (10.8, 2.7)，大小 37.8 × 10.8，填第 2 级（不透明度 0.6），描边第 4 级 0.35 虚线，大小只是示意。风机：左墙中点上一个 2 × 2.7 的第 4 级小矩形，左上角 (−1, 6.75)。不画流线，不画云图，不标监测点。

### D-swap

位置：(47, 251.5)，96 × 6，放在 S2。

一条“迭代”的时间带。局部坐标以 (47, 251.5) 为原点。16 个 4.4 × 4.4 的圆角方块（圆角 0.8），间距 5.9：前 9 个 x = 0、5.9、…，填第 4 级，表示 CFD 迭代；后 7 个再右移 2（x = 55.1、61、…），白底，描边第 4 级 0.45，带主色相光晕，表示由 LSTM 预测。两组之间 x = 53.25 处一条竖直的次要灰虚线，y 从 −9 到 7，表示切换的时刻。

### D-before

位置：(25.25, 329)，110 × 24，放在 BEF。

沿长度方向的侧视图，比例 11 mm 对应 1 m。局部坐标以绘图框左上角为原点。房间：110 × 22 的矩形，左上角 (0, 1)，填第 1 级，描边第 4 级 0.5。多孔介质块（示意）：左上角 (22, 14.2)，大小 77 × 8.8，填第 2 级，描边第 3 级 0.35。评价平面：y = 17.5 的水平虚线（次要灰 0.35），横贯房间。风机一台，在左端墙上，中心离地 1.3 m（y = 8.7）：一个 2.4 × 5.5 的矩形，左上角 (−1.2, 5.95)，填第 4 级；一条墨色信号箭头从 (3, 8.7) 指到 (17, 8.7)。

### D-after

位置：(161.75, 329)，110 × 24，放在 AFT。

沿长度方向的侧视图，比例 11 mm 对应 1 m。局部坐标以绘图框左上角为原点。房间：110 × 22 的矩形，左上角 (0, 1)，填第 1 级，描边第 4 级 0.5。多孔介质块（示意）：左上角 (22, 14.2)，大小 77 × 8.8，填第 2 级，描边第 3 级 0.35。评价平面：y = 17.5 的水平虚线（次要灰 0.35），横贯房间。风机两台，分别在左右两面端墙上，中心离地 1.03 m（y = 11.67）：两个 2.4 × 5.5 的红色矩形，左上角 (−1.2, 8.92) 和 (108.8, 8.92)，带红色发光；两条红色信号箭头水平指向室内，(3, 11.67) 到 (17, 11.67) 和 (107, 11.67) 到 (93, 11.67)。这是全图唯一的红色。两台风机按左右两面端墙对称布置来画。

## 插画素材位

这些位置放生图得到的透明底插画。图片按原比例等比缩放到框内、居中，不裁切、不拉伸。素材没到位时画一个浅灰的占位块。

| 素材 | 内容 | 放在 | x | y | 宽 | 高 |
|---|---|---|---|---|---|---|
| F-01 | 送风风机 | SI | 176.5 | 70.5 | 24 | 24 |
| F-02 | 循环神经网络图标 | S2 | 20.5 | 243.5 | 22 | 22 |
| F-03 | 遗传算法图标 | S3 | 159.5 | 222.5 | 18 | 26 |

## 图例和署名

图例在左下角，基线 y = 404.5：主流程箭头从 x = 12 画到 21；文字见上表的“图例”几行。只列出这张图用到的箭头样式。

署名在右下角，右对齐到 x = 285，按语言给出：简体中文 `Qiming Liu · PCAAI 2025`，English `Qiming Liu · PCAAI 2025`，Deutsch `Qiming Liu · PCAAI 2025`。
