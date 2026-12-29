# 立式档案抽屉 · 第二轮

打开 [preview.html](preview.html) 可以按 ↑ 和 ↓ 切换项目，也可直接点五张缩略图。底部展开后可并排比较两款候选。建议使用 **02 圆边卷口** 对应的分层版。它与白模的纸叠位置接近，纸张的起伏也较自然。

## 文件清单

| 仓库路径 | 原始像素 | 透明底 | 内容 |
|---|---:|---|---|
| assets/drawer/candidates/01-folded.png | 1161 × 1355 | 否 | 冷灰直边，方形拉手，纸张较齐 |
| assets/drawer/candidates/02-rolled.png | 1161 × 1355 | 否 | 暖灰卷边，圆杆拉手，纸张稍松 |
| assets/drawer/states/empty.png | 1160 × 1355 | 否 | 固定空抽屉和接触阴影 |
| assets/drawer/states/back.png | 2172 × 724 | 是，RGBA | 开口后方的白夹 |
| assets/drawer/states/front.png | 2172 × 724 | 是，RGBA | 向拉手拨动的白夹 |
| assets/drawer/states/selected.png | 2172 × 724 | 是，RGBA | 红夹含纸叠、前封面和向下渐暗的开口 |
| assets/drawer/preview.html | 不适用 | 不适用 | 本地交互预览及布局示例 |
| assets/drawer/README.md | 不适用 | 不适用 | 本报告 |

全部 PNG 均由内置 ImageGen 编辑生成，保留原始像素和透明通道。两张成品均直接输入俯视白模。侧视白模、中文标注图、原文件夹参考图仅供人工观察。一次生成的直边款画幅偏长，已舍弃并重新生成。上一轮五张图片和根目录中的旧 debug.log 已清理。

## 逐项复核

| 白模与材质要求 | 01 直边折角 | 02 圆边卷口 |
|---|---|---|
| 站在前方俯看，约偏离垂直 22°，侧壁近似平行 | 满足，近似平行，角度按白模目测 | 满足，侧壁向下略外扩，角度按白模目测 |
| 只有一层，后壁在上，前板及拉手在下 | 满足 | 满足 |
| 五个竖立文件夹，以五道纸叠上沿为主，白夹无大片封面 | 满足，纸叠紧密 | 满足，纸边有自然起伏 |
| 五个后封面凸签，左侧对齐且上角圆润 | 满足，圆角较小 | 满足，肩部过渡较圆 |
| 从拉手数第三个为红，其余四个为白 | 满足 | 满足，白纸板略偏暖 |
| 仅红夹朝拉手的一侧有缝，露出的红色前封面向下渐暗 | 满足，其余相贴 | 满足，其余相贴 |
| 前两夹略前倾，后三夹略后倾 | 视觉关系满足，独立倾角难测 | 视觉关系满足，前两夹标签稍短，独立倾角难测 |
| 厚纸板、可辨单张纸、哑光灰黑金属、柔光和接触阴影 | 满足，方形折边 | 满足，卷边有柔和高光 |
| 无手、文字、数字、标志或水印 | 满足 | 满足 |
| 6:7 四周留白、纯白背景 | 构图满足，原图外圈最低分量为 249 | 构图满足，原图外圈最低分量为 245 |

## 接入和验证

使用一张固定的 empty.png，在其上从后到前放五张透明夹层。红色前封面与开口已在 selected.png 内，避免另接一张图产生接缝。白夹图层的下半部供遮挡使用，网页裁掉下方 40%，由下一排纸叠或前板盖住其余部分。请保留预览中 .inside 的裁切与各图层的尺寸。

以 1160 宽为坐标基准，i 为从后往前的下标 0 至 4，项目位置 p = 5 − i，选中位置为 a。按上键增加 a，按下键减少 a。每层图片框顶部为 **155 + 106 × i + (p < a 时加 100)**。p > a 使用 back，p = a 使用 selected，p < a 使用 front。这样开口前的整组文件夹向拉手移 100，组内间距仍为 106。第 1 位的开口在红夹和前板之间。第 5 位的四个白夹全部前移。标签中心大约在 x = 363、图片框顶部下方 50 的位置。增减项目时按可用高度重算间距和裁切。

Playwright 实测 1500 × 990 视口，五组各载入五个文件夹，选择位置从 1 至 5 时前组依次有 0、1、2、3、4 个。键盘连续上下切换及首尾边界均通过，放大图底图顶部始终为 422.328125 CSS 像素。五态共用同一底图和布局，抽屉位移为 0，目检只有一个开口。分层版的纸纹有重复，和 02 整图的纸纹及光影略不同，建议从初始状态起就用分层版。

## 限制

- 图片未提供可测量的三维参数。单张俯视图能确认纸叠与开口的关系，无法严格证明每个倾角。预览通过前组整体位移、较短的显示高度和不同纸张图层表达前倾。
- 工具没有独立分辨率开关。候选宽高比与 6:7 的差约 0.04%，预览按精确 6:7 展示。原始白底存在很轻的亮度变化，空抽屉外圈最低分量为 253。预览用 CSS 遮罩将四周空白平滑过渡到网页纯白，保留主体和接触阴影。未对原图像素做额外处理。
- 仅交付分层资源和独立预览，未改动主页或提交 Git。

## 最终提示词与实际编辑输入

### candidates/01-folded.png

输入为 `ref/drawer_whitebox_top.png`，普通背景。

