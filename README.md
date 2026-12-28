# Youngyang — 風 / OFF THE HOOK

> **v5.2 · The Turning** — 暖米色羊皮纸、近黑油墨、一点 Ember Orange 朱砂。
> 四季是一份可以自然往下读的长页小报；有一枚安静的单字，和两幅会呼吸的插图。

「Four seasons, one wind.」

---

## v5.2 这一轮改了什么

1. **入场收官为只有一枚「風」**。墨黑印版上不再有报头、小字、细线、进度条、跳字；只剩 Noto Serif SC 900 的 `風`，从左至右显出（0.85s，`clip-path` 的上下安全区扩大到 −20%），停 1.5s 后整张印版自上而下揭起（0.74s）。全片 2.26s。`clip-path` 不再切到字面溢出，实测入场中段截屏与临时关掉 `clip-path` 的截屏逐像素一致；1440 下亮字包围盒为 (479,207)–(961,692)，中心 (720,449.5)，上下留白完整。提示字删了，但**点击任意处、任意键或 Esc 仍可提前跳过**；`prefers-reduced-motion`、`#hash` 深链、`?intro=0` 仍跳过。
2. **两个图版都不再有播放 / 暂停按钮**。`#video-toggle`、`#winter-video-toggle` 以及所有手动暂停代码已删除；仍保留 `IntersectionObserver`（阈值 0.32）：**进视口自动播、离视口自动暂停**。两段视频都 `muted loop playsinline preload="metadata"`、无 `autoplay` 属性、无 `controls`，`v.muted = true` 在 init 里再兜一层；实测夏章 0.97s 起播、离夏暂停，冬章 1.08s 起播、回顶暂停。
3. **图注眉题全部删掉，只留名字 + 小字**：夏章「**奶龙的救赎**」（`NETWORK MEME · 23 SEC · SILENT`），冬章「**奶龙**」（`NETWORK MEME · 22 SEC · SILENT`）。`motion__eyebrow` CSS 也已删除。
4. **冬章改为英文主陈述 + 小号中文译句，按 DESIGN.md 重排**：Bodoni Moda 400，`clamp(30px, 3.35vw, 48px)`、行高 0.99、`text-wrap: balance`，1440 下三行：

   > **To empower friends around me to become their best selves, and turn that ripple of excellence into impact across the nation and the world.**

   中文译句原文：**从身边开始，让优秀发生；由个体连接，让影响走向世界。**。下面保留译句，缩到 `clamp(18px, 1.72vw, 25px)`，Noto Serif SC 600、炭灰、上细线；`优秀` / `影响` 仍是朱砂下划线。英文里的 *ripple of excellence* / *impact* 用 Bodoni italic 细强调，不另加颜色。`<h2>` 同时带 `lang="en"` / `lang="zh-CN"`。1440 下英文 3 行、中文 1 行；390 下英文 5 行、中文 2 行；320 下 6 行 / 2 行。
5. **第二张图版换成 `Long-2.mp4`，变小、靠左、4:3**：`C:\Users\xiao0\Downloads\Long-2.mp4` 原片 960×720、30fps、22.33s、带 AAC。转码为静音 `assets/nailong-2.mp4`（960×720、30fps、H.264 High、CRF 22、faststart、无音轨、2,011,093 B）与 `assets/nailong-2-poster.jpg`（11s 抽帧，54,540 B）；旧的 `nailong-wide.mp4` / `nailong-wide-poster.jpg` 已删除。
   - 冬章图版改为 **4:3、左对齐**：1440 下宽 520、高 390，与页面正文左缘齐（x=59）；`wintermeme` 用 `grid-template-columns: minmax(0, 520px) minmax(0, 1fr)`，右侧只放图注（顶对齐，细 top rule）。≤1020 时变单列、最大 560px 并靠左，手机为整栏宽（390 下 334×251、320 下 264×198）。
   - 标题 / 视频 / 图注文字只保留名字与 `NETWORK MEME · 22 SEC · SILENT`；`#nailong-2` 的 `aria-label` 是「网络 meme 奶龙：一段 22 秒的无声动画」。
6. **逐字墨粒遇到英文长句的换行保护**。原先每个字都是 `inline-block .ch`，长英文句会被从单词中间折行；现在 `wrapChars` 把可打印 ASCII 连续段先包进 `inline-block .word`（`white-space: nowrap`），再保留里面每个 `.ch`。共 113 个 word 组，实测 0 个词内断行；`.ch` 仍 666 个，墨粒 / 点击 / 链接行为不变。

## 保留的 Miranda 规范

### Tokens（DESIGN.md，未改色）

| token | 值 |
| --- | --- |
| `--color-parchment` | `#e2dedb` |
| `--color-bone-cream` | `#cdc6be` |
| `--color-ink-black` | `#1d1d1b` |
| `--color-charcoal` | `#69645f` |
| `--color-pure-black` | `#000000` |
| `--color-ember-orange` | `#c03f13` |

