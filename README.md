# Youngyang — 風 / OFF THE HOOK

**线上主页：<https://mint-tea04111.github.io/> · 源码：<https://github.com/Mint-tea04111/mint-tea04111.github.io>**

> **v5 · Miranda 报纸风个人小报** — 暖米色羊皮纸、近黑油墨、一点 Ember Orange 朱砂。
> 四季不再是被推着走的“五个落点”，而是一份能自然往下读的长页小报。

「Four seasons, one wind. 四季，一个人。」

---

## v5 是什么

v4 的深色运镜世界退场了：没有 `scene`、没有固定落点、没有相机、没有滚动吸附、没有进度点或下一页按钮。v5 以用户提供的 `DESIGN.md` 的 Miranda 视觉语法重做：

- **材质**：暖米色羊皮纸 `#e2dedb` 为底，单一油墨黑 `#1d1d1b`，只留 `#c03f13` 作朱砂橙点缀；`.grain` 细颗粒压在纸面上。
- **结构**：报头 → 拆字封面 → 通栏黑底「風 / 四季刊」→ 春 → 夏（含报内动态图版）→ 秋 → 冬 → 报尾。整页连续纵向滚动，所有 `/` 都只是版面里的字，不是翻页器。
- **保留的原有文案（逐字无句末标点）**：
  1. `23岁，在中国中部一个观念落后的乡村长大`
  2. `我的朋友都是Gay佬`
  3. `连续三天都在23:30前睡着，是个30%的bitch种族主义者`
  4. `GitHub / X / WeChat`
- **保留的封面骨架**：左边 `Young`、中间透明人像、右边 `yang`；保留了圆开本的巨大衬线字、墨线、留白。
- **没有加新照片**：唯一的人像仍是用户原来的透明图（`assets/youngyang-720.webp` / `assets/youngyang.webp`）。没有页码、箭头、进度点、滑动提示、汉堡菜单或 footer 导航；只有品牌 chrome 与返回卷首的文字链接。
- **新增的编辑性短句**（比 v4 更像一份自己的报纸）：`中国中部`、`A PERSONAL BROADSHEET`、`THE FOUR WINDS`、`一个人的四季小报`、`Four seasons, one wind.`、`四季，一个人。`、`四季刊`、`FIELD NOTE · 田野笔记`、`A DAILY REPORT · 夜间观察`、`THREE NIGHTS / 连续三夜`、`ELSEWHERE / 别处`、`THE END, OR THE WIND` 等。它们只负责版面层次，不改原句。

## Miranda 语法落地

### Tokens（照抄 DESIGN.md，未改色）

| token | 值 |
| --- | --- |
| `--color-parchment` | `#e2dedb` |
| `--color-bone-cream` | `#cdc6be` |
| `--color-ink-black` | `#1d1d1b` |
| `--color-charcoal` | `#69645f` |
| `--color-pure-black` | `#000000` |
| `--color-ember-orange` | `#c03f13` |

尺寸也沿用 DESIGN.md 的几何：tags/button `2.88px`、cards/seal `11.52px`、images `0px`；卡片内边距 24、主要节奏 43/58/65/115 等。大标题负字距、行高小于 1、字母碰撞；不靠 blur/渐变/阴影压层次，只靠粗细、黑条、线和留白。

### 字体（没有商业原字体，用 OFL 免费替代）

| 原字体角色 | v5 字体 | 文件 |
| --- | --- | --- |
| Canopee 展示字 | **Bodoni Moda**（variable，正体 + italic） | `assets/fonts/bodoni-moda-*-var.woff2` |
| Editorial New | **Source Serif 4**（variable，正体 + italic） | `assets/fonts/source-serif-4-*-var.woff2` |
| 中文 | **Noto Serif SC**（variable 200–900，仅收录本站用字的 subset） | `assets/fonts/noto-serif-sc-400.woff2` |
| 小标签 | **IBM Plex Mono** 400 / 500 | `assets/fonts/ibm-plex-mono-*.woff2` |

