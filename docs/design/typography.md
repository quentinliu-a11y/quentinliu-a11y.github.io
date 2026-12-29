# Qiming Liu 个人主页 · 字体规范

本文件定字体：用哪几款、各用在哪里、文件怎么裁、怎么加载、授权上要做什么。
它取代《视觉规范》（`visual-spec.md`）里这几处关于字体的内容，其余不动：

- §2 的 `--font-ui`、`--font-name` 两个变量；
- §4“界面与正文字体”整节，以及“HELLO 和名字”表格里“现阶段占位”“占位字号”“图片位的高度”三行的数值；
- §4 里“中文不加载网络字体”这条决定（现在中文要加载两款裁剪过的字体）。

两处图片位的机制（以后可以整体换成图片）不变。

文中的数字，除了标明“估算”或“没有实测”的，都是在真实页面上量出来的：无界面 Chromium，Windows，1 倍屏和 2 倍屏。体积的单位 KB 指 1024 字节，都是 woff2 文件的大小。

---

## 1. 结论

| 用途 | 字体 | 字重 | 仓库里的文件（建议名） | 体积 |
|---|---|---|---|---|
| 拉丁文字的界面、正文、图上文字（三种语言都用） | IBM Plex Sans | 400–600（可变） | `assets/fonts/site-sans-latin.woff2` | 21.6 KB |
| 开场 HELLO | Cormorant Garamond | 300 | 内联在样式表里（4 个字形） | 1.3 KB |
| 名字 Qiming Liu | Cormorant Garamond | 500 | 内联在样式表里（8 个字形） | 1.7 KB |
| 英文、德文的首页提问和“敬请期待”标题 | Cormorant Garamond | 300 | `assets/fonts/site-display-latin-300.woff2` | 15.0 KB |
| 中文标题、中文界面、中文图上文字 | 思源黑体（Noto Sans SC） | 400–600（可变） | `assets/fonts/site-hei.woff2` | 129.8 KB |
| 语言切换里的“中文”两个字 | 同上 | 同上 | `assets/fonts/site-hei-label.woff2` | 1.2 KB |
| 中文内容 | 思源宋体（Noto Serif SC） | 500 | `assets/fonts/site-song-500.woff2` | 103.6 KB |

四款字体都是 SIL OFL 1.1，可以商用、可以裁剪、可以随公开仓库分发。义务见 §9。

每种页面实际下载的字体（实测）：

| 页面 | 下载 | 合计 |
|---|---|---|
| 英文、德文的任何页面 | 拉丁无衬线、展示衬线、“中文”两个字 | 37.8 KB，另有内联的 3.0 KB |
| 中文首页 | 拉丁无衬线、黑体、“中文”两个字 | 152.6 KB，另有内联的 3.0 KB |
| 中文的工程师页、“敬请期待”页 | 再加宋体 | 256.2 KB，另有内联的 3.0 KB |

现在每个页面的字体都是 72.7 KB（Inter 49.1、Cormorant Garamond 23.6），中文用系统字体。改完后英文、德文页面降到约 41 KB，中文页面升到约 156 KB 和 259 KB。

中文页面离“首屏字体 300 KB 以内”还有约 40 KB 余量。每多用一个新汉字，黑体约多 0.23 KB，宋体约多 0.20 KB。

### 需要业主确认的三件事

这三件都已经按下面的“默认”写进本规范，程序员可以直接照做；业主不同意时各改一处即可，改法写在对应小节。

1. **图上的说明文字用黑体，不用宋体**（对“内容用宋体”的例外，§4.3）。
2. **留言正文在没有像样的系统宋体的设备上用系统黑体**（同一条规则的第二个例外，§6.3）。
3. **HELLO 用衬线体，英文、德文的首页提问也用衬线体**（§3.1、§3.3）。这与《视觉规范》§4 的两句话冲突：那里把 HELLO 定为无衬线字体的占位，并且规定占位字体不得用在别处。

---

## 2. 为什么是这几款

### 2.1 拉丁无衬线：IBM Plex Sans