tags/buttons `2.88px`、cards/seal `11.52px`、images `0px`；大标题负字距、行高小于 1、字母碰撞；没有 blur、没有颜色渐变、没有投影。唯一的 `repeating-linear-gradient` 是秋章 `風` 的 1px 斜线 hatch 文字 mask。

### 字体（自托管，OFL 替代）

- Canopee → **Bodoni Moda**（variable，正体 + italic）
- Editorial New → **Source Serif 4**（variable，正体 + italic）
- 中文 → **Noto Serif SC**（variable 200–900；本站用字 subset，现在 **256 字 / 76,232 B**）
- 小标签 → **IBM Plex Mono** 400 / 500

全部在 `assets/fonts/`；四份 OFL 原文同目录。新增中文文案必须重下字表：`index.html` + `app.js` 的可见字，加农历可能动态输出的干支（甲乙丙丁戊己庚辛壬癸 / 子丑寅卯辰巳午未申酉戌亥）、月日字（正冬腊初廿卅闰等）、星期字与 `·`。

### 版面（同 v5.1 的部分）

- 三栏报头：左 `中国中部`，中 `風 / OFF THE HOOK`，右 `A PERSONAL BROADSHEET`；不 sticky。
- 拆字封面：左 `Young`、中透明人像、右 italic `yang`。
- 通栏 ink band：巨型 `風` + `四季刊` + 四时英文。
- 春：`23` drop cap + 三行宋体 + `A PLACE NAMED / 中国中部` rail。
- 夏：黑底 `我的朋友 / 都是Gay佬` + 16:9 第一图版 + `GAY.` 侧栏。
- 秋：`23:30` / `30%` / `bitch` 两行 display 字 + `THREE NIGHTS / 连续三夜` 时间轨。
- 冬：`THE TURNING / 岁末手记` + 双语宣言 + 虚线圆章 + 左 4:3 图版 + `CONNECT / 连接` 三栏索引。
- 四个 `風` 风印仍是四种单色印刷：春淡墨实心 7%、夏黑底纸色反白 10%、秋斜线 hatch、冬 1.5px 描边 33%。`#windfield` 仍是 7–9 条细墨线 + 1 条朱砂 gust。
- 断点 1020 / 760 / 380。冬章：≤1020 标题转列、图版单列靠左（max 560）；≤760 标题 / 译句变 24–31px / 16–21px，图注单列；390 实机无横向溢出。
- 农历报头：`北京时间` + 秒表、公历日期 + 星期、`农历 丙午年 · 冬月二十`，Asia/Shanghai 每秒刷新；6tail/lunar-javascript v1.8.2（MIT，查询时 1,793 stars）在 `assets/vendor/lunar-javascript/`。

## 交互

### 逐字墨粒

`wrapChars` 把 `#paper` 内 666 个可见字符包成 `.ch`（跳过 `script/style/noscript/svg/video/canvas/.sr-only/.windmark/.almanac`）。指针命中的 `.ch` 才懒采样：离屏 canvas 取 alpha 点 → 散开 0.54s / 聚回 0.7s；离开或滚动即时清理；touch 轻点 1.4s 自动聚回；拖动滚动不触发；`prefers-reduced-motion` 下关闭。农历条仍不参与墨粒。

### 滚动 reveal

`html.has-reveal` 后 16 个 block 由 `IntersectionObserver` 加 `.is-in`（translateY 20px → 0，错峰 0 / 65 / 130ms）。JS 失败时文字仍可读。

### 图版播放

- 夏：`#nailong`，1280×720、16:9、23.53s，首图注「奶龙的救赎」。
- 冬：`#nailong-2`，960×720、4:3、22.33s，图注「奶龙」。
- 两者都静音、循环、无控制条；`initVideos()` 只设置 muted + IO：可见（≥0.32）`play()`，不可见 `pause()`；`reduceQuery` 切换时全部 pause。**没有手动暂停，也没有任何暂停按钮。**

> **素材提醒**：两段奶龙都是网络 meme，由用户提供。公开发布或商用前请确认原作者/权利方的许可。

## 文件

- `index.html` — 报头 / cover / 四个 article；只有「風」的 intro；almanac；两个 video；无 button。
- `styles.css` — tokens、7 个 @font-face、intro 安全区动画、农历条、双语冬章与左 4:3 图版、响应式。
- `app.js` — `wrapChars`（word 组）、ink、reveal、windfield、IO videos、`beijingNow`/`updateAlmanac`、`initIntro`/`skipIntro`、`window.__feng`。
- `assets/vendor/lunar-javascript/` — v1.8.2（437,624 B）、`LICENSE.txt`（MIT）、`SOURCE.txt`。
- `assets/nailong.mp4` / `assets/nailong-poster.jpg` — 夏 16:9（1280×720、23.53s，10,001,757 B / 66,786 B）。
- `assets/nailong-2.mp4` / `assets/nailong-2-poster.jpg` — 冬 4:3（960×720、22.33s，2,011,093 B / 54,540 B）。
- `assets/youngyang*.webp`, `assets/grain.png`, `assets/favicon.svg`, `assets/fonts/`。
- `qa/check.mjs`、`qa/final-report.json`（v5.2.0 实测）、`qa/screens/`（13 张）。
- `server.mjs`, `start-preview.cmd`。

