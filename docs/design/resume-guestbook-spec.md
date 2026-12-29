# 简历页与留言板页 · 视觉规范

写给实现这两个页面的程序员。它是 `visual-spec.md` 的补充：颜色、字号、间距、圆角、动效的变量和写法都沿用那份规范，这里只写新增的东西。凡是标注“决定”的地方，后面跟着一句理由。

字体只用变量（`--font-ui` 以及字体规范 `typography.md` 以后给出的标题字体变量），不写死字体名。本文件里说“标题字体”的地方，在字体规范落地之前就是 `--font-ui` 加 600 字重。

试样截图和试样用的样式、脚本不在仓库里，在设计的临时目录里（位置见交付回执）。截图是在真实页面上临时加样式和脚本截的。截图里的留言是编的，登录名是虚构的；简历的邮箱在截图里换成了占位地址。只写在本文件里、试样没有演示的：留言的“再显示”分批、刷新时的过程、页面之间的进入过渡、语言切换时的淡入淡出、读屏播报。

本文件最后一节是“对现有规范的改动”，等纸叠实现完成后合并进 `visual-spec.md`。

---

## 1. 放在哪里，怎么进入

简历和留言板各是一个独立的页面，各有自己的地址：

| 页面 | 地址 | 浏览器标题 |
|---|---|---|
| 简历 | `#/<语言>/resume` | `{简历} · Qiming Liu` |
| 留言板 | `#/<语言>/guestbook` | `{留言板} · Qiming Liu` |

（决定：做成两个独立页面，不放进首页，也不放进工程师页。理由：首页是一个问题加两个回答，简历和留言板不是那个问题的回答；工程师页一屏放完、不滚动，而这两块都很长。独立页面可以收藏和转发，简历里的条目也才有地方链接出去再回来。）

入口在顶栏，是一组两个文字链接“简历”“留言板”，排在语言切换的左边：

| 视口宽度 | 首页 | 其余页面 |
|---|---|---|
| 1024px 起 | 顶栏里，语言切换左边 | 同左 |
| 768 到 1023px | 顶栏里，语言切换左边 | 不显示 |
| 小于 768px | 折到顶栏下面一行，靠左，与名字的左边缘对齐 | 不显示 |

- 顶栏里的样式与“两面切换”完全相同：`--fs-ui`，`--ink-3`，400；悬停 `--ink`；当前页 `--ink` 加 600 并带 `aria-current="page"`；两个链接间距 20px；每个链接上下各 12px 内边距，点击区高 44px。加粗后变宽的问题沿用现有的 `data-reserve` 办法。
- 这一组用 `margin-left: auto` 推到右边，它与语言切换之间只有顶栏原有的 32px 间距。
- 手机首页上折下来的那一行：绝对定位，`left: var(--pad)`，`top: calc(var(--header-h) - 2px)`；两个链接间距 24px；`--fs-body`，500，`--ink`，文字后 4px 跟一个 14px 的向右箭头（站内链接的那个图标）；每个链接上下各 12px 内边距。
- 不显示入口的页面上，回首页点名字，再从首页进。这与手机上“两面切换”不显示是同一条规矩。
- 在简历页和留言板页上，“两面切换”照常显示（768px 起），两个都不是当前项。

（决定：入口放顶栏，不放进首页的版面。理由：首页只有一个问题和两张卡片，这两个入口放在卡片旁边，会被读成第三、第四个回答；顶栏是全站“去别处”的地方，放在那里安静，也不占首页的位置。）

（决定：窄的时候让位的是这一组，不是语言切换和两面切换。理由：1024px 以下，德文的两面切换加上这一组在一行里放不下；语言切换关系到看不看得懂，两面切换是主内容的入口，都比这一组要紧。）

实测（德文，真实页面加试样样式）：1024 × 768 的工程师页上，两面切换与这一组之间还剩 79px；768 × 1024 的首页上放得下。

开场动效期间，这一组与语言切换一起隐藏、一起淡入。带 `resume` 或 `guestbook` 的地址直接打开时不播开场（`index.html` 里那段判断内页的正则要加上这两个词）。

---

## 2. 两个页面共用的骨架

左边是几行说明，中间是一张往下读的长纸。它和工程师页是同一种摆法：文字在左，纸在中间；只是这里没有抽屉，纸也不是 A3，而是随内容变长。

```css
.xpage {
  --gap: clamp(28px, 3vw, 48px);
  min-height: var(--vh);
  padding: var(--header-h) var(--pad) 72px;
  display: grid; align-items: start; align-content: start;
  grid-template-columns: minmax(200px, 1fr) minmax(0, 880px) minmax(0, 1fr);
  column-gap: var(--gap);
}
.x-info { position: sticky; top: var(--pad); }
.long-paper { background: #fff; border-radius: 2px; box-shadow: var(--shadow-paper); padding: 48px 64px 56px; }

@media (max-width: 1199px) {
  .xpage { grid-template-columns: minmax(0, 880px); row-gap: 24px; }
  .x-info { position: static; padding-top: 4px; }
}
@media (max-width: 767px) {
  .xpage { padding-bottom: 48px; row-gap: 20px; }
  .x-info { padding-top: 8px; }
  .long-paper { padding: 28px 20px 32px; }
}
```

