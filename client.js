window.__ModuleLoader__.load({
  id: "dsh-capybara-theme",
  factory: (require) => {
    "use strict";

    const React = require("react");

    const NS = "dsh-capybara-theme";
    const SETTINGS_NAMESPACE = "dsh-capybara-theme";
    const STYLE_ID = "dsh-capybara-theme-styles";
    const SKIN_ATTR = "data-capy-skin";
    const PRESET_ATTR = "data-capy-preset";
    // 配色选择的本地缓存。设置是唯一真源，这份只用来在设置服务就绪之前先把
    // 颜色画上，避免首屏闪一下默认配色。
    const STORE_KEY = "dsh-capybara-theme:preset";
    // 预设清单只保留这一份，设置页的磁贴顺序也从它取，避免多处各写一份后走样
    const PRESET_ORDER = ["default", "mist", "moss", "vine", "clay"];

    // 颜色也只有这一份：预设颜色令牌与设置页磁贴上的小色块都从这里生成，
    // 不再"令牌写一套、缩略图手抄一套"，改色只改这里。
    const PALETTE = {
      default: { light: { canvas: "#dfe3ea", surface: "#ffffff" }, dark: { canvas: "#08090b", surface: "#1c2027" } },
      mist: { light: { canvas: "#c2e5ff", surface: "#e6f1ff" }, dark: { canvas: "#0d1520", surface: "#17212f" } },
      moss: { light: { canvas: "#c4e8d1", surface: "#e6f5ea" }, dark: { canvas: "#0e1512", surface: "#17221c" } },
      vine: { light: { canvas: "#e1d9ff", surface: "#f0e9ff" }, dark: { canvas: "#14121f", surface: "#221b2e" } },
      clay: { light: { canvas: "#ffdfb5", surface: "#ffeddb" }, dark: { canvas: "#17120e", surface: "#261c13" } },
    };

    const ZH = {
      nav: "原生改造",
      title: "原生改造",
      desc: "为界面选择一套配色。",
      presetDefault: "默认",
      presetMist: "雾蓝",
      presetMoss: "苔绿",
      presetVine: "藤紫",
      presetClay: "陶橙",
      presetGroup: "配色",
      saveFailed: "没能保存，已退回上一个配色。",
      footnote: "选好立即生效，无需刷新。",
    };

    // 兜底字典就是中文那一份，不再单独抄一遍
    const FALLBACK = ZH;

    const EN = {
      nav: "Native Deep Dive",
      title: "Native Deep Dive",
      desc: "Pick a color set for the interface.",
      presetDefault: "Default",
      presetMist: "Mist",
      presetMoss: "Moss",
      presetVine: "Wisteria",
      presetClay: "Clay",
      presetGroup: "Color set",
      saveFailed: "Couldn't save — went back to the previous color set.",
      footnote: "Takes effect immediately — no refresh needed.",
    };

    // 皮肤规则统一挂 html 前缀。宿主自带的深色主题、别的壳层皮肤都写成 body[data-...]，
    // 同为 (0,1,1) 时胜负只看谁后插入，换个加载顺序就会被别人抢回去；多挂一级元素后
    // 这些规则是 (0,1,2)，深色预设再叠一层是 (0,3,2)，谁先谁后都压得住。
    const SKIN_SELECTOR = "html body[" + SKIN_ATTR + "]";

    // 下面两组规则由 PALETTE 生成，别手写回去（改一处漏一处就是配色对不上的根源）。
    const PRESET_TOKEN_CSS = PRESET_ORDER.filter(function (name) {
      return name !== "default";
    }).flatMap(function (name) {
      const pair = PALETTE[name];
      return [
        SKIN_SELECTOR + "[" + PRESET_ATTR + '="' + name + '"] { --capy-canvas: ' + pair.light.canvas + "; --capy-surface: " + pair.light.surface + "; }",
        SKIN_SELECTOR + "[" + PRESET_ATTR + '="' + name + '"][data-ds-dark-theme] { --capy-canvas: ' + pair.dark.canvas + "; --capy-surface: " + pair.dark.surface + "; }",
      ];
    });

    const TILE_COLOR_CSS = PRESET_ORDER.flatMap(function (name) {
      const pair = PALETTE[name];
      return [
        '.capy-tile[data-preset="' + name + '"] .capy-tile__pane { --p-canvas: ' + pair.light.canvas + "; --p-card: " + pair.light.surface + "; }",
        SKIN_SELECTOR + '[data-ds-dark-theme] .capy-tile[data-preset="' + name + '"] .capy-tile__pane { --p-canvas: ' + pair.dark.canvas + "; --p-card: " + pair.dark.surface + "; }",
      ];
    });

    const CSS = [
      /* ---------------- 1. 配色令牌 ---------------- */
      SKIN_SELECTOR + " {",
      "  --capy-radius: 14px;",
      "  --capy-radius-inner: 10px;",
      "  --capy-radius-sm: 6px;",
      "  --capy-gap: 8px;",
      /* 别的壳层皮肤可能已经在窗户四周留了一道边距；自己声明一个（默认 0），
         需要与它对账时由使用者覆盖，不再去读别人家的私有变量。 */
      "  --capy-shell-gap: 0px;",
      "  --capy-canvas: #dfe3ea;",
      "  --capy-surface: #ffffff;",
      "  --capy-shadow: inset 0 0 0 0.5px rgba(17, 20, 28, 0.05), 0 1px 2px rgba(17, 20, 28, 0.04), 0 10px 24px rgba(17, 20, 28, 0.05);",
      "  --capy-sheen: linear-gradient(180deg, rgba(255, 255, 255, 0) 0%, rgba(17, 20, 28, 0.018) 100%);",
      "}",
      SKIN_SELECTOR + "[data-ds-dark-theme] {",
      "  --capy-canvas: #08090b;",
      "  --capy-surface: #1c2027;",
      "  --capy-shadow: inset 0 0 0 0.5px rgba(255, 255, 255, 0.11), 0 14px 30px rgba(0, 0, 0, 0.55);",
      "  --capy-sheen: linear-gradient(180deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0) 47%);",
      "}",
      /* 预设不只染外框，卡片底色也跟着走一档，换配色才看得出整体在变 */
      ...PRESET_TOKEN_CSS,

      /* 选中文字也用主题色，避免落到系统默认亮蓝 */
      SKIN_SELECTOR + " ::selection { background: color-mix(in srgb, var(--dsw-alias-brand-primary, #3b6cf6) 26%, transparent); }",

      /* ---------------- 2. 画布 ----------------
         外框的 padding 不能碰：宿主的顶栏/左竖栏、别的壳层皮肤画的标签条和导轨，
         都是按外框留白定位的，改小就把卡片顶到它们下面去。留白交给外框，
         卡片自己的内缩靠列的 margin 做，谁也不抢谁的位置。 */
      /* 画布底色走令牌：外框和它上面的一切都读 --dsw-alias-bg-base，把它在 body 上设成画布色，
         外框自己就画对了，不用拿结构选择器去猜哪个 div 才是外框（宿主一改结构就会静默失效）。 */
      SKIN_SELECTOR + " {",
      "  background: var(--capy-canvas);",
      "  --dsw-alias-bg-base: var(--capy-canvas);",
      "}",
      /* 外框自己会被别的壳层皮肤刷成灰，令牌救不回来，只能直接给外框上色。
         定位走宿主写死的 data-slot="root" 直接子节点，不用 :has(> …) 去猜谁是外框：
         祖先 :has 每改一次 DOM 都要把整棵子树重算一遍，长列表滚动时白白多花一半样式时间。 */
      SKIN_SELECTOR + ' [data-slot="root"] > [class*="frame"] {',
      "  background: var(--capy-canvas) !important;",
      "}",

      /* ---------------- 3. 三张卡片 ---------------- */
      SKIN_SELECTOR + ' [class*="sidebarCol"],',
      SKIN_SELECTOR + ' [class*="centerCol"],',
      SKIN_SELECTOR + ' [data-rightbar-col] {',
      "  --dsw-alias-bg-base: var(--capy-surface);",
      "  --dsw-specific-sidebar-fill: var(--capy-surface);",
      "  background-color: var(--capy-surface) !important;",
      "  background-image: var(--capy-sheen) !important;",
      "  box-shadow: var(--capy-shadow) !important;",
      "  border: 0 !important;",
      "  border-radius: var(--capy-radius) !important;",
      /* 这里故意不写 overflow:hidden。三列的裁切宿主自己已经在做（左栏/中栏自带
         overflow:hidden），我们再叠一条 !important 只会把「从列里越界画出来的东西」
         （焦点环、行内下拉、拖拽预览）一起裁掉，宿主以后改回 visible 也会被我们压住。 */
      "}",
      /* 卡片换成带色底之后，宿主那档三级灰字（分组标题、时间戳）从白底 3.71 掉到 3.1–3.3，
         低于正文 4.5 的可读线。只在浅色卡片范围内把这一档压深，深色本来就 6.5 以上不动。 */
      SKIN_SELECTOR + ':not([data-ds-dark-theme]) [class*="sidebarCol"],',
      SKIN_SELECTOR + ':not([data-ds-dark-theme]) [class*="centerCol"],',
      SKIN_SELECTOR + ':not([data-ds-dark-theme]) [data-rightbar-col] {',
      "  --dsw-alias-label-tertiary: #666a72;",
      "}",
      /* 外缘 8px、列间 8px：窗口边缘那一道留在卡片自己身上，列与列之间的缝隙由
         「左边列的右外边距 + 右边列的左外边距」各出一份，正文列两侧不再被内缩吃掉。
         宿主给正文列的最小宽度是 400px，之前 4+4 的内缩让它在窄窗 + 开右栏时只剩 388。
         右边和下边要减掉壳层自己那道留白（--capy-shell-gap，默认 0），
         否则 10 + 8 会叠成 18px，窗口四周一圈蓝边就不齐了。 */
      SKIN_SELECTOR + ' [class*="sidebarCol"] { margin: var(--capy-gap) var(--capy-gap) calc(var(--capy-gap) - var(--capy-shell-gap, 0px)) var(--capy-gap) !important; }',
      SKIN_SELECTOR + ' [class*="centerCol"] { margin: var(--capy-gap) 0 calc(var(--capy-gap) - var(--capy-shell-gap, 0px)) 0 !important; }',
      /* 右侧栏只在有宽度时才画卡片，否则会剩一块 0 宽的高亮条 */
      SKIN_SELECTOR + ' [data-rightbar-col] { margin: var(--capy-gap) calc(var(--capy-gap) - var(--capy-shell-gap, 0px)) calc(var(--capy-gap) - var(--capy-shell-gap, 0px)) var(--capy-gap) !important; background: transparent !important; box-shadow: none !important; overflow: visible !important; }',
      /* 侧栏收成抽屉时左边没人交外边距，正文卡片自己补到 8px；右栏收起时同理补右边，
         否则窗口左右一边 8 一边 4。折叠状态读宿主写在外框上的 data- 属性，不自己算窗口宽度。 */
      SKIN_SELECTOR + ' [data-slot="root"] > [class*="frame"][data-sidebar-collapsed="true"] [class*="centerCol"] {',
      "  margin-left: calc(var(--capy-gap) - var(--capy-shell-gap, 0px)) !important;",
      "}",
      SKIN_SELECTOR + ' [data-slot="root"] > [class*="frame"][data-rightbar-collapsed="true"] [class*="centerCol"] {',
      "  margin-right: calc(var(--capy-gap) - var(--capy-shell-gap, 0px)) !important;",
      "}",

      /* 左栏根节点按「列宽」定宽，比卡片宽 12px，右侧 12px 连同它自己的 8px 内边距
         一起被卡片裁掉，内容看起来贴着右边。这里只夹上限、不改宽度本身：
         max-width 让它收到卡片宽度内，padding 保住；不动 width 是为了不打断宿主
         收起/展开时对 width 的过渡。锚点用 sidebar 插槽的 data-slot，_root 是宿主
         CSS Modules 的通用后缀，裸后代选择器会误伤左栏里其它包的 *_root。 */
      SKIN_SELECTOR + ' [class*="sidebarCol"] [data-slot="sidebar"] > [class*="_root"] { max-width: 100% !important; box-sizing: border-box !important; }',
      /* 输入框上方那道渐隐遮罩是宿主写死的纯白，深色卡看不出、浅色预设里就成了一条白带，
         换成卡片底色，遮罩该起的作用（挡住滚上来的内容）不变。 */
      SKIN_SELECTOR + ' [class*="composerSeat"] {',
      "  background-image: linear-gradient(rgba(0, 0, 0, 0) 0px, var(--capy-surface) 28px) !important;",
      "}",
      /* 插件管理页：标题条按页面底色刷、内容区却被另一层"卡片色"托着，
         两者之间露出一条色带接缝。这里把标题条和内容区统一成卡片底色。 */
      SKIN_SELECTOR + ' [data-plugin-panel],',
      SKIN_SELECTOR + ' [data-plugin-body],',
      SKIN_SELECTOR + ' [class*="pageBar"]::before { background: var(--capy-surface) !important; }',
      /* 文件浏览器这一页自己刷了纯白（深色是纯灰）的整页底，彩色预设下会在卡片里留一块白板、
         四周竖边和卡片底色断层。把它拉回卡片底色，只认这一页自己的根容器。 */
      SKIN_SELECTOR + ' [class*="centerCol"] .dfx-root { background-color: var(--capy-surface) !important; }',

      /* 抽屉模式下左栏是浮层，不参与画布留白 */
      SKIN_SELECTOR + ' div[data-sidebar-drawer] [class*="sidebarCol"] {',
      "  margin: 0 !important;",
      "  border-radius: 0 var(--capy-radius) var(--capy-radius) 0 !important;",
      "}",

      /* 右侧栏面板就是那条列的卡片本身：四边贴满列的盒子（左/右/上/下都 0、宽度交给盒子），
         圆角和底色直接接管。宽度不能写死 —— 宿主给的 --dsh-sidebar-right-panel-width 等于
         列轨道宽，比列盒子还宽 8px，写死就会盖掉正文卡片一条边、右缘多让出一截。 */
      /* 选择器写长是必要的：别的壳层皮肤用 body[...] [data-rightbar-col] [data-sidebar-right-panel]
         带 !important 抢同一个元素的 right/bottom/background，同级比不过就白写。 */
      "html body[" + SKIN_ATTR + '] [data-rightbar-col] [data-sidebar-right-session][data-sidebar-right-panel]' +
        ':not([data-sidebar-right-panel="fullscreen"]) {',
      "  top: 0 !important;",
      "  right: 0 !important;",
      "  bottom: 0 !important;",
      "  left: 0 !important;",
      "  width: auto !important;",
      "  border-radius: var(--capy-radius) !important;",
      "  background: var(--capy-surface) !important;",
      "  box-shadow: var(--capy-shadow) !important;",
      "}",
      /* 全屏态是「这块面板占满整窗」，宿主的绝对定位会差出几像素（左边出去、右边留一条画布），
         改成固定定位铺满视口，四边都不留缝。 */
      SKIN_SELECTOR + ' [data-rightbar-col] [data-sidebar-right-panel="fullscreen"] {',
      "  position: fixed !important;",
      "  top: 0 !important;",
      "  right: 0 !important;",
      "  bottom: 0 !important;",
      "  left: 0 !important;",
      "  width: auto !important;",
      "  border-radius: 0 !important;",
      "}",
      /* 抽屉里浮着的 dock 窗格各自一块小圆角，避免直角压在卡片上 */
      SKIN_SELECTOR + ' [data-rightbar-col] [data-dockkit-pane],',
      SKIN_SELECTOR + ' [data-rightbar-col] [data-dockkit-host="dock"],',
      SKIN_SELECTOR + ' [data-rightbar-col] [data-dockkit-column] {',
      "  border-radius: var(--capy-radius-inner) !important;",
      "}",

      /* ---------------- 4. 设置页 ---------------- */
      ".capy-sec { padding: 20px 24px 28px; max-width: 780px; display: flex; flex-direction: column; gap: 16px; box-sizing: border-box; }",
      ".capy-sec__head { display: flex; flex-direction: column; gap: 4px; }",
      ".capy-sec__title { margin: 0; font-size: 15px; line-height: 22px; font-weight: 600; color: var(--dsw-alias-label-primary); }",
      ".capy-sec__desc { margin: 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); }",
      ".capy-sec__foot { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }",
      /* 五套预设是固定数量：卡宽 96 时设置弹窗里只能排四张，第二行孤零零剩一张。
         收到 88 刚好一行五张，再窄就退成 3+2，不会落到 4+1。 */
      ".capy-presets { display: grid; grid-template-columns: repeat(auto-fit, minmax(88px, 1fr)); gap: 12px; }",
      ".capy-tile { appearance: none; -webkit-appearance: none; box-sizing: border-box; width: auto; min-width: 0; display: flex; flex-direction: column; gap: 8px; padding: 8px; font: inherit; font-size: 13px; line-height: 18px; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 10px; cursor: pointer; text-align: left; transition: background-color 120ms ease-out, border-color 120ms ease-out; }",
      ".capy-tile:hover { background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l3); }",
      ".capy-tile:active { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, var(--dsw-alias-bg-layer-1)); }",
      ".capy-tile:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }",
      ".capy-tile.is-on { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, var(--dsw-alias-bg-layer-1)); }",
      ".capy-tile__pane { box-sizing: border-box; height: 64px; border-radius: 8px; background: var(--p-canvas); padding: 5px; display: flex; gap: 3px; }",
      ".capy-tile__col { background: var(--p-card); border-radius: 4px; box-shadow: 0 1px 2px rgba(17, 20, 28, 0.10); }",
      ".capy-tile__col--side { width: 24%; }",
      ".capy-tile__col--main { flex: 1 1 auto; }",
      ".capy-tile__col--rail { width: 11%; }",
      ".capy-tile__label { display: flex; align-items: center; gap: 6px; }",
      ...TILE_COLOR_CSS,
      ".capy-sec__warn { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-error, #c4342a); }",
      '@media (prefers-reduced-motion: reduce) { .capy-tile { transition: none !important; } }',
    ].join("\n");

    // 模块一加载就先把样式和皮肤标记挂上，避免首屏先看到原生界面再“跳”成卡片。
    // 后面的 ctx.effect 只管卸载时清理，不再重复创建。
    (function primeSkin() {
      if (typeof document === "undefined" || !document.head) return;
      if (!document.getElementById(STYLE_ID)) {
        const early = document.createElement("style");
        early.id = STYLE_ID;
        early.dataset.plugin = NS;
        early.textContent = CSS;
        document.head.appendChild(early);
      }
      if (!document.body) return;
      document.body.setAttribute(SKIN_ATTR, "");
      let preset = "default";
      try {
        const stored = window.localStorage.getItem(STORE_KEY);
        if (PRESET_ORDER.indexOf(stored) >= 0) preset = stored;
      } catch (error) {
        /* 隐私模式读不到就走默认 */
      }
      document.body.setAttribute(PRESET_ATTR, preset);
    })();

    function normalizePreset(value) {
      return PRESET_ORDER.indexOf(value) >= 0 ? value : null;
    }

    // 只认"用户显式选过的那一层"（snapshot.user）；合并后的快照（snapshot.value）
    // 里带着 schema 默认值，读它等于把"没选过"当成"选了默认"，本地缓存会被一路顶掉。
    function readConfigPreset(scope) {
      let snap = null;
      try {
        snap = scope && typeof scope.getSnapshot === "function" ? scope.getSnapshot() : null;
      } catch (error) {
        return null;
      }
      if (!snap) return null;
      return normalizePreset(snap.user ? snap.user.preset : undefined);
    }

    function hasUserPreset(scope) {
      try {
        const snap = scope && typeof scope.getSnapshot === "function" ? scope.getSnapshot() : null;
        return !!(snap && snap.user && normalizePreset(snap.user.preset));
      } catch (error) {
        return false;
      }
    }

    function readStoredPreset() {
      try {
        return normalizePreset(window.localStorage.getItem(STORE_KEY));
      } catch (error) {
        return null;
      }
    }

    function writeStoredPreset(preset) {
      try {
        window.localStorage.setItem(STORE_KEY, preset);
      } catch (error) {
        /* 隐私模式写不进去时不影响当前会话的显示 */
      }
    }

    // 设置是唯一真源，本地缓存只负责首屏抢在设置就绪之前把颜色画上，
    // 以及把"设置里还没写入过"的老存档提上去（见 apply 里的迁移）。
    // 缓存里的值一律过白名单，写坏了的存档只会退回默认，不会把界面画成没有配色。
    function resolvePreset(scope) {
      return readConfigPreset(scope) || readStoredPreset() || "default";
    }

    function writePreset(scope, preset) {
      if (scope && typeof scope.set === "function") return scope.set("preset", preset);
      return scope.mutate([{ op: "set", path: ["preset"], value: preset }]);
    }

    function paintPreset(preset) {
      const body = document.body;
      if (!body) return;
      body.setAttribute(SKIN_ATTR, "");
      body.setAttribute(PRESET_ATTR, preset);
    }

    function clearPaint() {
      const body = document.body;
      if (!body) return;
      body.removeAttribute(SKIN_ATTR);
      body.removeAttribute(PRESET_ATTR);
    }

    function pickLocale(services) {
      try {
        return services && services.locale ? services.locale : null;
      } catch (error) {
        return null;
      }
    }

    function makeTranslate(services) {
      const locale = pickLocale(services);
      let bound = null;
      if (locale && typeof locale.bind === "function") {
        try {
          bound = locale.bind(NS);
        } catch (error) {
          bound = null;
        }
      }
      return function t(key) {
        if (typeof bound === "function") {
          try {
            const text = bound(key);
            if (typeof text === "string" && text.length > 0 && text !== key) return text;
          } catch (error) {
            /* 落到本地字典 */
          }
        }
        return FALLBACK[key] || key;
      };
    }

    function presetLabelKey(preset) {
      if (preset === "mist") return "presetMist";
      if (preset === "moss") return "presetMoss";
      if (preset === "vine") return "presetVine";
      if (preset === "clay") return "presetClay";
      return "presetDefault";
    }

    function PresetTile(props) {
      const { preset, label, selected, onPick } = props;
      return React.createElement(
        "button",
        {
          type: "button",
          className: "capy-tile" + (selected ? " is-on" : ""),
          "data-preset": preset,
          role: "radio",
          "aria-checked": selected ? "true" : "false",
          tabIndex: selected ? 0 : -1,
          onClick: function () {
            onPick(preset);
          },
        },
        React.createElement(
          "span",
          { className: "capy-tile__pane", "aria-hidden": "true" },
          React.createElement("span", { className: "capy-tile__col capy-tile__col--side" }),
          React.createElement("span", { className: "capy-tile__col capy-tile__col--main" }),
          React.createElement("span", { className: "capy-tile__col capy-tile__col--rail" })
        ),
        React.createElement(
          "span",
          { className: "capy-tile__label" },
          React.createElement("span", null, label)
        )
      );
    }

    function PresetSection(props) {
      const scope = props.scope;
      const t = props.t;
      const groupRef = React.useRef(null);
      const [preset, setPreset] = React.useState(function () {
        return resolvePreset(scope);
      });
      // 设置没落盘时给一句提示：光把颜色退回去，人只会以为"点了没反应"
      const [saveFailed, setSaveFailed] = React.useState(false);

      React.useEffect(function () {
        let unsubscribe = null;
        try {
          unsubscribe = scope.subscribe(function () {
            setPreset(resolvePreset(scope));
          });
        } catch (error) {
          unsubscribe = null;
        }
        return function () {
          if (typeof unsubscribe === "function") unsubscribe();
        };
      }, [scope]);

      const onPick = function (next) {
        const previous = preset;
        if (previous === next) return;
        setSaveFailed(false);
        writeStoredPreset(next);
        setPreset(next);

        // 设置被拒绝时客户端会自己拉回旧配置，这里也把乐观变化退回去，
        // 免得界面显示的是一个"其实没存上"的颜色。
        const rollback = function () {
          setPreset(previous);
          writeStoredPreset(previous);
          setSaveFailed(true);
        };

        let result = null;
        try {
          result = writePreset(scope, next);
        } catch (error) {
          console.warn("[" + NS + "] 预设没能写进设置", error);
          rollback();
          return;
        }
        // 宿主在"服务端拒绝"时是 resolve(false)，不是 reject，两个都要接住
        if (result && typeof result.then === "function") {
          result.then(
            function (ok) {
              if (ok === false) {
                console.warn("[" + NS + "] 预设没能写进设置（被拒绝）");
                rollback();
              }
            },
            function (error) {
              console.warn("[" + NS + "] 预设没能写进设置", error);
              rollback();
            }
          );
        }
      };

      // 单选组的标准键盘操作：左右上下切换，Home/End 跳到首尾
      const onKeyDown = function (event) {
        const nav = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];
        if (nav.indexOf(event.key) < 0) return;
        event.preventDefault();
        const idx = PRESET_ORDER.indexOf(preset);
        let next = idx < 0 ? 0 : idx;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (next + 1) % PRESET_ORDER.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (next - 1 + PRESET_ORDER.length) % PRESET_ORDER.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = PRESET_ORDER.length - 1;
        const target = PRESET_ORDER[next];
        onPick(target);
        const node = groupRef.current && groupRef.current.querySelector('[data-preset="' + target + '"]');
        if (node && typeof node.focus === "function") node.focus();
      };

      return React.createElement(
        "div",
        { className: "capy-sec" },
        React.createElement(
          "div",
          { className: "capy-sec__head" },
          React.createElement("h2", { className: "capy-sec__title" }, t("title")),
          React.createElement("p", { className: "capy-sec__desc" }, t("desc"))
        ),
        React.createElement(
          "div",
          {
            className: "capy-presets",
            role: "radiogroup",
            "aria-label": t("presetGroup"),
            ref: groupRef,
            onKeyDown: onKeyDown,
          },
          PRESET_ORDER.map(function (id) {
            return React.createElement(PresetTile, {
              key: id,
              preset: id,
              label: t(presetLabelKey(id)),
              selected: preset === id,
              onPick: onPick,
            });
          })
        ),
        saveFailed
          ? React.createElement(
              "p",
              { className: "capy-sec__warn", role: "status", "aria-live": "polite" },
              t("saveFailed")
            )
          : null,
        React.createElement("p", { className: "capy-sec__foot" }, t("footnote"))
      );
    }

    function apply(ctx) {
      const services = ctx;

      ctx.effect(function () {
        let style = document.getElementById(STYLE_ID);
        if (!style) {
          style = document.createElement("style");
          style.id = STYLE_ID;
          style.dataset.plugin = NS;
          style.textContent = CSS;
          document.head.appendChild(style);
        }
        return function () {
          style.remove();
        };
      }, "dsh-capybara-theme: skin stylesheet");

      // 设置接口拿不到时（老宿主、接口改名）也要把配色画上，不要整块皮肤跟着消失
      let scope = null;
      try {
        scope = services.configForms.get(SETTINGS_NAMESPACE);
      } catch (error) {
        console.warn("[" + NS + "] 读不到设置接口，这轮只上配色、不挂设置项", error);
      }

      ctx.effect(function () {
        paintPreset(resolvePreset(scope));
        let unsubscribe = null;
        if (scope) {
          try {
            unsubscribe = scope.subscribe(function () {
              paintPreset(resolvePreset(scope));
            });
          } catch (error) {
            unsubscribe = null;
          }
          // 老版本只在本地缓存里存过选择，这里补写一次设置，让之后两边口径一致。
          // 只在设置里还没有"用户显式选过"的值时才补；已经被配置文件写过的不该被缓存盖掉。
          if (!hasUserPreset(scope)) {
            const stored = readStoredPreset();
            if (stored) {
              try {
                const result = writePreset(scope, stored);
                if (result && typeof result.then === "function") {
                  result.then(function () {}, function () {});
                }
              } catch (error) {
                /* 设置服务不可用时继续用缓存，界面照常 */
              }
            }
          }
        }
        return function () {
          if (typeof unsubscribe === "function") unsubscribe();
          clearPaint();
        };
      }, "dsh-capybara-theme: preset attribute");


      const t = makeTranslate(services);

      ctx.effect(function () {
        const locale = pickLocale(services);
        if (!locale || typeof locale.register !== "function") return;
        const dispose = locale.register(NS, { zh: ZH, en: EN });
        return function () {
          if (typeof dispose === "function") dispose();
        };
      }, "dsh-capybara-theme: locale");

      if (scope) {
        /* 注册挂在自己的 effect 里：皮肤被卸载（或设置页那个插槽重新声明）时，
           这一项跟着一起摘掉，不会在设置页留下一个点开是空白的分区。
           slots.inject 自己返回的就是清理函数，这里显式接住并交回去。 */
        ctx.effect(function () {
          const off = services.slots.inject("settings.section", function () {
            return services.slots.register(
              {
                name: "settings.section",
                id: "capybara-theme",
                order: 15,
                label: function () {
                  return t("nav");
                },
                locale: NS,
                inject: function () {
                  return { scope: scope, t: t };
                },
              },
              PresetSection
            );
          });
          return function () {
            if (typeof off === "function") off();
          };
        }, "dsh-capybara-theme: settings section");
      }
    }

    return {
      inject: ["slots", "configForms", "locale"],
      apply: apply,
      // 给 scripts/check.mjs 用的静态自检数据（宿主不读，改动配色后用它核对各处是否对得上）
      __capyCheck: {
        presetOrder: PRESET_ORDER,
        palette: PALETTE,
        css: CSS,
        locales: { zh: ZH, en: EN },
      },
    };
  },
});