所有字体都自托管在 `assets/fonts/`，没有外链。相应 OFL 文本同目录保存：`BodoniModa-OFL.txt`、`SourceSerif4-OFL.txt`、`NotoSerifSC-OFL.txt`、`IBMPlexMono-OFL.txt`。Noto 的字表放在 `assets/fonts/noto-serif-sc-subset-chars.txt`，每次新增文案需重新生成（见下）。

### 四季的風（只用油墨，不用四季渐变色）

四个巨大 `風` 字在每章背后，都是**单色印刷处理**：

- 春 `windmark--spring`：淡墨实心，7%。
- 夏 `windmark--summer`：墨黑底上的纸色反白、10%。
- 秋 `windmark--autumn`：斜线 hatch 填字（`repeating-linear-gradient` 只做 1px 线纹 mask，不是颜色渐变）。
- 冬 `windmark--winter`：1.5px 透明描边镂空。

`#windfield` 是一条覆盖整张长页的铅笔般细墨线风场：7 条墨线 isobars + 1 条朱砂 gust（1440 视口为 8 条），随页面高度和 resize 重算。

### 版面里的 Miranda 零件

- 三栏报头：左 `中国中部`，中 `風 / OFF THE HOOK`，右 `A PERSONAL BROADSHEET`；sticky？不，它随纸一起滚走。
- 拆字封面：Bodoni Moda `Young`（176px 上限）+ 透明人像 + italic `yang`（228px 上限）；`Young` 缩到不与像框碰撞。
- 通栏 `Ink Black` display band：巨型 `風` + `四季刊` + 四季英文。
- 春：`23` 巨大 drop cap、旁边三行宋体、右侧边栏 + 星号；`AGE / ORIGIN`。
- 夏：整幅墨黑 display banner `我的朋友 / 都是Gay佬`（Gay 为朱砂 italic），下面 8:4 并排「报内动态图版」与 `GAY.` 侧栏。
- 秋：两行满宽 display 字 `连续三天都在 23:30 前睡着，/ 是个 30% 的 bitch 种族主义者`；下方 `THREE NIGHTS / 连续三夜` 的细轨与三点；`30%` 用朱砂。
- 冬：`GitHub / X / WeChat` 大字 + 虚线圆形印章（11.52px 圆角、旋转 -4°、星芒 SVG）+ 三栏 contact grid。
- 报尾：品牌、`Four seasons, one wind. 一个人的四季小报。`、字体署名与 `回到卷首` 文字链接。

### 响应式

- 1020px：夏的正文转单栏；春的 rail 收窄。
- 760px：手机报——居中的品牌 masthead（不占两行）、三栏拆字封面（`Young`/`yang` 各缩一级以避免与像框相碰）、春 rail 转为标题下横排、夏 band 放大字、秋行内换行、冬单列 contacts。
- 380px：仅收尾的 mono 与 season 英文小一号。
- 已在 12 个视口量测：1920×1080、1440×900、1366×768、1280×720、1024×768、844×390、740×360、768×1024、430×932、390×844、375×667、320×568。

## 交互与动态

### 报内动态图版：奶龙

用户提供的 `nai.mp4` 被转成真正适合网页的一段：`assets/nailong.mp4`（1280×720、30fps、H.264 High、CRF 23、faststart、无音轨、23.53 秒），以及 `assets/nailong-poster.jpg`（1280×720，取自 t=14s）。视频只用于夏章：