类名是示意。

- **纸**：最宽 880px，白底，2px 圆角，`--shadow-paper`，与工程师页的纸是同一种纸。1200px 起它在视口里水平居中（1440 宽时左右各空 280px，说明栏在左边那一块里）；视口不够宽时右边的空列先收到 0。页面可以滚动。
- **说明栏**：1200px 起在纸的左边，最窄 200px，`position: sticky`，页面往下滚时它留在视口顶端下方 `--pad` 处，所以“下载 PDF”“去 GitHub 留言”一直够得着。1199px 及以下它在纸的上面，不吸顶。
- 说明栏里从上到下：
  - `<h1>`：`--fs-title`，标题字体，`--ink`，行高和字距同 `visual-spec.md` §2 里 `--fs-title` 那一行。
  - 说明文字（可以没有）：上边距 12px，`--fs-ui`，`--ink-2`，行高 1.5（中文 1.65）。
  - 操作（可以没有）：上边距 20px（手机 14px），横排，垂直居中，放不下就换行，行距 10px（手机 4px），间距 20px。
  - 附注（可以没有）：上边距 10px，`--fs-label`，`--ink-3`，等宽数字。
- 这张纸没有露出的纸边。（决定。理由：纸边在全站的意思是“下面还压着别的纸，可以翻”；这里只有一张往下读的纸，画了纸边就是骗人。）

（决定：`<h1>` 显示出来。理由：手机和窄窗口上顶栏里没有当前页的标记，这一行是访客知道自己在哪一页的唯一依据；它不是多余的小标题。）

实测的纸宽：1920 × 1080 和 1440 × 900 下 880px；1200 × 800 下 861px；820 × 1180 下 774px；390 宽的手机 350px；320 宽的手机 280px。以上视口无横向滚动条。

两种文字链接和一种按钮，两个页面共用：

- **文字链接**：就是 `visual-spec.md` §7.9 的那一种（`--fs-ui`，500，`--ink`，文字后跟 14px 图标，悬停时下划线从左长出来）。站内用向右箭头，站外用右上箭头，下载用向下箭头加一条底线。手机上上下各加 12px 内边距，点击区高 44px。
- **安静的文字按钮**（只有“刷新”）：同上，但颜色 `--ink-3`，悬停 `--ink`，图标在文字前面。
- **按钮**（只有“去 GitHub 留言”）：高 44px，左右内边距 18px，底色 `--surface`，悬停 `--surface-2`（`--t-2`），`--r-2`，圆角按 `visual-spec.md` §3 的第 1、2、3 级做；`--fs-ui`，500，`--ink`，文字后 6px 跟 14px 的右上箭头，不折行。

（决定：按钮用浅灰底，不用黑底，也不用红色。理由：全站可以点的大块都是 `--surface`（首页的两张卡片）；红色只表示当前打开的那一份。）

---

## 3. 简历页

数据在 `assets/js/content/resume.js`，页面照着数据排，不改一个字。正文只有英文，三种语言的页面显示同一份。

### 3.1 说明栏

| | 内容 |
|---|---|
| `<h1>` | “简历” |
| 说明文字 | 中文、德文页面显示一句“正文为英文原文。”；英文页面没有这一行 |
| 操作 | “下载 PDF”文字链接，向下箭头；`href` 是数据里的 `pdf`，带 `download` 属性 |

### 3.2 纸上不再写姓名

数据里的 `name` 不显示在页面上。纸上第一行是联系方式。

（决定。理由：顶栏左上角就是“Qiming Liu”，离纸的顶端不到 60px，纸上再写一遍是同一屏里的第二个名字；简历原件的写法是姓在前的大写形式，和顶栏的写法不一样，两种写法上下挨着更别扭。姓名在三个地方仍然有：顶栏、浏览器标题、下载的 PDF。读屏用户从这张纸的 `aria-label` 里听到名字，见 §6。）

### 3.3 版式

纸是 `<article lang="en">`。里面从上到下：联系方式，然后六个部分。