- 图上文字的宽度（这是硬约束）：全部 843 条图上文字（每种语言 281 条），换成 IBM Plex Sans 后的宽度除以现在 Inter 的宽度，中位数是英文 0.955、德文 0.956、中文 1.000；第 95 百分位约 1.02；比现在宽的有 51 条（中文 18、英文 16、德文 17），都是数字多的短文字。最大比值 1.43，是单独一个数字“1”。
- 原因：IBM Plex Sans 的数字是等宽的，每个 0.6em，“1”比 Inter 的宽；字母比 Inter 窄。
- 用仓库自带的图纸检查（`tools/figure-check.html`）跑 15 张图：出框 0，重叠 0，超过 94% 的 0。占框最满的一条是 0.933（现在是 0.940），超过 0.90 的有 2 条。**15 张图不需要改版式。**
- 数字等宽，所以图上表格里的数字、计数“1 / 5”不需要 `tabular-nums` 也对得齐。这款字体没有 `tnum` 特性，样式里现有的 `font-variant-numeric: tabular-nums` 留着无害。
- 图纸缩到 504px 宽（1440 × 900 窗口）时，四级字是 7.6px。IBM Plex Sans 在这个大小下与 Inter、Geist 一样能认。
- 它自带不换行连字符（U+2011）、软连字符、零宽空格。**现在的 Inter 子集缺 U+2011**，标题和图上的这个连字符现在是从系统中文字体里借的；换字体后这个问题一并消失。

### 2.2 展示衬线：Cormorant Garamond

名字已经在用。300 字重在 72px 以上很好看，细线在 HELLO 的各个尺寸下都完整；30px 的名字用 300 在 1 倍屏上发虚，所以名字用 500。大写字母高在 300 到 600 各字重下都是字号的 0.625 倍。

### 2.3 中文黑体：思源黑体，没有选 IBM Plex Sans SC

IBM Plex Sans SC 确实存在：IBM 官方仓库里有 8 个字重的静态文件（Thin、ExtraLight、Light、Regular、Text、Medium、SemiBold、Bold），每个约 8.4 MB，没有可变字体，OFL 1.1，保留字体名“Plex”。标题大小下它和思源黑体几乎看不出区别。没有选它的原因：

- 图上有 63 条 500 字重的文字。IBM Plex Sans SC 每个字重是一个文件，裁完每个约 61 KB；400 加 600 两个文件 123.9 KB，500 会被浏览器换成 400。要 500 就得第三个文件，共约 185 KB。思源黑体一个可变文件 129.8 KB，400 到 600 之间的字重都有。
- 它保留了字体名，裁剪后必须改内部名称；思源黑体的名字里不含保留名。
- 思源黑体和思源宋体是成对设计的，字面大小和重心一致，标题和内容放在一起最稳。

如果以后只用 400 和 600 两个字重，IBM Plex Sans SC 可以直接替换，体积相当。

### 2.4 中文宋体：思源宋体，500

- 没有别的选择：开源、可裁剪、可分发、质量够用的简体宋体只有这一款。
- 用 500 不用 400：屏幕上 400 偏淡。15 到 16px 下 500 最合适，600 已经像加粗。
- 宋体的横画很细，而且**加粗不会让横画变粗**：实测 400 到 700 各字重的横画都是字号的 0.029 到 0.033 倍，变粗的只有竖画。对比：思源黑体 400 的横画是 0.066 倍。这决定了宋体能用到多小，见 §4.3。

### 2.5 没有选的

| 字体 | 原因 |
|---|---|
| Inter（现状） | 没有问题，只是业主更喜欢 IBM Plex Sans 的样子。保留为退路：把子集补全即可。 |
| Geist | 备选方案，见 §10。 |
| Mona Sans | 一条德文图上文字超过 94%；保留字体名“Mona”。 |
| Host Grotesk、Hanken Grotesk、Uncut Sans | 图上小字不如 Inter、IBM Plex Sans 清楚；个别数字比现在宽 30% 到 55%。 |
| Overused Grotesk | 比 Inter 窄 9%，图上文字会显得稀。 |
| Schibsted Grotesk | 可用，没有明显优点。 |
| Instrument Sans | 缺 ±、µ 等站上要用的符号。 |
| Instrument Serif、Playfair、Bodoni Moda、Newsreader、Fraunces、Italiana | 用作名字都不如 Cormorant Garamond 合适；后两款过于装饰。 |
| 未来荧黑（Glow Sans SC） | 每个字重裁完约 190 KB；下载到的压缩包里没有授权文件。 |
| 霞鹜文楷（LXGW WenKai） | 楷体，与页面风格不合。 |
| IBM Plex Mono | 站上没有需要等宽字体的地方，不加。 |

---

## 3. 拉丁文字怎么用

### 3.1 开场 HELLO

| | 现在 | 改为 |
|---|---|---|
| 字体 | Inter 600 | Cormorant Garamond 300 |
| 字距 | -0.01em | +0.04em（最后一个字母后面的字距用 `margin-right: -.04em` 抵掉） |
| 字号 | `clamp(64px, 12vw, 168px)` | `clamp(75px, 14vw, 196px)` |
| 图片位的高度（大写字母高） | 字号 × 0.74 | 字号 × 0.625，即 `clamp(47px, 8.75vw, 122.5px)`，与现在几乎一样 |
| 宽度 | 字号 × 3.17 | 字号 × 3.28：196px 时 642px，75px 时 246px（390 宽的手机上占 63%，320 宽的占 77%） |
| `brand.js` 里的 `capRatio` | 0.727 | **0.625** |

