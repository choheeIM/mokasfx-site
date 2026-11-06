# AGENTS.md — MOKA LITE 静态站

这里是 MOKA LITE 官网的**设计源头**。正式站（https://mokalites.com/）是 WordPress，主题在 `D:\mokalight\mokalite-wp`，它的 HTML、CSS、JS 都是从这个静态站一比一搬过去的。所以这里改坏一处，同步后正式站也会坏；这里堆一段冗余代码，主题里也会多一段。

两条底线：**不把网站改坏，不叠加冗余代码。** 下面的规则都为这两条服务。不确定的时候停下来问用户，列出选项和你的建议，不要猜。

---

## 1. 绝对禁止

1. **不碰正式站。** 不准 SSH 到 SiteGround，不准 `git push` 主题仓库（push `main` 就等于上线），不准导入或修改任何数据库。网站内容只在正式站后台编辑。
2. **不准丢弃未提交的改动。** 不准用 `git checkout -- …`、`git reset --hard`、`git clean`、`git stash` 去清理工作区，里面可能有用户自己没提交的改动。
3. **只有用户明确要求时才 `git commit` / `git push`。**
4. **不准引入依赖。** 不准用 npm 包、CDN、jQuery、Tailwind、任何 CSS/JS 框架或打包流程。`tools/` 下的脚本只用 Node.js 内置模块。
5. **不准手改生成出来的页面。** 下面这些页面由脚本生成，手改的内容下次生成会被覆盖：

   | 生成器 | 数据来源 | 生成的页面 |
   | --- | --- | --- |
   | `node tools/build-products.mjs` | `tools/products.json` | 根目录下每个分类的 `<分类slug>/index.html` 和 `<分类slug>/page/`（如 `beam-light/`）、`sitemap-products.xml`、`tools/products-catalog.csv` |
   | `node tools/build-blog.mjs` | 脚本内的文章列表和 `POST_CONTENT` | `blog.html`、`projects.html`、`projects/page/`、`technical-guides.html`、`blog/beam-angle-selection/`、`sitemap-blog.xml`、`tools/blog-catalog.csv` |

   要改这些页面，就改生成器的模板或数据，然后重新运行。`build-products.mjs` 运行后再跑 `node tools/verify-products.mjs`。
   `projects/banquet-hall-lighting-new-york/index.html` 和产品详情页 `par-light/flat-par-light-p-12-pulse-1818-x6/index.html` 是手写页面，可以直接改。
6. **不准为了让某个页面好看去改主题仓库里的 CSS/JS。** 主题里的样式只能通过主题仓库的 `docs/tasks/sync-reference.md` 从这里同步过去。

## 2. 改样式时不能改坏的东西

1. **优先只改 CSS，不动 HTML 结构、class、id、`data-*`、`aria-*`。** WordPress 模板是照着这里的 HTML 一比一写的，静态站改一个 class 名，PHP 模板也要跟着改。确实必须改的话，在报告里逐条列出改了什么，同步时才不会漏。
2. **图片：** 任何给 `<img>` 设宽度或比例（`width`、`aspect-ratio`）的规则，都必须同时写 `height: auto`。WordPress 会给图片加 width/height 属性，缺了这一条图片会被拉到一千多像素高（出过两次）。
3. **按屏幕宽度切换效果的 JS** 必须用 `matchMedia` 监听变化，不能只在页面加载时判断一次（"Why Choose Us"在手机上文字消失就是这个原因）。测试的时候要在页面打开后拖动窗口改变大小，不能只按某个宽度直接打开页面。
4. **轮播/滑块：** 把每一张都点一遍、点到最后再回到第一张。`overflow: hidden` 不能放在被 `transform` 移动的那个元素上（出过第 3 张以后永远看不到的问题）。
5. **SEO / 手机端 / SSR：** 所有文字、链接、图片必须写在 HTML 里，JS 只负责显示、隐藏和切换；关掉 JS 内容也要能看到。分类筛选用页内 tab，不新建网址，也不加面包屑。手机端的点击区域要够大，横向滚动的地方要让用户看得出可以滑动。
6. **Lenis 平滑滚动只在首页使用**（`core/smooth-scroll.js`，只作用于 hero → About 的灯光动画）。不准把它加回其他页面。
7. **版本号：** 改了 CSS/JS 以后，手写页面里引用这个文件的 `?v=` 要加一（有 `?v=` 的才改，没有的不要新加）。生成的页面重新运行生成器就会自动更新。
8. **不准使用 `!important`。** 不准用内联 `style=""` 写样式，JS 运行中临时设置的除外。

## 3. 不能叠加冗余代码

1. **先找现成的再写新的。** 颜色、字体、字号、间距先看 `assets/css/style.css` 开头的 CSS 变量；通用 JS 先看 `assets/js/core/utils.js`；类似的组件先搜有没有现成的 class。能复用就复用。
2. **改原来的规则，不准在文件末尾追加一条去覆盖它。** 要改某个元素的样式，找到它原来的规则，在原地修改。
3. **被替换的旧代码要一起删干净。** 比如把轮播换成单张图，就要把轮播的 HTML、CSS、JS 都删掉。不准把旧代码注释掉留着，不准出现 `xxx-v2`、`xxx-new`、`xxx-old` 这种新旧并存的 class。
4. **删 class 之前全站搜索。** 用 grep 搜所有 HTML、CSS、JS 和两个生成器，确认没有其他地方在用再删。
5. **不新建 CSS/JS 文件**，除非用户要求做全新的页面。页面专用的样式放进已有的对应文件（比如 `solution-detail.css`、`product-detail.css`）。
6. **注释用英文，只在不显而易见的地方写**，风格和现有代码一致。
7. **一次只做一件事。** 不准顺手重构、改名、格式化与任务无关的文件。发现别的问题写进报告的"后续事项"。

## 4. 每次改完

1. 自己检查：
   - 在浏览器里分别用 **1440px** 和 **390px** 宽度打开改过的页面（手机宽度用设备模拟，不要只缩小窗口）；
   - 浏览器控制台没有报错；
   - `git diff --stat` 看改动规模，确认没有意外改到别的文件；
   - 改了生成器或 `products.json` 的，要重新生成，并检查生成结果的 diff 只包含预期的变化。
2. 按下面的格式写报告：
   - 改了哪些文件，**新增和删除各多少行**（如果新增远多于删除，说明原因）；
   - 新增、删除、改名了哪些 class / id（没有就写"无"）；
   - HTML 结构有没有变化，有的话列出来，同步到 WordPress 时要用到；
   - 用户需要在浏览器里看哪些页面、哪个宽度、重点看什么；
   - 做了哪些检查。没做的要写明没做和原因，不准声称"已验证"；
   - 后续事项和需要用户决定的问题。
3. 用户确认并提交后，同步到 WordPress 主题要单独开一次任务，在主题仓库 `D:\mokalight\mokalite-wp` 里按 `AGENTS.md` 和 `docs/tasks/sync-reference.md` 执行（包括对比基线、`check-image-sizes.mjs` 等检查）。不准和静态站的改动在同一次任务里混着做。