```html
<article class="long-paper cv" lang="en" aria-label="Qiming Liu 的简历">
  <dl class="cv-contact">
    <div><dt>E-mail</dt><dd><a href="mailto:…">…</a></dd></div>
    <div><dt>LinkedIn</dt><dd><a href="https://…" target="_blank" rel="noopener noreferrer">…</a></dd></div>
  </dl>
  <section class="cv-sec" aria-labelledby="cv-research">
    <h2 id="cv-research">Research Experience &amp; Current Projects</h2>
    <ul>
      <li class="cv-entry marked">
        <div class="cv-head">
          <h3 class="cv-title"><span class="cv-marker">v.</span>…</h3>
          <span class="cv-date">Mar. 2023 – Aug. 2023</span>
        </div>
        <p class="cv-sub">…</p>
        <p class="cv-text">…</p>                       <!-- 数据里有 text 时 -->
        <ul class="cv-points"><li>…</li></ul>
        <a class="cv-proj" href="#/zh/engineer/pcaai-2025" lang="zh-CN" aria-label="查看项目：风机布局优化">
          <span class="tab" aria-hidden="true"></span><span class="lbl">风机布局优化</span><svg aria-hidden="true">向右箭头</svg>
        </a>
      </li>
    </ul>
  </section>
  …
</article>
```

粗体、斜体片段用 `<b>`、`<i>`，内容一律 `textContent`。

| 元素 | 768px 起 | 手机（小于 768px） |
|---|---|---|
| 纸上的正文 | `--fs-note`（15px），行高 1.55，`--ink-2` | 同左 |
| 联系方式 | 一行，两项间距 32px，下边距 28px；`--fs-ui`；标签 `--ink-3`，后面 10px 是链接：`--ink`，500，1px 下划线（颜色 `rgba(17,17,17,.3)`，悬停变成文字颜色），偏移 3px | 放不下时一项一行，行距 4px；下边距 24px |
| 一个部分 | 两栏：左栏 168px 放这个部分的标题，栏距 32px，右栏放条目；上下内边距各 28px，上方一条 1px `--line`；最后一个部分没有下内边距 | 不分栏：标题在上，下边距 16px；上下内边距各 24px |
| 部分的标题 `<h2>` | `--fs-body`，标题字体，`--ink`，行高 1.35，`text-wrap: balance`，可以折成两三行 | 同左，一般一行 |
| 条目之间 | 22px | 同左 |
| 条目标题 `<h3>` | `--fs-body`，600，`--ink`，行高 1.35，`text-wrap: pretty`；与日期在同一行，标题占满剩余宽度 | 独占一行 |
| 序号（`marker`） | 写在标题里最前面：`--ink-3`，400，占 1.75rem 宽；标题折行时第二行与第一行的文字对齐（悬挂缩进 1.75rem） | 同左 |
| 日期 | 标题右边 20px 处，靠右，与标题第一行基线对齐；`--fs-ui`，`--ink-3`，等宽数字，不折行 | 换到标题下面一行，上边距 2px，靠左 |
| 副标题 | 标题下方 2px，`--ink-2` | 同左 |
| 一段文字（`text`） | 紧跟标题时上边距 4px；`text-wrap: pretty` | 同左 |
| 要点 | 上边距 6px；每条左缩进 16px，缩进处一个 4px 的 `--ink-3` 圆点，对齐第一行；条与条之间 4px | 同左 |
| 有序号的条目 | 副标题、要点、项目链接都再缩进 1.75rem，与标题的文字对齐 | 同左，日期也缩进 |
| 粗体片段 | 600，`--ink` | 同左 |

- “Technical Skills” 的四个条目只有标题和一段文字，用的是同一套排法，不另做样式。
- 没有标题的条目（现在只有论文那一条）直接从那段文字开始。
- 字号和层级小结：只有两种字号。`--fs-body` 加粗用于部分标题和条目标题；`--fs-note` 用于其余正文；日期和联系方式是 `--fs-ui`。部分标题和条目标题同字号，靠位置区分（一个在左栏，一个在右栏；手机上部分标题上方有一条线）。以后标题字体换成衬线体，部分标题跟着换，条目标题仍然用正文字体加粗，这样右栏从上到下是同一种字。试样用衬线标题看过一遍，版式成立（截图 `resume_d1440_en_top_serif.png`）。

实测整张纸的长度（数据是 12 月 29 日的版本，文案还在改，只作参考）：1440 × 900 下约 4340px，将近五屏；390 宽的手机上约 6230px；320 宽的手机上约 7770px。

### 3.4 通到项目页的链接

带 `project` 的条目（现在六条），在条目的最后多一行链接：

**一个小文件夹标签，加这个项目在本站的短名，加向右箭头。** 例如“▭ 自平衡独轮车 →”。

