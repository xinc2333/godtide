# 20 · 界面

入口为 `src/review.js`。管理封面、养成、战斗信息、祝福和结算。检查窄屏与弹窗二步确认。

- `ink.css`：全部界面现在的外观，最后加载，盖过 `review.css`、`rogue.css`、`poster.css`。改外观先改这里：开头是六档字号（`--t1` 到 `--t6`）和全部颜色，后面按页面分段。
  - 一种卡片：深色底放图，米白底放字。米白表示现在能拿，深色表示还不能，橙色表示已选或在用。
  - 按钮斜切画在 `::before` 上，按钮本身仍是方的，四角都能点到。
  - 能关闭的页面四周留出场景，点空白处返回。三选一和航程结算占满全屏。
- 标题字体：得意黑（Smiley Sans 2.0.1，SIL OFL 1.1，可商用），只用于页名、三选一卡名、首领名、房间名、封面标题和“开始战斗”，正文仍是微软雅黑。
  - `assets/fonts/title.woff2` 只含游戏用到的字。许可证保留了原字体名，裁剪版改名为 Godtide Title，`OFL.txt` 随游戏一起发布，不能删。
  - 加了新文字后跑 `godtide.py check`，缺字会报出来，再用 `22-AssetPipeline/tools/titlefont.py <原字体>` 重新裁剪（需要 fontTools 和 brotli）。
- 图标和卡图：`glyph-kit.js` 的 `paintFlat` 统一画法，平涂、一条墨线、一处硬阴影，没有斜面和光泽。底色由 `--i-paper`、`--i-hot`、`--i-ink` 三个变量决定，橙底上要改 `--i-hot`。`glyph-items.js` 和 `glyph-art.js` 是图形，`glyph-scene.js` 是大卡图，六个流派各有自己的底纹。
- `rogue-hud.js`：航程战斗界面的顶栏和唯一一行提示。`#hud.is-route` 的样式只作用于航程，“挑战十四闸”保持原来的精简界面。
- 分页统一用 `review.js` 的 `pages()`，Q / E 和 LB / RB 都能翻页。武器形态、潮志、操作指南和航程暂停在用。
- `rogue-kit.js`：头像表情、五格技能、首次引导与一次性提示、获得遗物和流派激活时的卡片。引导进度存在 `godtide.coach`，设置页“重看引导”可清空。
- `manual.js`：图解操作指南。`cover-live.js`：封面的花瓣、浪沫和视差。减少动态效果时两者静止。