- 放在 `figure.motion` 的 16:9 暗房里，CSS 做 muted grayscale + 轻微 sepia，与整张纸一致；不自动循环出声（文件本来无音，`muted loop playsinline`），**没有 `autoplay` 属性**。
- `app.js` 用 `IntersectionObserver`（阈值 0.32）在进入夏章时调用 `play()`；离开时 `pause()`；用户点 `播放动态图版 / 暂停动态图版` 可手动切换，`aria-pressed` 与按钮文字同步，**手动暂停后不会因滚动而擅自恢复**。
- `prefers-reduced-motion: reduce` 下不自动播放。
- 图版 caption 写作 `MOVING PLATE · 报内动态图版 / 奶龙 / NETWORK MEME · 23 SEC · SILENT`。

> 奶龙是网络 meme，素材由用户提供。公开发布或商用之前，请先确认原作者/权利方的许可。

### 逐字墨粒：只吸走你指着的那一个字

- `app.js` 启动时把 `#paper` 内 536 个可见字符逐个包进 `.ch`（跳过 `script/style/noscript/svg/video/canvas/.sr-only/.windmark`）。数字与中英文都包括；`windmark` 是装饰大字，不参与。
- `pointermove` 命中的 `.ch` 才懒采样：离屏 canvas 用该字的 computed font 画出 glyph → 按约 `max(1.9, fontSize × 0.055)` 的网格取 alpha 点 → 存成相对字心的墨点；目标位置按该字大小做散开（约 0.23–1.25em）、确定性 seed。
- 每帧把 `u → target`（散开 0.54s、聚回 0.7s），canvas `#inkfx` 上只用该字的 computed color 画墨点；字本身在散开期间 `opacity:0`，点聚回后恢复。
- 指针从字 A 滑到字 B：A 回聚、B 散开（可同时存在两个 state）；空白处或 `mouseleave` 会聚回；`scroll` 会清掉互动，避免点跟页面错位。
- touch：轻点文字 char → 同样散开，约 1.4s 后自动聚回；拖动滚动不会触发。
- `prefers-reduced-motion: reduce`：不启用墨粒、不启用 reveal、video 不 autoplay，`scroll-behavior:auto`。

### 滚动 reveal

- 只在 boot 成功后才给 `html` 加 `has-reveal`；15 个 block（春/夏/秋/冬的 head、main、foot、band、motion、side、contacts 等）用 `IntersectionObserver` 逐个 `.is-in`，`translateY(20px) → 0` + opacity，有 0/65/130ms 的小 stagger。
- 不把 `.windmark` 加进 transform，避免覆盖它们自己的旋转；hero 在首屏直接可见。JS 失败时页面文字不会被永久隐藏。
- 纸张空白/淡墨的滚动动画只是「纸落定」，没有镜头缩放、没有 fixed-hijack。

## 文件

| 路径 | 说明 |
| --- | --- |
| `index.html` | 语义化报头 / cover / 四个 article、`aria-label` 原句、视频与 links |
| `styles.css` | tokens、字体、全部版式与响应式、prefers-reduced-motion |
| `app.js` | wrapChars / ink-dust / reveal / windfield / video / QA API (`window.__feng`) |
| `server.mjs`, `start-preview.cmd` | 本地静态预览（127.0.0.1:4173）；`npm start` 或 `npm run start:open` |
| `assets/youngyang*.webp` | 原透明人像（720/1086w） |
| `assets/nailong.mp4`, `assets/nailong-poster.jpg` | 夏章报内动态图版与 poster |
| `assets/grain.png`, `assets/favicon.svg` | 纸颗粒、站点图标 |
| `assets/fonts/` | 4 套自托管 OFL 字体、licenses、Noto 字表 |
| `qa/check.mjs` | 静态 + report 的 `npm run check` |
| `qa/final-report.json` | 12 视口 + 交互的浏览器报告 |
| `qa/screens/` | 1440 桌面 5 章 + hover/full、390 手机 5 章 PNG |

### 本地预览 / 检查

```powershell
cd louwang
npm start          # http://127.0.0.1:4173/
npm run check      # node qa/check.mjs → PASS …
```

Windows 下双击 `start-preview.cmd` 亦可。`server.mjs` 提供 `Cache-Control: no-store`，方便改完刷新；`PORT` 可换端口。QA 的截图与报告都已作为项目文件保存，不需要联网。