- 短名用页面当前语言的那一个（与抽屉旁边的项目名相同，去掉软连字符）。它是界面文字，不是简历正文，所以这个链接上要标页面语言的 `lang`（纸本身是 `lang="en"`）。
- 地址是当前语言下的项目页，用 `assets/js/lib/resume.js` 里的 `projectHash`。普通的站内跳转，会新增一条历史记录，访客按“后退”回到简历页原来的滚动位置。
- 样式：上边距 6px，上下内边距各 6px（手机各 12px，上边距 0）；`--fs-ui`，500，`--ink`，没有下划线。
- 文件夹标签：18 × 12px，圆角上 4px 下 1px（与手机把手条上的小标签同形），底色 `--surface-2`，内描边 `rgba(17,17,17,.28)` 1px；它后面 8px 是短名，短名后 4px 是 14px 的向右箭头。
- 悬停：短名下面一条 1px 的线从左长出来（`--t-2` `--ease-out`）；标签上移 2px（`--t-1`），像从抽屉里被抽出来一点；箭头右移 3px。开启“减少动态效果”时只出现下划线。
- 键盘焦点：整个链接外 2px `--ink` 轮廓。
- 可访问名称：“查看项目：{短名}”。
- 三个条目指向同一个项目是正常的，各自都有这一行。

（决定：链接写项目的短名，不写“查看项目”四个字，也不把条目标题变成链接。理由：六条都写“查看项目”就是六个一样的小标签，访客还不知道点进去是哪一个；短名就是抽屉旁边那个名字，访客点之前就知道会到哪里。它用的是页面的语言，在一页英文里一眼就看得出是网站的东西而不是简历的字。条目标题保持原样，简历读起来还是一份简历。）

（决定：小标签不用红色。理由：红色在全站只表示“当前打开的这一份”；这里是“抽屉里另外一份”，所以是白文件夹的那种浅灰。）

### 3.5 论文那一条：两个去向

这一条没有标题，只有一段引文，同时有 `project` 和 `link`。

- **引文里的 DOI 号就是去站外的链接。** 做法：`text` 的各个片段里，文字正好是 `link` 结尾的那一个（现在是最后那个粗体片段），包成 `<a href="{link}" target="_blank" rel="noopener noreferrer">`。样式：保持原来的粗体，加 1px 下划线（颜色 `rgba(17,17,17,.3)`，悬停变成文字颜色，偏移 3px），后面 2px 跟一个 12px 的右上箭头；整个链接不折行。
- **引文下面那一行是去站内项目页的链接**，就是 §3.4 的那一种。
- 引文的其余部分是普通文字，不可点。
- 以后有别的条目带 `link`、而它的文字里找不到与地址对得上的片段时：在条目最后加一行站外文字链接，文字是地址去掉 `https://` 之后的部分；它与项目链接同时存在时排在项目链接后面，间距 20px。

（决定：点 DOI 号去出版方，点下面那一行去本站的项目页。理由：学术读者认得 DOI 号，知道点它是去论文原文；项目链接和其余五条长得一样、位置一样，访客不用重新学。整段引文做成一个链接的话，两个去向就只能留一个。）

---

## 4. 留言板页

逻辑在 `assets/js/lib/guestbook.js`，这里只说界面。访客写的东西（正文、登录名）一律 `textContent`，不渲染 Markdown，不把正文里的网址变成链接；不加载头像；页面只向 GitHub 的接口发请求。

### 4.1 说明栏

| | 内容 |
|---|---|
| `<h1>` | “留言板” |
| 说明文字 | 一句话：留言存放在 GitHub 上，写留言需要 GitHub 账号；打开本页时浏览器会直接向 GitHub 读取留言 |
| 操作 | 按钮“去 GitHub 留言”（`href` 是 `writeUrl`，`target="_blank" rel="noopener noreferrer"`）；安静的文字按钮“刷新”（图标是 14px 的环形箭头，在文字前面） |
| 附注 | “读取于 14:32”：`fetchedAt` 的本地时间，时和分；不是今天的，前面加日期。没有数据时不显示 |

- “尚未开放”时没有操作，也没有附注，只留标题和说明文字。
- 说明文字的后半句是有意加的：这一页一打开，访客的浏览器就会直接连 GitHub。德文版面向欧洲访客，这件事应当说出来。

### 4.2 纸上的一条留言

纸的内边距与简历不同：上 20px，左右 64px，下 28px（手机上 8px、20px、20px），因为每条留言自己带上下内边距。

```html
<ol class="gb-list">
  <li>
    <div class="gb-meta">
      <a class="gb-author" href="{authorUrl}" target="_blank" rel="noopener noreferrer" translate="no">{author}</a>
      <span class="gb-owner">站长</span>              <!-- owner 为真时 -->
      <time class="gb-date" datetime="{date}">2026年12月27日</time>
    </div>
    <div>
      <p class="gb-text" dir="auto">{text}</p>
      <a class="tlink" href="{url}" target="_blank" rel="noopener noreferrer">在 GitHub 上看全文 ↗</a>   <!-- truncated 为真时 -->
    </div>
  </li>
</ol>
```