字号放大是为了让大写字母高保持不变：这款字体的大写字母比 Inter 矮。

```css
.hello { font-size: clamp(75px, 14vw, 196px); }
.hello-slot { display: block; height: .625em; font: 300 1em / .625 "Site Hello", "Times New Roman", serif;
              letter-spacing: .04em; margin-right: -.04em; white-space: nowrap; }
```

`.hello-slot` 的 `height` 和 `line-height` 必须等于 `capRatio`，三处一起改。

业主不同意衬线 HELLO 时：改用 IBM Plex Sans 500，字距 -0.01em，字号不动，`capRatio` 0.698，`.hello-slot` 的高度和行高 `.698em`，子集 0.9 KB。600 太重，不建议。

### 3.2 名字 Qiming Liu

不变：Cormorant Garamond 500，30px，手机 26px。实测宽度 137.4px 和 119.1px（与现在相同）。`brand.js` 里的 `capRatio` 从 0.63 改成实测值 **0.625**。

墨迹范围（除以字号）：大写字母顶端 0.625，Q 顶端 0.636，g 底端 -0.281，Q 的尾巴 -0.188。

### 3.3 首页提问和“敬请期待”（英文、德文）

```css
:is(.q, .soon h1):not(:lang(zh-CN)) {
  font-family: var(--font-display); font-weight: 300;
  font-size: calc(var(--fs-display) * 1.2);   /* 41px 到 86.4px */
  letter-spacing: -.01em; line-height: 1.02; max-width: 14em;
}
```

- 乘 1.2 是因为这款字体的小写字母矮（字号的 0.386 倍，IBM Plex Sans 是 0.516 倍），同字号下显得小。
- `max-width: 14em` 让英文提问在 1280 到 1920 宽的窗口里都排成两行；德文提问一行。手机上英文三行、德文两行，行数与现在相同。
- 中文的这两处用黑体，见 §4.1。

业主不同意时：删掉这条规则，这两处回到 IBM Plex Sans 600，字距 -0.02em；`site-display-latin-300.woff2` 不再需要。

### 3.4 其余

| 位置 | 字体 | 字号、行高 | 字距 |
|---|---|---|---|
| 首页两个选项、项目标题（英文、德文） | IBM Plex Sans 600 | 不变 | 从 -0.02em 改为 **-0.01em** |
| 项目简介、事实条目、“不足与改进”的句子（英文、德文） | IBM Plex Sans 400 | 不变 | 0 |
| 顶栏、语言切换、链接、抽屉旁的项目名、手机把手条 | IBM Plex Sans 400、500、600 | 不变 | 0 |
| 图上文字（三种语言里的拉丁字母和数字） | IBM Plex Sans 400、500、600 | 不变：36、27、22.4、18 | 不变：-0.01em，中文 0 |

项目标题不用衬线体：27px 下 300 太淡，500 又会让最长的德文标题多折一行。

行数（实测 1366、1440、1920 宽的桌面窗口，820 宽的平板，390 宽的手机）：标题行数与现在相同或少一行，没有出现横向滚动；抽屉旁的项目名最宽 143px，上限是 156px。

---

## 4. 中文：标题用黑体，内容用宋体

### 4.1 哪些算标题（黑体）

| 位置 | 字重 |
|---|---|
| 首页提问、“敬请期待” | **400**（现在是 600） |
| 首页两个选项 | 600 |
| 项目标题 | 600 |
| 图标题（一级）、面板标题（二级）、阶段标签和方块名（三级）、编号（四级） | 600 |
| “不足与改进”这一页的标题，以及“不足”“改进”两个栏头 | 600 |
| 演示视频页上每段视频的名称（“室内测试”“室外测试 1”） | 500，不变 |

首页提问改成 400：英文、德文的提问是细的衬线体，中文用 600 的黑体会比另外两种语言重得多；72px 的黑体 400 足够醒目。不同意时删掉这一条即可，回到 600。

### 4.2 哪些算内容（宋体 500）

- 项目简介
- 事实条目（年份、方法、器件那三行）
- “敬请期待”下面那句话
- “不足与改进”的每一句
- 留言正文（用系统字体，见 §6.3）

演示视频的名称是几个字的名称，不是句子，算标题。以后如果给视频加成句的说明，那是内容，用宋体。