Maintain EXACT canvas aspect ratio 6:7, preserve input margins and positions. Photoreal material and detail pass on this exact supplied physical filing drawer block model. Do not change the composition or proportions. Preserve the 6:7 portrait canvas, white margins, locked parallel projection looking down from 22 degrees off vertical from the handle end, straight parallel rails, handle below and back wall above. One single open dark graphite metal drawer only. Maintain the precise five horizontal bands of exposed paper edges. Five file folders STAND ON EDGE, almost vertical, tightly packed, so that we see primarily the many fine, subtly uneven top edges of individual upright white sheets within each narrow band. NO broad faces visible on the four white folders. Precisely five small blank paperboard tabs with rounded upper corners aligned in one column on the left, at exactly the input positions. Only the third folder is red: red back tab, white paper edges, then red front lip. Keep the one browsed opening immediately below that lip, as deep as the reference, showing a strip of matte red front cardstock rapidly shading down to a deep dark burgundy interior shadow before the next white tab. Top three files lean very slightly toward the back, front two tip very slightly toward the viewer, all touching except at this one opening. Soft, clean catalog photography. Pure solid white #FFFFFF background, soft contact shadow. No text, numbers, branding, hands or other objects. Highest resolution, preserve the original 1200 by 1400 framing. Refine to crisp thin folded powder-coated steel with squared edges, a slim angular rectangular bridge handle, bright white matte index tabs with small corner radii. Densely packed sheaves of fine bond paper, realistic soft fibers and subtle rippling. Frame should be almost square, exactly 6 wide to 7 high, same size as input.

### candidates/02-rolled.png

输入为 `ref/drawer_whitebox_top.png`，普通背景。

Photoreal material and detail pass on this exact supplied physical filing drawer block model. Do not change the composition or proportions. Preserve the 6:7 portrait canvas, white margins, locked parallel projection looking down from 22 degrees off vertical from the handle end, straight parallel rails, handle below and back wall above. One single open dark graphite metal drawer only. Maintain the precise five horizontal bands of exposed paper edges. Five file folders STAND ON EDGE, almost vertical, tightly packed, so that we see primarily the many fine, subtly uneven top edges of individual upright white sheets within each narrow band. NO broad faces visible on the four white folders. Precisely five small blank paperboard tabs with rounded upper corners aligned in one column on the left, at exactly the input positions. Only the third folder is red: red back tab, white paper edges, then red front lip. Keep the one browsed opening immediately below that lip, as deep as the reference, showing a strip of matte red front cardstock rapidly shading down to a deep dark burgundy interior shadow before the next white tab. Top three files lean very slightly toward the back, front two tip very slightly toward the viewer, all touching except at this one opening. Soft, clean catalog photography. Pure solid white #FFFFFF background, soft contact shadow. No text, numbers, branding, hands or other objects. Highest resolution, preserve the original 1200 by 1400 framing. Refine to softly radiused rolled metal rim in warm charcoal satin finish with a slim cylindrical black bar pull. Softly rounded white card tabs with gently sloped shoulders, individually discernible slightly wavy loose sheets with natural variation and small clusters of pages. Rich vermilion middle folder.

### states/empty.png

输入为 `candidates/02-rolled.png`，普通背景。

Remove only the files and papers from this product photo. Leave the single EMPTY charcoal metal drawer with a softly shaded very dark graphite interior floor, no internal hardware. Preserve every other detail: the exact same 6:7 composition and white margins, locked scale, camera and position, rim and front panel with handle and contact shadow, same softbox lighting, pure #FFFFFF white background. No other objects, no text.

### states/selected.png

输入为 `candidates/02-rolled.png`，开启透明背景。

Extract the middle red folder only, with its white paper edges, onto actual transparent alpha for a webpage. Exactly reproduce the narrow visible band of the single upright RED file in the center of the input, from the top of its red tab down to the bottom of the shaded burgundy opening with no other files obscuring it. Preserve its exact proportions: width 780, total height 230, horizontal. At the very top a short blank rounded red tab on the left third protrudes 25 units over a 20-unit-high red rear lip. Then 90 units of the slightly wavy densely packed white paper top edges, as in input. Then a straight thin scarlet front edge with 95 units of red front face fading rapidly into deep nearly black burgundy in shadow at the straight bottom. Very wide landscape 3:1 canvas with full width object. No changes to viewpoint. No drawer, no external shadows, no other white files, no other tabs, no lettering.

### states/back.png

输入为 `states/selected.png`，开启透明背景。

Edit this isolated single file folder on transparent alpha. Replace the red cardstock, tab, sides, and front with neutral matte WHITE paperboard. Keep EXACTLY the same silhouette, same left tab location, same registration, proportions and near-vertical pose, same wide 3:1 transparent canvas. Keep all white sheet edges clearly visible and unchanged in height, with subtle natural irregularities. No lettering or objects. Soft studio light. No cast shadow outside the object.

### states/front.png

输入为 `states/selected.png`，开启透明背景。

Edit this isolated single file folder on transparent alpha. Replace the red cardstock, tab, sides, and front with neutral matte WHITE paperboard. Keep EXACTLY the same silhouette, same left tab location, same registration, proportions and near-vertical pose, same wide 3:1 transparent canvas. Keep all white sheet edges clearly visible and unchanged in height, with subtle natural irregularities. No lettering or objects. Soft studio light. No cast shadow outside the object. This file is tipped very slightly toward the viewer by a few degrees. The blank white tab looks a little shorter, facing down. Give the paper edges some slight undulation, clearer fine fibers and slightly deeper gray shadows along its two sides.