| 元素 | 768px 起 | 手机 |
|---|---|---|
| 一条 | 两栏：左栏 168px 是登录名和日期，栏距 32px，右栏是正文；上下内边距各 20px；条与条之间一条 1px `--line`，第一条上方没有线 | 不分栏：登录名、站长标记、日期在一行（放不下时日期整个换行，不从中间断开），间距 10px；正文在下面，上边距 6px；上下内边距各 18px |
| 登录名 | `--fs-ui`，600，`--ink`，没有下划线；悬停时下划线从左长出来；`overflow-wrap: anywhere` | 同左 |
| 站长标记 | 登录名后面 6px；`--fs-label`，500，`--ink-2`，底色 `--surface`，行高 18px，左右内边距 7px，全圆角，不折行 | 同左 |
| 日期 | 登录名下面一行，上边距 2px；`--fs-ui`，`--ink-3`，等宽数字，不折行；用 `formatDate` | 与登录名同一行 |
| 正文 | `--fs-body`，`--ink-2`，行高 1.6（中文页面 1.75）；`white-space: pre-wrap; overflow-wrap: anywhere` | 同左 |
| 被截断的 | 正文末尾加一个省略号“…”；正文下方 6px 是站外文字链接“在 GitHub 上看全文” | 同左 |

- 最新的在最上面（数据已经排好）。
- 一次先显示 20 条。还有更多时，列表下面是一个文字按钮“再显示 20 条”（数字是剩下的条数和 20 里较小的那个），上方一条 1px `--line`，上内边距 16px，靠左。点一次多显示 20 条，焦点移到新显示出来的第一条的登录名上。
- 没有悬停高亮，没有头像，没有回复、点赞。站长的留言除了那个标记，与别人的一样。
- 留言的语言不可知，正文上不标 `lang`，只标 `dir="auto"`。

（决定：留言写在一张纸上，一条一行地往下排，不做成一张张卡片。理由：页面上有体积的东西只有抽屉和纸；留言簿本来就是一本大家往上写的册子，一张纸上一条条地记，正好。每条留言一张卡片的话，一屏就是五六个阴影。）

（决定：站长标记用浅灰底的小标签，不用红色，不加粗整条。理由：同上，红色另有所指；主人在自己的留言簿里答话，不需要比客人更显眼。）

### 4.3 各个状态

| 状态（`status` 和附加标记） | 纸上 | 说明栏 |
|---|---|---|
| 尚未开放 `closed` | 一句大字“留言板尚未开放” | 没有操作和附注 |
| 加载中 `loading` | 三条占位：每条按 §4.2 的两栏排，左栏两根短条（96 × 12px、72 × 12px），右栏两根长条（92% 宽、64% 宽，高 12px），同一栏里两根相隔 10 到 12px，底色 `--surface`，圆角 6px；整体不透明度在 1 和 0.45 之间来回，1.4s 一轮。占位 `aria-hidden`，另有一句只给读屏的“正在读取留言…” | 有操作；“刷新”的图标在转；没有附注 |
| 有留言 `ready` | 留言列表 | 全有 |
| 还没有留言 `empty` | 大字“还没有留言”，下面一句“第一条还空着。” | 全有 |
| 请求超限 `limited` | 大字“暂时读不到留言”，下面一句“GitHub 限制了读取次数，14:55 之后可以再试。”时间是 `resetAt` 的本地时和分 | 有操作，没有附注 |
| 出错 `error` | 大字“留言没有读取成功”，下面一句“请检查网络后再试。”，再下面一个文字按钮“再试一次”（环形箭头图标在前），作用与“刷新”相同 | 有操作，没有附注 |
| 显示的是旧数据 `stale` | 列表（或“还没有留言”）上方多一条提示：“最近一次刷新没有成功，下面是 14:32 读取的留言。”`problem` 是 `limited` 时，后面再接一句“14:55 之后可以再刷新。” | 全有，附注是旧数据的读取时间 |
| 只读了最新的 300 条 `partial` | 全部显示完之后，列表最下面一行：“这里只显示最新的 300 条。”后面是站外文字链接“在 GitHub 上看全部”；`--fs-ui`，`--ink-3`，上方一条 1px `--line`，上内边距 16px | 全有 |

- 没有列表的四个状态（尚未开放、还没有留言、超限、出错）排法相同：纸最矮 268px（内容区最矮 220px，手机 180px），文字靠左、垂直居中，上下各段间距 10px。大字是 `--fs-title`，标题字体，`--ink`；下面那句是 `--fs-body`，`--ink-2`，最宽 30em。大字不是标题元素，是 `<p>`。
- 旧数据的提示条：底色 `--surface`，`--r-1`（第 1、2、3 级圆角），内边距 10px 14px，`--fs-ui`，`--ink-2`，上边距 16px，下边距 4px。不用图标，不用颜色表示“警告”。
- 出错和超限不用红色，也不用感叹号图标。文字说清楚发生了什么、什么时候能好、现在能做什么，就够了。

**刷新的过程**