宋体内容的字号不要小于 13px。实测：16、15、14.4px 读起来没有问题；13px 可读但偏淡；12.1px 及以下，横画不到 0.35 个屏幕像素，“一”这样的字在 1 倍屏上只剩一道淡痕。

对“不足与改进”那一页的影响：它在画布上是 34 个单位，1440 × 900 的窗口里是 14.4px，1366 × 768 是 13.0px，1280 × 720 是 12.1px。《视觉规范》§7.10 写“1366 宽：中文直接读”，换成宋体后 1366 仍然成立但已经到了下限，1280 宽需要点开读。2 倍屏上没有这个问题。这一页已经在真实页面上按本规范排过：1440 × 900 和 1366 × 768 的窗口里能直接读，“一”字偏淡；手机上是 15px，没有问题。

### 4.3 例外：图上的说明文字用黑体 400

图上 400 字重的文字有 105 条：5 条图副标题（三级，22.4 个单位）和 100 条方块副文、图例、署名（四级，18 个单位）。按“内容用宋体”它们该用宋体。实测结果：

| | 1440 × 900 窗口里的大小 | 宋体的横画 | 黑体 400 的横画 |
|---|---|---|---|
| 三级 | 9.5px | 0.28 个屏幕像素 | 0.63 |
| 四级 | 7.6px | 0.22 个屏幕像素 | 0.50 |

- 1 倍屏上，四级的宋体笔画糊成一片，“一只行进轮”里的“一”看不见；黑体同样大小还能认。
- 换粗的宋体没有用：600、700 只加粗竖画，横画还是 0.22 个像素。
- 加大字号做不到：图上只有四级字号，文字已经贴着 94% 的上限排。
- 2 倍屏上宋体 500 清楚，也好看。

所以默认是：**图上所有文字用黑体**，400 字重的那 105 条也是。这是对业主规则的例外。

业主坚持图上也用宋体时，改法和代价：

```css
.fig:lang(zh-CN) .fig-t.w4 { font-family: var(--font-text); font-weight: 500; }
```

- 版式不用动：实测 15 张图出框 0、重叠 0、超过 94% 的 0；这 105 条里有 27 条比用黑体时宽，最大 1.113 倍，占框最满 0.871。
- 字体子集要重新分：宋体 594 个汉字，约 122 KB；黑体 355 个汉字，约 92 KB；合计比默认方案少约 20 KB。
- 代价只有一条：1 倍屏上、不点开放大时，图上的小字比现在难认。

### 4.4 界面文字用黑体

顶栏的两个入口、语言切换、抽屉旁的项目名、文字链接、手机把手条和弹层里的项目名、计数、视频时长、按钮、留言的署名和日期、只给读屏的文字，都用黑体，字重不变。

理由：它们是名称和导航，不是句子；多数是 13 到 14px，宋体在这个大小下偏淡；英文、德文的同一批元素用的是无衬线体，三种语言的结构保持一致。

### 4.5 中文里夹的数字、字母、标点

| | 数字和拉丁字母 | 引号、破折号、省略号 | 其余中文标点 |
|---|---|---|---|
| 黑体标题、界面、图上文字 | IBM Plex Sans（“1 ms”“MCM 2025”“TC377TP”与英文、德文页面上的同一个字形） | 思源黑体（全宽） | 思源黑体 |
| 宋体内容 | 思源宋体自带的拉丁字形 | 思源宋体 | 思源宋体 |

- 宋体内容里不夹 IBM Plex Sans：无衬线的数字放在宋体句子里很跳。思源宋体自带的拉丁字形与汉字的粗细、灰度一致。
- 黑体里的引号、破折号、省略号让给中文字体，靠的是一条只用于中文页的 `@font-face`，见 §5。不这样做的话，“ ”会是拉丁字体的半宽引号。
- 摄氏度符号“℃”（U+2103）IBM Plex Sans 没有，由思源黑体出；只有中文图上用到。

---

## 5. 样式表里的写法

字体族的名字都用“Site …”，不用字体本名。两个原因：IBM Plex Sans 裁剪后不能再叫原名（§9）；与访客电脑上装的同名字体区分开，后备字体栈里才能点名用它们。