### 重新生成 Noto 字表（新增文案时必须）

把 `index.html` + `app.js` 里出现过的中文/标点拼成 `text`，请求 Google Fonts 的 css2 subset（`family=Noto+Serif+SC:wght@200..900&text=...`），把唯一一条 woff2 存为 `assets/fonts/noto-serif-sc-400.woff2`，并更新 `assets/fonts/noto-serif-sc-subset-chars.txt`。当前是 190 个字符的 subset（57,524 B）。**只改文案忘了重下字表，会在那一瞬间回退到系统宋体。**

## QA（v5.0.0）

`qa/final-report.json` 是浏览器实测（Microsoft Edge 159 / CDP headless）的原始记录，`qa/check.mjs` 会静态复核其中的通过条件。关键结果：

- **12 个视口 × 每视口 5 个 section**：`clientWidth === scrollWidth`，0 个 `.ch` 越出左右边界；hero 字/像、春标题/边栏、夏 video/侧栏、冬标题/印章、leadband 字/侧栏、报头 brand/kind 的 8 组重点块 **overlap 全部为 0**；`window.__fengErrors` 与 console error 均为空。
- **字符**：536 个 `.ch`，wrap 后全部连着（没有因为按钮换字或视频替换被删掉）；536 = 536 = DOM count。
- **reveal**：15 个 block；从顶滚到尾后 15/15 `.is-in`。
- **墨粒**：cover/春/夏/秋/冬 各取一字（o / 在 / 我 / 3 / G）→ u=1, target=1, 恰 1 个字临时 opacity:0；滑到下一个字时同时存在两个 state；离开后 state=0、opacity 清空、残影 0。link 上的 `G` 在 opacity:0 时 `elementFromPoint` 仍命中 `SPAN.ch` 的父 `.contact--github`，click 仍触发。touch tap 的「在」→ 1.4s 后自动聚回。
- **视频**：夏章 inView 后 `paused:false, currentTime≈1.94`（700ms 后），toggle → 暂停/继续可逆，滚动离开后自动暂停；`aria-pressed` 与 6 个 `.ch` 按钮文字同步。`prefers-reduced-motion: reduce` 重载后视频仍 paused、墨粒 0、reveal 0、无错误。
- **自然滚动**：wheel 从 50 → 290 → 530，无 snap；手动切换 12 个视口后仍无横向滚动、无 JS 错误。
- **字体**：`document.fonts.status === loaded`，7 个 face；Bodoni Moda、Source Serif 4、Noto Serif SC、IBM Plex Mono 全部 `document.fonts.check` 为 true。

截图：`qa/screens/desktop-1440-{cover,spring,summer,autumn,winter}.png`、`desktop-1440-hover.png`、`desktop-1440-full.png`、`mobile-390-{cover,spring,summer,autumn,winter}.png`。

## 已知边界 / 注意

- 这是静态站点，不接评论、不上报访问。社交外链（GitHub / X / WeChat）都在新标签打开，`rel="noopener noreferrer"`。
- Noto Serif SC 是 subset 字库；**改中文文案后必须重做字表**。拉丁字体也是 Google Fonts 的 text= latin subset（覆盖 ASCII 与常用标点）；若新增的符号不在其中，会按字体栈回退。
- 巨大数字/英文标题使用了 `clamp()`，在超宽屏（>1440）不再继续变大；版心仍是 1440。
- 视频素材为网络 meme「奶龙」，权利归原作者；本项目只按用户提供素材做报内嵌图。公开商用前请确认授权。
- 设计方向来自用户的 `DESIGN.md`（Miranda），字体为 OFL 替代品，未随附商业原字体。
- v4 的深色运镜（scene、world、camera、scroll-snap）相关代码、字体（Instrument Serif）与旧截图已移除，避免两套体系混在一起。