- 点“刷新”（或“再试一次”）：图标开始转（0.8s 一圈，线性），按钮带 `aria-disabled="true"`，期间再点没有反应。已经有列表时列表保持原样，不换成占位；只有页面刚进来、手上没有数据时才显示占位。
- 结果回来后图标停下。图标至少转 400ms 再停：10 秒内重复刷新是从缓存直接回答的，不转一下访客会以为没点上。
- 列表换成新的；显示条数回到 20；页面不滚动。
- 开启“减少动态效果”时图标不转，占位不闪，其余不变。
- 进入页面时：`initial()` 给的是什么就先显示什么，随后调用 `load()`；离开页面时取消还没回来的请求。

试样截图：`guestbook_d1440_zh_ready.png`（有留言）、`_en_empty`、`_de_limited`、`_zh_error`、`_en_stale`、`_zh_partial`、`_zh_loading`、`_de_closed`，手机 `guestbook_m390_de_ready.png`、`guestbook_m320_zh_error.png`。

---

## 5. 进入、离开和语言切换

- 从别的页面进来：与 `visual-spec.md` §8.2 的“首页 → 内页”相同。纸先进（上升 12px 加淡入，`--t-4` `--ease-out`），说明栏晚 60ms。离开时整页淡出 160ms。
- 从简历的项目链接到工程师页，是普通的“内页 → 另一个内页”。
- 切换语言：说明栏、项目链接上的短名、留言板纸上的界面文字（状态文字、站长标记、日期、提示、按钮）按 §7.2 的办法淡出再淡入。简历正文和留言正文不变，不参与淡入淡出。
- 开启“减少动态效果”时：进入只有 `--t-2` 的淡入。

---

## 6. 键盘和读屏

**方向键**：工程师页的 ↑ ↓ ← → Home End 只在工程师页拦截。在这两个页面上它们都是浏览器的默认行为（滚动页面），不换项目，不翻页；键帽也不出现。

**结构**

- 两页各有一个 `<main>`，各有一个 `<h1>`。
- 简历：纸是 `<article lang="en">`，`aria-label` 是“Qiming Liu 的简历”（这一句标页面语言，见 §7）。六个部分是带 `aria-labelledby` 的 `<section>`，标题是 `<h2>`；条目标题是 `<h3>`；序号写在 `<h3>` 里，照读。读屏用户可以按标题在部分和条目之间跳。
- 留言板：纸是 `<section>`，`aria-labelledby` 指向 `<h1>`。留言是 `<ol>`，一条一个 `<li>`。
- 顶栏那一组入口是带 `aria-label` 的 `<nav>`，与“两面切换”分开，各自成组。

**Tab 顺序**（与 DOM 顺序一致）

- 顶栏：名字，两面切换，简历，留言板，语言。
- 简历页：下载 PDF；邮箱；领英；然后纸上自上而下的链接（DOI 号在前，同一条的项目链接在后）。
- 留言板页：去 GitHub 留言；刷新；然后每条留言的登录名、（被截断时）看全文；再显示；在 GitHub 上看全部。出错时“再试一次”在纸上。
- 跳过导航的链接照旧跳到正文（`#content`），这两页的正文从 `<h1>` 开始。

**名称**

- 项目链接：“查看项目：{短名}”。
- 站外链接（DOI、领英、去 GitHub 留言、看全文、看全部、登录名）都在新标签页打开，各自的名称后面加一段只给读屏的“（在新标签页打开）”。
- 登录名链接：“{登录名} 的 GitHub 主页”。
- 下载 PDF：可见文字就是名称。
- “刷新”转的时候带 `aria-disabled="true"`，不要用 `disabled`，否则焦点会丢。

**播报**：一个 `aria-live="polite"` 的隐藏区域。

- 进入留言板并读到数据后：“已读取 5 条留言”。
- 状态变成还没有留言、超限、出错、尚未开放时，播报纸上的那一两句话。
- 刷新失败但还有旧数据时，播报提示条里的那一句。
- “再显示”之后不播报，焦点已经移过去了。

**触屏**：顶栏入口、按钮、文字链接的点击区都不低于 44px 高（各处的内边距见上文）。留言的登录名是行内链接，点击区是文字本身的高度。

**对比度**：`--ink`、`--ink-2`、`--ink-3` 压白底和 `--ink` 压 `--surface` 是现有的组合。新增两个，已按 WCAG 2.x 公式计算：`--ink-2` 压 `--surface` 是 10.05 : 1（站长标记、旧数据提示条）；`--ink` 压 `--surface-2` 是 16.02 : 1（按钮悬停时）。文件夹小标签是装饰，链接靠的是旁边的文字和箭头。

**缩放**：页面放大到 200% 时落到窄一档的排法，内容不丢。

---

## 7. 界面文字

都是草稿，三种语言的终稿由语言校对定。长度上限含空格和标点；“字符”指英文、德文。