```css
/* 拉丁无衬线 */
@font-face { font-family: "Site Sans"; src: url("../fonts/site-sans-latin.woff2") format("woff2");
  font-weight: 400 600; font-style: normal; font-display: swap;
  unicode-range: U+0020-007E, U+00A0-00FF, U+200B, U+2010-2011, U+2013-2014, U+2018-201A, U+201C-201E,
                 U+2022, U+2026, U+2032-2033, U+2039-203A, U+20AC, U+2212, U+2248, U+2260, U+2264-2265; }
/* 同一个文件，只给中文页用：去掉 U+2014、U+2018-2019、U+201C-201D、U+2026 */
@font-face { font-family: "Site Sans zh"; src: url("../fonts/site-sans-latin.woff2") format("woff2");
  font-weight: 400 600; font-style: normal; font-display: swap;
  unicode-range: U+0020-007E, U+00A0-00FF, U+200B, U+2010-2011, U+2013, U+201A, U+201E,
                 U+2022, U+2032-2033, U+2039-203A, U+20AC, U+2212, U+2248, U+2260, U+2264-2265; }
/* 展示衬线 */
@font-face { font-family: "Site Display"; src: url("../fonts/site-display-latin-300.woff2") format("woff2");
  font-weight: 300; font-style: normal; font-display: swap; }
/* HELLO 和名字：内联，见 §7 */
@font-face { font-family: "Site Hello"; src: url("data:font/woff2;base64,…") format("woff2"); font-weight: 300; font-display: block; }
@font-face { font-family: "Site Name";  src: url("data:font/woff2;base64,…") format("woff2"); font-weight: 500; font-display: block; }
/* 黑体 */
@font-face { font-family: "Site Hei"; src: url("../fonts/site-hei.woff2") format("woff2");
  font-weight: 400 600; font-style: normal; font-display: swap;
  unicode-range: U+00B7, U+2014, U+2018-2019, U+201C-201D, U+2026, U+2103, U+3000-303F, U+4E00-9FFF, U+FF00-FFEF; }
/* “中文”两个字。必须写在上一条后面，font-weight 必须与上一条一字不差 */
@font-face { font-family: "Site Hei"; src: url("../fonts/site-hei-label.woff2") format("woff2");
  font-weight: 400 600; font-style: normal; font-display: swap; unicode-range: U+4E2D, U+6587; }
/* 宋体 */
@font-face { font-family: "Site Song"; src: url("../fonts/site-song-500.woff2") format("woff2");
  font-weight: 500; font-style: normal; font-display: swap; }

:root { font-synthesis: none; }   /* 不要浏览器自己合成粗体和斜体 */

:root, :lang(en), :lang(de) {
  --sys-hei: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Noto Sans CJK SC",
             "Source Han Sans SC", "Microsoft YaHei UI", "Microsoft YaHei", system-ui, sans-serif;
  --sys-song: "Noto Serif SC", "Source Han Serif SC", "Noto Serif CJK SC", "Songti SC";
  --font-ui: "Site Sans", "Site Hei", Arial, "Helvetica Neue", Helvetica, var(--sys-hei);
  --font-text: var(--font-ui);
  --font-display: "Site Display", "Times New Roman", Times, serif;
  --font-name: "Site Name", "Times New Roman", Times, serif;
}
:lang(zh-CN) {
  --font-ui: "Site Sans zh", "Site Hei", var(--sys-hei);
  --font-text: "Site Song", var(--sys-song), var(--sys-hei);
}

body, [lang] { font-family: var(--font-ui); }
:lang(zh-CN) :is(.p-sum, .facts, .soon-body, .n-flaw, .n-fix) { font-family: var(--font-text); font-weight: 500; }
:lang(zh-CN) :is(.q, .soon h1) { font-weight: 400; }
.tile:not(:lang(zh-CN)), .p-title:not(:lang(zh-CN)) { letter-spacing: -.01em; }
.vh { font-family: sans-serif; }   /* 只给读屏的文字不必触发字体下载 */
```

§3.1、§3.3 的三条规则也在这张表里。类名是写本文件时仓库里的名字，改了类名要跟着改。

四个容易出错的地方：

1. **“中文”那条的 `font-weight` 必须与黑体主文件那条完全相同。** 实测：主文件写 `400`、`600` 两条而“中文”写 `400 600` 时，Chrome 把它们当成两组字体，中文页上所有汉字都落到了后备字体。
2. **带 `lang` 属性的容器要重新声明 `font-family`。** `font-family` 继承的是算好的字体列表，不是变量。中文页面里的英文简历块（`lang="en"`）如果不重新声明，会继承中文页的字体栈。上面的 `[lang] { font-family: var(--font-ui) }` 就是为这个。
3. **`<html lang>` 要在第一次计算样式之前就是对的。** 现在 `index.html` 写死 `lang="en"`，模块脚本跑完才改。实测后果：中文页会多下载 15 KB 的展示衬线。在 `<head>` 里已有的内联脚本里按与 `route.js` 相同的规则定出语言，立刻写到 `<html lang>` 上。
4. **变量里要用 `:lang(zh-CN)`，不要用 `:root:lang(zh-CN)`。** 图纸检查页是英文页面，里面的中文图各自带 `lang`。

