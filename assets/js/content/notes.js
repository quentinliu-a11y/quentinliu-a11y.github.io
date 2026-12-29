// Flaws and fixes: for every project, what went wrong and how to put it right.
// This file is the only copy on the site.
//
// Written by tools/import-notes.mjs from the proof-read texts, one sentence per language.
// To correct a sentence, change it in the proof-read text and import again; do not retype
// it here, the texts contain non-breaking spaces and hyphens that look like ordinary ones.
//
//   id     the proofreaders' name for the pair; not shown
//   flaw   what was wrong          fix   what to do about it

export const NOTES = {
  "unicycle": [
    {
      id: "U1",
      flaw: {
        zh: "姿态解算把弧度制的陀螺角速度直接加到了度制的角度上，零偏标定也没读传感器，姿态角几乎只靠加速度计。",
        en: "The attitude estimate adds a rad/s gyro rate to an angle in degrees, and bias calibration never reads the sensor, so the angle rests almost entirely on the accelerometer.",
        de: "Die Lageschätzung addiert Gyro‑Drehraten im Bogenmaß direkt zu Winkeln in Grad; der Offsetabgleich liest den Sensor nicht aus. Die Lagewinkel kommen so fast nur vom Beschleunigungssensor.",
      },
      fix: {
        zh: "把陀螺读数换算成度每秒并标定零偏，滤波放回定时中断，再重新整定各环。",
        en: "Convert the gyro reading to °/s, calibrate the bias, move the filter back into the timer interrupt, then retune every loop.",
        de: "Gyroskopwerte in Grad pro Sekunde umrechnen und den Offset abgleichen, das Filter zurück in den Timerinterrupt legen und anschließend alle Regler neu einstellen.",
      },
    },
    {
      id: "U2",
      flaw: {
        zh: "路径回放没有终点，走完最后一个航点后车不停，继续朝没有记录过的航点走；航向到达的判据也只判了单侧。",
        en: "Route repeat has no end: past the last waypoint the unicycle does not stop but heads for waypoints never recorded. The heading‑reached test is also one‑sided.",
        de: "Das Nachfahren hat kein Ende: Nach dem letzten Wegpunkt hält das Einrad nicht an, sondern fährt nie aufgezeichnete Wegpunkte an. Ob der Kurs erreicht ist, wird zudem nur einseitig geprüft.",
      },
      fix: {
        zh: "走完最后一个航点就停车；航向判据改为比较实际航向与目标之差的绝对值。",
        en: "Stop after the last waypoint, and test the absolute difference between the actual and target headings.",
        de: "Nach dem letzten Wegpunkt anhalten; beim Kurs den Betrag der Differenz zwischen Ist‑ und Sollkurs prüfen.",
      },
    },
    {
      id: "U3",
      flaw: {
        zh: "固件里没有遥控失联保护：信号中断后，车会一直执行最后收到的指令。",
        en: "The firmware has no link‑loss failsafe: if the remote signal drops, the unicycle keeps executing the last command received.",
        de: "Der Firmware fehlt eine Absicherung gegen den Ausfall der Fernsteuerung: Bricht das Signal ab, führt das Einrad den zuletzt empfangenen Befehl unbegrenzt weiter aus.",
      },
      fix: {
        zh: "连续 300 ms 收不到有效指令，就清零指令并停车。",
        en: "After 300 ms without a valid command, zero the command and stop.",
        de: "Nach 300 ms ohne gültigen Befehl die Befehle auf null setzen und anhalten.",
      },
    },
    {
      id: "U4",
      flaw: {
        zh: "两只飞轮的转速环只有一路起作用，另一路的反馈量从未赋值。",
        en: "Of the two flywheel speed loops, only one does anything; the other’s feedback variable is never assigned.",
        de: "Von den beiden Drehzahlreglern der Schwungräder wirkt nur einer; dem anderen wird nie ein Istwert zugewiesen.",
      },
      fix: {
        zh: "两路转速都滤波后接入闭环，补上漏设的积分限幅，再重新整定。",
        en: "Filter both speeds and close both loops, set the integral limit that was left out, then retune.",
        de: "Beide Drehzahlen filtern und zurückführen, die vergessene Begrenzung des I‑Anteils setzen und danach neu einstellen.",
      },
    },
    {
      id: "U5",
      flaw: {
        zh: "最终版本只靠编码器里程和陀螺航向推算位置，误差会随路程累积；开发过的卫星定位没有启用。",
        en: "The final version dead‑reckons from encoder odometry and gyro heading alone, so error builds up with distance; the GNSS positioning that was developed is not enabled.",
        de: "Die Endversion schätzt die Position allein aus Odometrie und Gyro‑Kurs, sodass der Fehler mit der Strecke wächst; die bereits entwickelte Satellitenortung ist nicht aktiviert.",
      },
      fix: {
        zh: "把卫星定位接回来，与里程和航向融合，修正长距离的漂移。",
        en: "Bring GNSS back in and fuse it with odometry and heading to correct drift over long distances.",
        de: "Die Satellitenortung wieder einbinden und mit Odometrie und Kurs fusionieren, um die Drift auf langen Strecken zu korrigieren.",
      },
    },
  ],
  "mcm-2024": [
    {
      id: "M1",
      flaw: {
        zh: "装备选型对不上：摘要报 450.89 美元，表中四件合计 564.56 美元，超出自设的 500 美元预算。",
        en: "The gear selection result does not add up: the summary reports $450.89, but the four items in the table total $564.56, over the paper’s own $500 budget.",
        de: "Für die Ausrüstung nennt die Zusammenfassung 450,89 US‑Dollar; die vier Geräte der Tabelle kosten zusammen aber 564,56 US‑Dollar, mehr als das selbst gesetzte Budget von 500 US‑Dollar.",
      },
      fix: {
        zh: "把质量约束写清楚，对全部 81 种组合直接枚举，让摘要、公式和表格用同一组结果。",
        en: "State the quality constraint clearly, enumerate all 81 combinations directly, and have the summary, the formula and the table use the same result.",
        de: "Die Nebenbedingung für die Qualität eindeutig formulieren, alle 81 Kombinationen direkt durchrechnen und in Zusammenfassung, Formeln und Tabelle dasselbe Ergebnis verwenden.",
      },
    },
    {
      id: "M2",
      flaw: {
        zh: "定位模型用 GPS 修正潜水器在水下的位置，而水下收不到 GPS 信号。",
        en: "The location model corrects the submersible’s underwater position with GPS, but GPS signals do not reach underwater.",
        de: "Das Ortungsmodell korrigiert die Unterwasserposition des Tauchboots mit GPS, doch unter Wasser ist kein GPS‑Signal zu empfangen.",
      },
      fix: {
        zh: "水平位置改用母船的水声定位，加上潜水器自带的多普勒计程仪；深度用压力计，GPS 只留给母船。",
        en: "Get horizontal position from host‑ship acoustic positioning plus the submersible’s own Doppler velocity log, and depth from a pressure sensor; leave GPS to the host ship.",
        de: "Die horizontale Position akustisch vom Mutterschiff aus orten, ergänzt um ein Doppler‑Log an Bord des Tauchboots; die Tiefe per Drucksensor messen, GPS nur dem Mutterschiff lassen.",
      },
    },
    {
      id: "M3",
      flaw: {
        zh: "搜索概率表里的数值对应参数 k = 0.5，正文和表中的 k 列写的却都是 1。",
        en: "The values in the detection probability table correspond to k = 0.5, yet the text and the table’s k column both say 1.",
        de: "Die Werte in der Tabelle der Fundwahrscheinlichkeit passen zu k = 0,5; im Text und in der Tabelle selbst steht dagegen k = 1.",
      },
      fix: {
        zh: "把 k 统一改成与表中数值相符的 0.5，并写清楚各参数的含义和单位。",
        en: "Set k to 0.5 throughout, the value the table entries match, and state what each parameter means and its units.",
        de: "Für k überall den Wert 0,5 angeben, der zu den Tabellenwerten passt, und Bedeutung und Einheit aller Parameter nennen.",
      },
    },
    {
      id: "M4",
      flaw: {
        zh: "有几处公式写错：浮力被加到了水平分量上，二维正态分布的密度少了负号。",
        en: "A few formulas are miswritten: buoyancy is added to a horizontal component, and the bivariate normal density lacks its minus sign.",
        de: "Einige Formeln sind falsch notiert: Der Auftrieb ist zur horizontalen Komponente addiert, und in der Dichte der zweidimensionalen Normalverteilung fehlt das Minuszeichen.",
      },
      fix: {
        zh: "浮力移到竖直分量，补上负号，并对照程序确认计算用的是正确形式。",
        en: "Move buoyancy to the vertical component, restore the minus sign, and confirm from the code that the correct forms were computed.",
        de: "Den Auftrieb in die vertikale Komponente verschieben, das Minuszeichen ergänzen und am Programm prüfen, dass mit der richtigen Form gerechnet wurde.",
      },
    },
  ],
  "mcm-2025": [
    {
      id: "T1",
      flaw: {
        zh: "灵敏度数字对不上：同一项摘要写 0.56，正文写 0.33；另一处正文写 0.42 和 0.41，图上都约 0.45。",
        en: "Sensitivity values disagree: one factor is 0.56 in the summary but 0.33 in the text; elsewhere the text gives 0.42 and 0.41 where the figure shows about 0.45 for both.",
        de: "Die Sensitivitätswerte passen nicht zusammen: Für dieselbe Größe steht in der Zusammenfassung 0,56, im Text 0,33; an anderer Stelle im Text 0,42 und 0,41, in der Abbildung beide etwa 0,45.",
      },
      fix: {
        zh: "以计算结果为准统一各处，并写明灵敏度指数的定义和扰动幅度。",
        en: "Align every place with the computed results, and define the sensitivity index and the perturbation size.",
        de: "Alle Stellen an die berechneten Werte angleichen und angeben, wie der Sensitivitätsindex definiert ist und wie stark variiert wurde.",
      },
    },
    {
      id: "T2",
      flaw: {
        zh: "预测模型的 MAE 0.021 与 MSE 0.037 不能同时成立：输出在 0 到 1 之间，MSE 不会大于 MAE。",
        en: "The MAE of 0.021 and MSE of 0.037 reported for the prediction model cannot both hold: with outputs between 0 and 1, MSE cannot exceed MAE.",
        de: "Die für das Prognosemodell genannten Werte MAE 0,021 und MSE 0,037 können nicht beide stimmen: Liegt die Ausgabe zwischen 0 und 1, kann der MSE nicht größer sein als der MAE.",
      },
      fix: {
        zh: "回到代码确认两个指标各自的算法，并写明对比的基线方法。",
        en: "Go back to the code to confirm how each metric is computed, and name the baseline method it was compared with.",
        de: "Im Code nachprüfen, wie beide Kennzahlen berechnet werden, und angeben, mit welchem Referenzverfahren verglichen wurde.",
      },
    },
    {
      id: "T3",
      flaw: {
        zh: "推广到其他地区的两节留有复制粘贴的痕迹：结论段放错了章节，一张图的图内标题和图注写的不是同一个地方。",
        en: "The two sections on other places show copy‑paste leftovers: a conclusion sits in the wrong section, and one figure’s in‑plot title and caption name different places.",
        de: "Die zwei Abschnitte zu weiteren Orten zeigen Copy‑Paste‑Spuren: Ein Schlussabsatz steht im falschen Abschnitt; in einer Abbildung nennen Diagrammtitel und Bildunterschrift verschiedene Orte.",
      },
      fix: {
        zh: "结论段移回对应章节，图、图注和符号说明逐一对齐。",
        en: "Move the paragraph back to its own section, and make each figure, caption and symbol definition agree.",
        de: "Den Schlussabsatz in seinen Abschnitt verschieben und Abbildung, Bildunterschrift und Symbolerklärung Stück für Stück abgleichen.",
      },
    },
    {
      id: "T4",
      flaw: {
        zh: "几个目标函数把碳排放、收入、岗位数和评分直接加权相加，文中没有交代如何归一化。",
        en: "Several objective functions add weighted carbon emissions, revenue, job counts and scores directly, and the paper never says how they are normalized.",
        de: "Mehrere Zielfunktionen addieren CO2‑Ausstoß, Einnahmen, Zahl der Arbeitsplätze und Bewertungspunkte direkt mit Gewichten; wie normiert wird, sagt der Text nicht.",
      },
      fix: {
        zh: "写明归一化方法，负向指标取反后再加权；预算约束里只保留金额。",
        en: "State the normalization, negate lower‑is‑better indicators before weighting, and keep only monetary amounts in the budget constraint.",
        de: "Das Normierungsverfahren angeben und negativ gerichtete Kennzahlen vor der Gewichtung umkehren; in der Budgetbedingung nur Geldbeträge belassen.",
      },
    },
  ],
  "cumcm-2024": [
    {
      id: "C1",
      flaw: {
        zh: "速度模型假设各点绕中心的角速度相等，得出“越靠后越快”，龙尾达 1.89 m/s，与板凳是刚性连杆不符。",
        en: "The speed model assumes one angular velocity about the center for every point, so speed grows toward the back and the tail hits 1.89 m/s, at odds with rigid‑link benches.",
        de: "Im Geschwindigkeitsmodell haben alle Punkte dieselbe Winkelgeschwindigkeit um die Mitte. So wird der Drache nach hinten schneller, am Schwanzende 1,89 m/s; zu starren Bänken passt das nicht.",
      },
      fix: {
        zh: "改用刚性约束递推：相邻把手的速度沿连线方向的投影相等；重算后 300 s 时龙尾约 1.0 m/s。",
        en: "Recurse with the rigid‑link constraint: adjacent handles have equal velocity components along the line joining them. That puts the tail at about 1.0 m/s at 300 s.",
        de: "Rekursiv mit der Starrheitsbedingung rechnen: Benachbarte Griffe sind entlang ihrer Verbindungslinie gleich schnell. Neu gerechnet ergibt das am Schwanzende bei 300 s etwa 1,0 m/s.",
      },
    },
    {
      id: "C2",
      flaw: {
        zh: "龙头位置相当于步长 1 s 的显式欧拉积分，60 s 后坐标偏差 0.04 到 0.28 m，表中六位小数至多一位可信。",
        en: "The head position is in effect integrated by explicit Euler at a 1 s step. After 60 s it is off by 0.04 to 0.28 m, so at most one of the table’s six decimals is reliable.",
        de: "Die Kopfposition entspricht explizitem Euler mit 1 s Schrittweite. Ab 60 s weichen die Koordinaten um 0,04 bis 0,28 m ab; von den sechs Nachkommastellen der Tabelle stimmt höchstens eine.",
      },
      fix: {
        zh: "螺线弧长有解析表达式，可以直接由弧长解出龙头的极角，不必数值积分。",
        en: "The spiral’s arc length has a closed form, so the head’s polar angle can be solved for from arc length directly, without numerical integration.",
        de: "Für die Bogenlänge der Spirale gibt es einen geschlossenen Ausdruck. Daraus lässt sich der Polarwinkel des Kopfs direkt bestimmen, ohne numerische Integration.",
      },
    },
    {
      id: "C3",
      flaw: {
        zh: "调头曲线报的 13.74 m 不是优化出的最短值：按文中约束，切点在调头空间边界上时解唯一，长 13.62 m。",
        en: "The reported 13.74 m turnaround curve is no optimized minimum: with tangent points on the turnaround‑area boundary, the paper’s constraints give one solution, 13.62 m.",
        de: "Die 13,74 m der Wendekurve sind kein optimiertes Minimum: Liegen die Berührpunkte auf dem Rand der Wendefläche, ist die Lösung mit den Nebenbedingungen des Papers eindeutig und 13,62 m lang.",
      },
      fix: {
        zh: "由相切条件解析求解；若要更短，需要把切点移进调头空间内部，并补上碰撞约束。",
        en: "Solve it analytically from the tangency conditions. A shorter curve would need the tangent points moved inside the turnaround area, plus a collision constraint.",
        de: "Die Kurve analytisch aus den Berührbedingungen bestimmen. Soll sie kürzer werden, müssen die Berührpunkte ins Innere der Wendefläche rücken, und eine Kollisionsbedingung muss hinzukommen.",
      },
    },
    {
      id: "C4",
      flaw: {
        zh: "碰撞检测公式抄写有误：板凳半宽写成 0.075 m，应为 0.15 m；点到两条短边的距离少了绝对值。",
        en: "The paper’s collision formulas are mistranscribed: bench half‑width is given as 0.075 m, not 0.15 m, and a point’s distances to the two short edges lack absolute values.",
        de: "Die Formeln zur Kollisionserkennung sind im Paper falsch abgeschrieben: Als halbe Bankbreite steht dort 0,075 m statt 0,15 m, und beim Abstand zu den beiden kurzen Seiten fehlt der Betrag.",
      },
      fix: {
        zh: "更正公式，并按龙头和龙身不同的板凳长度分别计算。",
        en: "Correct the formulas, and handle the head bench and the body benches separately, each with its own length.",
        de: "Die Formeln berichtigen und Kopf und Körper getrennt mit ihrer jeweiligen Banklänge rechnen.",
      },
    },
  ],
  "pcaai-2025": [
    {
      id: "P1",
      flaw: {
        zh: "目标风速范围前后不一：设定目标的两处写 0.3 到 1 m/s，达标率和终止条件两处写 0 到 0.3 m/s，两者不重叠。",
        en: "The target air speed range is inconsistent: set twice as 0.3 to 1 m/s, but 0 to 0.3 m/s for the in‑range share and the stopping criterion. The two do not overlap.",
        de: "Der Zielbereich der Luftgeschwindigkeit wechselt: als Zielvorgabe zweimal 0,3 bis 1 m/s, beim erreichten Anteil und im Abbruchkriterium 0 bis 0,3 m/s. Die Bereiche überlappen sich nicht.",
      },
      fix: {
        zh: "全文统一成实际计算所用的范围，并按它重新核对达标率。",
        en: "Use the range the computation actually used throughout, and recheck the in‑range shares against it.",
        de: "Im gesamten Text den Bereich verwenden, mit dem tatsächlich gerechnet wurde, und den erreichten Anteil damit neu prüfen.",
      },
    },
    {
      id: "P2",
      flaw: {
        zh: "题目写“自适应遗传算法”，正文却没给适应度函数和编码方式，自适应规则只有一张参数起止值表，也没与标准遗传算法对比。",
        en: "The title says “adaptive genetic algorithm”, but the body gives no fitness function, encoding or standard‑GA comparison; the adaptive rule is only a table of start and end values.",
        de: "Der Titel sagt „adaptiv“, doch Fitnessfunktion, Kodierung und Vergleich mit dem herkömmlichen genetischen Algorithmus fehlen; zur Adaption gibt es nur eine Tabelle mit Start‑ und Endwerten.",
      },
      fix: {
        zh: "补上适应度函数、编码方式和自适应公式，并增加与标准遗传算法的对照实验。",
        en: "Add the fitness function, the encoding and the adaptation formulas, and run a comparison experiment against a standard genetic algorithm.",
        de: "Fitnessfunktion, Kodierung und Adaptionsformeln ergänzen und eine Vergleichsrechnung mit dem herkömmlichen genetischen Algorithmus hinzufügen.",
      },
    },
    {
      id: "P3",
      flaw: {
        zh: "结论称 LSTM 让结果更准确；但它是用 CFD 数据训练的替代模型，精度以 CFD 为上限，只能更快。",
        en: "The conclusion says the LSTM makes results more accurate. But it is a surrogate trained on CFD data: its accuracy is capped by the CFD, and all it can add is speed.",
        de: "Laut Fazit macht das LSTM die Ergebnisse genauer. Es ist aber ein mit CFD‑Daten trainiertes Ersatzmodell: Seine Genauigkeit ist durch die CFD nach oben begrenzt; es kann nur schneller sein.",
      },
      fix: {
        zh: "改为报告节省的计算时间，以及各监测点上 LSTM 与 CFD 的偏差。",
        en: "Report instead the computation time saved and the deviation between LSTM and CFD at each monitor point.",
        de: "Stattdessen die eingesparte Rechenzeit angeben sowie die Abweichung zwischen LSTM und CFD an den einzelnen Monitorpunkten.",
      },
    },
    {
      id: "P4",
      flaw: {
        zh: "监测点坐标有误：A、B 两点坐标相同，C、D 两点落在 3 m 宽的空间之外。",
        en: "The monitor point coordinates are wrong: A and B have identical coordinates, and C and D fall outside the 3 m wide room.",
        de: "Die Koordinaten der Monitorpunkte sind fehlerhaft: A und B haben dieselben Koordinaten, C und D liegen außerhalb des 3 m breiten Raums.",
      },
      fix: {
        zh: "按图重新核对四个监测点的坐标，并写明坐标原点的位置。",
        en: "Recheck all four monitor points against the figure, and state where the coordinate origin is.",
        de: "Die Koordinaten der vier Monitorpunkte anhand der Abbildung neu prüfen und angeben, wo der Koordinatenursprung liegt.",
      },
    },
  ],
};