| 键 | 用途 | 简体中文 | English | Deutsch | 上限 |
|---|---|---|---|---|---|
| `nav.resume` | 顶栏入口、简历页 `<h1>`、浏览器标题 | 简历 | Résumé | Lebenslauf | 4 个字；12 个字符 |
| `nav.guestbook` | 顶栏入口、留言板页 `<h1>`、浏览器标题 | 留言板 | Guestbook | Gästebuch | 4 个字；12 个字符 |
| `resume.note` | 简历页说明文字 | 正文为英文原文。 | （空，不显示） | Der Text ist das englische Original. | 20 个字；60 个字符 |
| `resume.pdf` | 下载链接 | 下载 PDF | Download PDF | PDF herunterladen | 8 个字；20 个字符 |
| `guestbook.note` | 留言板页说明文字 | 留言存放在 GitHub 上，写留言需要 GitHub 账号。打开本页时，浏览器会直接向 GitHub 读取留言。 | Messages are kept on GitHub, and writing one takes a GitHub account. Opening this page loads them straight from GitHub. | Die Einträge liegen bei GitHub; zum Schreiben braucht man ein GitHub-Konto. Beim Öffnen dieser Seite werden sie direkt von GitHub geladen. | 60 个字；170 个字符 |
| `guestbook.write` | 按钮 | 去 GitHub 留言 | Write on GitHub | Auf GitHub schreiben | 8 个字；20 个字符 |
| `guestbook.refresh` | 刷新 | 刷新 | Refresh | Aktualisieren | 4 个字；14 个字符 |
| `guestbook.fetched` | 附注 | 读取于 {time} | Loaded at {time} | Geladen um {time} | 10 个字；22 个字符 |
| `guestbook.loading` | 加载中（只给读屏） | 正在读取留言… | Loading messages… | Einträge werden geladen … | 不限 |
| `guestbook.empty.title` | 还没有留言：大字 | 还没有留言 | No messages yet | Noch keine Einträge | 12 个字；45 个字符 |
| `guestbook.empty.text` | 还没有留言：下面一句 | 第一条还空着。 | The first line is still free. | Die erste Zeile ist noch frei. | 30 个字；90 个字符 |
| `guestbook.closed.title` | 尚未开放：大字 | 留言板尚未开放 | The guestbook is not open yet | Das Gästebuch ist noch nicht geöffnet | 12 个字；45 个字符 |
| `guestbook.limited.title` | 超限：大字 | 暂时读不到留言 | Messages are unavailable for now | Die Einträge sind gerade nicht abrufbar | 12 个字；45 个字符 |
| `guestbook.limited.text` | 超限：下面一句 | GitHub 限制了读取次数，{time} 之后可以再试。 | GitHub limits how often they can be loaded. Try again after {time}. | GitHub begrenzt die Zahl der Abrufe. Ab {time} geht es wieder. | 30 个字；90 个字符 |
| `guestbook.error.title` | 出错：大字 | 留言没有读取成功 | The messages could not be loaded | Die Einträge konnten nicht geladen werden | 12 个字；45 个字符 |
| `guestbook.error.text` | 出错：下面一句 | 请检查网络后再试。 | Check the connection and try again. | Verbindung prüfen und noch einmal versuchen. | 30 个字；90 个字符 |
| `guestbook.retry` | 出错时纸上的按钮 | 再试一次 | Try again | Erneut versuchen | 6 个字；20 个字符 |
| `guestbook.stale` | 旧数据提示 | 最近一次刷新没有成功，下面是 {time} 读取的留言。 | The latest refresh failed. These messages were loaded at {time}. | Die letzte Aktualisierung ist fehlgeschlagen. Diese Einträge wurden um {time} geladen. | 36 个字；110 个字符 |
| `guestbook.staleLimited` | 旧数据提示后面接的一句（超限时） | {time} 之后可以再刷新。 | Refreshing works again after {time}. | Ab {time} lässt sich wieder aktualisieren. | 16 个字；50 个字符 |
| `guestbook.partial` | 只显示最新 300 条 | 这里只显示最新的 300 条。 | Only the latest 300 messages are shown here. | Hier stehen nur die neuesten 300 Einträge. | 20 个字；60 个字符 |
| `guestbook.all` | 上一句后面的链接 | 在 GitHub 上看全部 | See all on GitHub | Alle auf GitHub ansehen | 10 个字；26 个字符 |
| `guestbook.owner` | 站长标记 | 站长 | Host | Gastgeber | 4 个字；10 个字符 |
| `guestbook.readMore` | 被截断时的链接 | 在 GitHub 上看全文 | Read in full on GitHub | Auf GitHub ganz lesen | 10 个字；26 个字符 |
| `guestbook.showMore` | 再显示一批 | 再显示 {n} 条 | Show {n} more | {n} weitere anzeigen | 10 个字；22 个字符 |

只给读屏用的：