没有斜体文件，内容里不要用斜体。

---

## 6. 后备字体

### 6.1 拉丁

| 目标 | 后备 | 宽度比（目标 ÷ 后备，站上英文德文全部文字 17,904 个字符） |
|---|---|---|
| IBM Plex Sans 400 | Arial | 1.006 |
| IBM Plex Sans 500 | Arial | 1.027 |
| IBM Plex Sans 600 | Arial Bold | 0.969 |
| IBM Plex Sans 400 / 600 | Segoe UI | 1.016 / 1.020 |
| Cormorant Garamond 300（两句标题） | Times New Roman | 0.958 |
| Cormorant Garamond 300（两句标题） | Georgia | 0.883 |

Arial 与 IBM Plex Sans 的宽度几乎一样，所以 Arial 排在后备的第一位，不需要 `size-adjust`。展示衬线的后备用 Times New Roman，不用 Georgia（宽 13%，换字时会重新折行）。

Helvetica Neue、Roboto、PingFang SC 在测试的机器上没有，它们的比值没有实测。

### 6.2 中文

汉字和全宽标点在任何中文字体里都是一个字宽，所以网页字体到达前后不会重新折行，只是字形变一下。

- 黑体的后备：`--sys-hei`，与现在的字体栈相同。
- 宋体的后备：先是 `--sys-song`（思源宋体的三个本机名字，然后是苹果系统的宋体），再是 `--sys-hei`。
- **后备里不写 SimSun（中易宋体）。** 实测：Windows 上它在 13 到 15px 下是点阵字的样子，拉丁字母等宽，放在页面里很突兀。没有像样的宋体时宁可暂时显示黑体。

### 6.3 访客写的文字（留言）

留言里会出现子集里没有的字。如果让它走 `--font-text`，同一句话里一部分字是网页宋体、一部分是系统字体，实测很明显。所以：

```css
:root, :lang(en), :lang(de) { --font-ugc: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, var(--sys-hei); }
:lang(zh-CN) { --font-ugc: var(--sys-song), var(--sys-hei); }
```

- **留言正文整段只用系统字体，不用任何裁剪过的网页字体。** 三种语言都是。
- 中文页上：有思源宋体或苹果宋体的设备显示宋体；没有的设备（多数 Windows 和 Android）显示系统黑体。**后一种情况是对“内容用宋体”的例外。**
- 留言的署名是 GitHub 用户名，只有英文字母、数字和连字符，用界面字体；日期是站点生成的，用界面字体。
- 如果留言正文带 `lang` 属性，记得它也要 `font-family: var(--font-ugc)`。

苹果系统上的宋体、Android 上的效果没有实测。

---

## 7. 加载

1. **拉丁无衬线**：`<link rel="preload" as="font" type="font/woff2" crossorigin>`，所有页面都要。`font-display: swap`。
2. **HELLO 和名字**：两个文件一共 3.0 KB，转成 base64 直接写进样式表的 `@font-face`（约 4 KB 文字）。样式表本来就阻塞渲染，所以第一次绘制时这两款字已经在了，开场不依赖网络，也不会先闪一下后备字体。`font-display: block`。
3. **其余按语言预加载**：`<head>` 里的内联脚本定出语言后插入 `<link rel="preload">`。
   - 中文：`site-hei.woff2`；地址不是首页时再加 `site-song-500.woff2`。
   - 英文、德文：`site-display-latin-300.woff2`。
   - `site-hei-label.woff2` 不预加载，1.2 KB，随用随下。
   - 中文首页显示出来以后，建议用 `document.fonts.load('500 16px "Site Song"', '的')` 把宋体提前取回来，这样点进工程师页时不会先看到后备字体。
4. 删掉现在对 `inter-latin-wght-normal.woff2`、`cormorant-garamond-latin-500-normal.woff2` 的两条预加载。
5. `assets/js/ui/intro.js` 里等字体的两行要改名字：`'300 100px "Site Hello"'` 和 `'500 30px "Site Name"'`。内联之后它们立刻就绪，600 毫秒的上限不会用到。
6. 不引用任何在线字体地址。

英文、德文页面不会下载中文字体：实测只请求了拉丁无衬线、展示衬线和“中文”那 1.2 KB。前提是这些页面上除了“中文”两个字没有别的汉字；检查脚本要盯这一条（§8）。

中文首页会把整个黑体文件下载下来，包括只有图上才用的字：实测把黑体按“界面用字”和“图上用字”拆成两个文件（30.6 KB 和 103.2 KB）也没有用，两个都会被下载，因为工程师页的内容在首页时已经排在页面里，只是没显示。所以黑体不拆。