### 本地预览 / 检查

```powershell
cd C:\Users\xiao0\Documents\deepseek-harness\default-workspace\louwang
npm start          # http://127.0.0.1:4173/
npm run check      # node qa/check.mjs → PASS …
```

`server.mjs` 发送 `Cache-Control: no-store`；`PORT` 可换端口。

### 调试入口

- 正常进入：`http://127.0.0.1:4173/`（只播「風」入场）。
- 不播：`?intro=0`；强制：`?intro=1`（reduced-motion 下仍跳过）。带 `#spring` / `#winter` 等 hash 的深链自动跳过。
- `window.__feng.getState()` 返回 `intro`、`almanac`、`videos`、`chars`、`sections` 等；`skipIntro()` 可提前收版；`scrollToSection('winter')` 可测滚动。

## QA（v5.2.0）

`qa/final-report.json` 是 Microsoft Edge 159 / CDP headless 实测。要点：

- **12 个视口 × 5 section**（1920×1080、1440×900、1366×768、1280×720、1024×768、844×390、740×360、768×1024、430×932、390×844、375×667、320×568）：`clientWidth === scrollWidth`；0 个 `.ch` 左右越界；14 组关键块 overlap 全 0；0 errors。
- **字符与英文换行**：`chars 666 = wrapped 666`；113 个 `.word`，0 个词内断行；`.almanac .ch` 0。
- **布局**：1440 下页面高 5,206（reveal 后）；`winter__en` 48px / 3 行、`winter__zh` 24.768px / 1 行；图版 520×390、x=59（与正文左缘齐）、caption 顶对齐右侧；390 下 334×251。windPaths 随视口为 7–9（1440 为 8）。
- **intro**：正常 2.26s done；点击（elapsed 262ms）后 leaving、1024ms done；Esc 1014ms done；hash 跳过；reduced 跳过；7 个视口安全区全部在视口内；入场中段与无 `clip-path` 的截屏逐像素一致；`#intro` 仅 1 个子元素、文本 `風`，无 mast / progress / seam / skip 字；wheel 期间 scrollY 0→0。
- **农历 / 时间**：2026-12-28 → `星期一`、`丙午年 · 冬月二十`；浏览器时区设成 `America/Los_Angeles`（本地 Sun Dec 27 16:29:56）后仍显示 `2026.12.28` / `星期一` / `丙午年 · 冬月二十` / 北京时间 `08:29:56`；下一拍 `08:29:58`。
- **墨粒**：cover(o, 19) / 春(在, 99) / 夏(我, 176) / 秋(3, 278) / 冬(优, 507) 各 u=1、1 hidden；离场后 0 state / 0 hidden；`在` 99 → `观` 106 中途 2 state、稳定后 1；links 的 `G` (589) 悬停后仍命中 `.contact--github` 的跳转，click 事件带 `_blank` / `noopener noreferrer`；touch tap 自动聚回，touch drag 791→1056。
- **视频**：初始两段 paused、muted；夏在视口内 0.9743s / 23.53s 起播，离夏 paused；冬在视口内 1.0838s / 22.33s 起播，回顶 paused；无 buttons / aria-controls / autoplay attr / controls；`* muted: true`。
- **reduced-motion**：intro skipped、reveal 0、视频 paused、墨粒 0、错误 0。
- **13 张截图**：`desktop-1440-{cover,spring,summer,autumn,winter,full,hover,intro}.png` + `mobile-390-{cover,spring,summer,autumn,winter}.png`。

`npm run check` 的检查明细见 `qa/check.mjs` 与 `qa/final-report.json`。

## 已知边界

- `lunar-javascript` 是 UMD，必须按普通 `<script src>` 在 module 前加载；无第三方运行时依赖，MIT license 随附。
- 农历条只有「今日」报头式日期线，不是可翻月的整月日历。
- 奶龙 / Long-2 素材版权见上；日期样例 2026-12-28，时间随真实北京时间走。
- 入场每次文档加载都会播（除 reduced-motion、hash 深链、`?intro=0`）；`?intro=1` 可强制重看。
- `html.is-entering` 隐藏滚动条时，内容宽度会比入场结束后宽 10px（`scrollbar-gutter` / 滚动条）；左缘、字位不动，属浏览器经典滚动条行为。当前版以纵向上下留白完整优先，未做 JS 宽度补偿。