| 键 | 用途 | 简体中文 | English | Deutsch |
|---|---|---|---|---|
| `a11y.pages` | 顶栏那一组入口 | 更多页面 | More pages | Weitere Seiten |
| `a11y.resume` | 简历那张纸 | Qiming Liu 的简历 | Résumé of Qiming Liu | Lebenslauf von Qiming Liu |
| `a11y.project` | 简历里的项目链接 | 查看项目：{name} | View the project: {name} | Zum Projekt: {name} |
| `a11y.newTab` | 站外链接名称的后缀 | （在新标签页打开） | (opens in a new tab) | (öffnet in neuem Tab) |
| `a11y.author` | 留言的登录名链接 | {name} 的 GitHub 主页 | {name} on GitHub | {name} auf GitHub |
| `a11y.guestbookLoaded` | 读到数据后的播报 | 已读取 {n} 条留言 | {n} messages loaded | {n} Einträge geladen |

写法说明，请校对时留意：

- 德文不称呼访客（不用 Sie，也不用 du），与全站一致。“Gastgeber”对应“Gästebuch”，是主人和客人的说法；它是阳性名词，如果要求指称网站主人时不带性别，请校对换一个说法。
- 时间 `{time}` 是时和分，按语言的习惯格式化（24 小时制）。
- `{n}` 是 1 时英文、德文需要单数（“1 message loaded”“1 weiteren anzeigen”），请校对决定是分成两条，还是换成不受单复数影响的说法。
- “Résumé”带重音符号，是与动词 resume 区分的常见写法；页面地址里用的是不带符号的 `resume`。
- 简历正文里的文字（部分标题、“E-mail”“LinkedIn”）来自数据，不在这张表里，不翻译。

---

## 8. 对现有规范的改动

等纸叠实现完成后，把下面这些合并进 `visual-spec.md`。

| 章节 | 改动 |
|---|---|
| §5 版式与断点 | 加一句：简历页和留言板页在所有档位都可以滚动；它们的分栏在 1200px 换排法，纸里面的两栏在 768px 换排法 |
| §6.1 顶栏 | 一行由三组变四组：名字、两面切换、“简历”“留言板”、语言切换。新的一组的显示规则见本文件 §1。首页上两面切换仍然不显示，新的一组显示 |
| §6 页面 | 新增两节：简历页（本文件 §2、§3）、留言板页（§2、§4） |
| §7.5 键盘操作 | 加一句：方向键和 Home、End 只在工程师页拦截，在简历页、留言板页、首页、敬请期待页都不拦截 |
| §7.9 文字链接 | 加：下载用的图标（向下箭头加底线）；“安静的文字按钮”；手机上文字链接的点击区加到 44px 高。新增一种按钮（本文件 §2 末尾） |
| §3 圆角表 | 加两行：按钮 `--r-2`（第 1、2、3 级）；旧数据提示条 `--r-1`（第 1、2、3 级）；站长标记和占位条是全圆角 |
| §8.2 页面之间 | 地址多两个：`#/<语言>/resume`、`#/<语言>/guestbook`；这两个地址直接打开时不播开场 |
| §8.3、§8.4 | 加：刷新图标 0.8s 一圈；占位 1.4s 一轮；项目链接悬停时标签上移 2px、箭头右移 3px。减少动态效果时这三样都不动 |
| §9.1 界面文字 | 并入本文件 §7 的两张表 |
| §9.2 | 加一句：简历正文在 `assets/js/content/resume.js`，只有英文，页面不改它的字 |
| §10 无障碍 | 并入本文件 §6。DOM 顺序里 `<header>` 变成：名字、两面切换、“简历”“留言板”、语言切换。对比度表加两行（§6） |
| §2 设计变量 | `--fs-note` 的注释补上“简历纸上的正文”。没有新增变量 |

`index.html` 里判断内页的那段正则、`assets/js/lib/route.js` 里的页面名单，要加上 `resume` 和 `guestbook`。

---

## 9. 没有定、或没有验证的

1. **简历很长。** 现在的文案在 1440 × 900 下将近五屏，390 宽的手机上七屏多。这是把两页纸的内容用可读的字号排出来的结果。想短一些，办法是把要点的字号降到 `--fs-ui`，实测没有做。
2. **1024px 以下的内页上没有这两个入口**，要先回首页。平板竖屏的访客会多点一次。
3. **留言超过 20 条时的“再显示”**、刷新的过程、读屏播报，试样没有演示，只写在这里。
4. **标题字体换成衬线体之后**，只用仓库里现有的一个字重看过简历页开头和留言板的空状态，版式成立；字体规范定稿后请再看一眼部分标题折行的样子。
5. **Firefox、Safari 没有看过。** `text-wrap: pretty`、`text-wrap: balance` 不支持时只是折行不那么匀，不影响别的。
6. **英文页面的 `resume.note` 是空的。** 如果界面文字的检查要求每个键三种语言都有内容，需要给这一条开个例外。