没有实测的：慢网络下各款字体到达的先后和观感；Safari 和 Firefox。

---

## 8. 裁剪子集

站点本身仍然没有构建步骤。子集是事先生成、提交进仓库的文件，与抽屉图片、图纸素材一样由 `tools/` 里的脚本生成；文字改了以后重新跑一次。

脚本建议叫 `tools/build-fonts.py`，用 Python 的 fontTools（含 `varLib.instancer`）和 brotli。源字体不进仓库，放在一个被忽略的目录里。

### 8.1 源文件

都取自 `github.com/google/fonts` 的 `ofl/` 目录，授权文件在同一目录下。

| 字体 | 文件 | 版本 | SHA-256 |
|---|---|---|---|
| IBM Plex Sans | `ibmplexsans/IBMPlexSans[wdth,wght].ttf` | 3.201 | `3b031aa4216174205bd8471f88a49b91f093169e9e87bd5262242bc5967fe2e3` |
| Cormorant Garamond | `cormorantgaramond/CormorantGaramond[wght].ttf` | 4.001 | `b20b7d9626dd956b2c5e558692ad328b1f19e3275e2782db4fa07670d83f35e0` |
| Noto Sans SC | `notosanssc/NotoSansSC[wght].ttf` | 2.004 | `a3041811a78c361b1de50f953c805e0244951c21c5bd412f7232ef0d899af0da` |
| Noto Serif SC | `notoserifsc/NotoSerifSC[wght].ttf` | 2.003 | `050080d9255a86808f2945bffac582b31ef32bc36411ce29563b4961670c66f9` |

### 8.2 每个文件裁什么

“拉丁范围”指 §5 第一条 `@font-face` 里的那一串，共 214 个字符。

| 输出 | 源 | 轴 | 字符 | 保留的特性 |
|---|---|---|---|---|
| `site-sans-latin.woff2` | IBM Plex Sans | `wdth` 定在 100，`wght` 收到 400–600 | 拉丁范围 | `kern` `liga` `ccmp` `locl` `mark` |
| `site-display-latin-300.woff2` | Cormorant Garamond | `wght` 定在 300 | 拉丁范围（它没有 µ，共 213 个） | `kern` `liga` `ccmp` `locl` `mark` |
| HELLO（内联） | Cormorant Garamond | `wght` 定在 300 | `brand.js` 里 HELLO 的字母：H E L O | `kern` |
| 名字（内联） | Cormorant Garamond | `wght` 定在 500 | `brand.js` 里名字的字母和空格 | `kern` |
| `site-hei.woff2` | Noto Sans SC | `wght` 收到 400–600 | 黑体用字（下面） | `locl` `ccmp` |
| `site-hei-label.woff2` | Noto Sans SC | `wght` 收到 400–600 | 中、文 | 无 |
| `site-song-500.woff2` | Noto Serif SC | `wght` 定在 500 | 宋体用字（下面）加拉丁范围 | `locl` `ccmp` `kern` |

**黑体用字**（现在 537 个汉字）：下面这些地方的中文里出现的每一个汉字。

- `strings.js` 的全部条目，包括只给读屏的那些。“跳到正文”这样的链接聚焦时是看得见的。
- `projects.js` 里每个项目的短名和标题。
- 五张图的全部文字，包括图的简述。
- 以后新增的任何标题和界面文字。

**宋体用字**（现在 490 个汉字）：项目简介、事实条目、“敬请期待”那句话、`notes.js` 的每一句。`videos.js` 里的视频名称算进黑体用字。

**两边都要带的标点和符号**：文字里实际出现的全部中文标点，再固定加上 U+3000–3002、U+3008–3011、U+FF01、U+FF08–FF09、U+FF0C、U+FF1A–FF1B、U+FF1F、U+00B7、U+2014、U+2018–2019、U+201C–201D、U+2026、U+2103。

其余设置：去掉 hinting，去掉 `DSIG` 表，保留 `.notdef` 的轮廓，名称表只留版权（0）、授权（13、14）和改过的字体名（§9）。

Cormorant Garamond 没有 U+2010、U+2011、U+00AD、U+200B 时，在裁剪前把它们指到连字符和空格的字形上。IBM Plex Sans 自带这四个，不用处理。

### 8.3 脚本必须自己检查的

1. 每一类文字里的每个字符都在对应的子集里。缺一个就报错，不生成文件。
2. 英文、德文的全部文字里没有汉字（“中文”两个字除外）。有的话，英文、德文页面会去下载 130 KB 的黑体。
3. 输出每个文件的大小和中文页面的合计；合计超过 300 KB 时提醒。
4. 黑体用字和宋体用字的划分与样式表一致。样式表里哪些类用 `--font-text`，脚本里就把哪些文字算进宋体。两边对不上的后果实测过：缺的字会落到系统字体，一句话里两种字形。
5. 生成后跑一遍 `tools/check-figures.mjs`。

建议再加一个真实页面的检查：打开每种语言的每个页面，用 Chrome 开发者协议的 `CSS.getPlatformFontsForNode` 列出每段文字实际用的字体，站点自己的文字里出现系统字体就算失败。本次选型就是这么查的，子集里缺的字都是它找出来的。

---

## 9. 授权

四款都是 SIL Open Font License 1.1。

| 字体 | 版权声明（原文） | 保留字体名 |
|---|---|---|
| IBM Plex Sans | Copyright © 2017 IBM Corp. with Reserved Font Name "Plex" | **Plex** |
| Cormorant Garamond | Copyright 2015 the Cormorant Project Authors (github.com/CatharsisFonts/Cormorant) | 无 |
| Noto Sans SC | Copyright 2014-2021 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source' | Source（字体名里没有这个词） |
| Noto Serif SC | 授权文件：Copyright 2012 Google Inc. All Rights Reserved. 字体文件内：(c) 2017-2024 Adobe (http://www.adobe.com/). | 授权文件和字体文件里都没有写 |

要做的事：

1. **授权文件随字体一起放在 `assets/fonts/`**，每款一个，用源目录里的 `OFL.txt` 原文，不改内容：`IBMPlexSans-OFL.txt`、`CormorantGaramond-OFL.txt`（已有）、`NotoSansSC-OFL.txt`、`NotoSerifSC-OFL.txt`。删掉 `Inter-OFL.txt` 和两个旧字体文件。
2. **IBM Plex Sans 的子集必须改内部名称。** 裁剪属于修改，修改后的版本不得使用保留字体名。名称表的 1、3、4、6（有 16、17 的话也改）里不能出现“Plex”，改成“Site Sans”。文件名、样式表里的字体族名也不要带这个词。版权和授权那几条（0、13、14）原样保留。
3. **其余三款建议同样改名**（Site Display、Site Hello、Site Name、Site Hei、Site Song）。授权没有要求，但是定字重时工具不会更新内部名称，实测裁出来的文件里还写着“Noto Sans SC Thin”“Cormorant Garamond Light”这样与实际字重不符的名字，改掉更干净。
4. **写一个说明文件 `assets/fonts/README.md`**：每个文件来自哪款字体的哪个版本、做了什么改动（裁剪字符、收窄或固定字重、改名、转成 woff2）。授权允许以“基于某某字体”的方式说明来源。
5. 内联在样式表里的两个小字体不需要另附授权文本，同一目录下的 `CormorantGaramond-OFL.txt` 已经覆盖；它们的名称表里保留着版权和授权两条。
6. 不单独出售这些字体文件（放在公开仓库里随网站分发是允许的）。

---

## 10. 备选方案

把拉丁无衬线从 IBM Plex Sans 换成 **Geist**（OFL 1.1，没有保留字体名），其余全部不变。

- 文件：`wght` 收到 400–600，17.1 KB。
- 图上文字宽度比：中位数 0.98，比现在宽的有 84 条，最大 1.031。15 张图的检查同样是出框 0、重叠 0、超过 94% 的 0；占框超过 0.90 的有 13 条（IBM Plex Sans 是 2 条）。
- 首页选项和项目标题的字距用 -0.015em。
- 它没有 U+2011、U+200B、“℃”，裁剪前要把前两个指到连字符和空格上。
- 样子比 IBM Plex Sans 更中性、更圆，没有 IBM Plex Sans 那种工程图纸的味道。

---

## 11. 没有做、没有验证的

- 只在无界面 Chromium（Windows）上看过。Safari、Firefox、真实的 Windows 显示器（1.25 倍、1.5 倍缩放）、苹果电脑、真手机都没有实测。
- 简历和留言板在页面上还没有做出来，这两处的字体只按规则写了；留言的样张是单独排的，没有在真实页面上看过。“不足与改进”页和演示视频页是在真实页面上看的。
- 简历是英文的，三种语言的页面都显示同一份。按本规范它是一个 `lang="en"` 的块，用 IBM Plex Sans；简历顶上的名字可以直接用“Site Name”（字母正好够）。没有出样张。
- 图上的公式用的是系统字体（`'STIX Two Math', 'Cambria Math', 'Times New Roman'`），不是自己托管的，不同系统上长得不一样。这不在本次范围内，记在这里。
- 《视觉规范》里与本文件冲突的句子（§1 开头列的三处，以及 §7.10 关于中文“直接读”的窗口宽度）需要由那份文件的负责人同步。
