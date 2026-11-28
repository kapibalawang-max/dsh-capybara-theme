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
    // 配色选择的本地存档键。宿主设置表单的取值白名单来自插件宿主侧 schema，
    // 新增预设要等宿主进程重新加载才认识，所以这里以本地存档为准，
    // 设置服务只作为首次的种子与尽力同步。
    const STORE_KEY = "dsh-capybara-theme:preset";
    // 预设清单只保留这一份，设置页的磁贴顺序也从它取，避免多处各写一份后走样
    const PRESET_ORDER = ["default", "mist", "moss", "vine", "clay"];

    const FALLBACK = {
      nav: "原生改造",
      title: "原生改造",
      desc: "为界面选择一套配色。",
      presetDefault: "默认",
      presetMist: "雾蓝",
      presetMoss: "苔绿",
      presetVine: "藤紫",
      presetClay: "陶橙",
      footnote: "选好立即生效，无需刷新。",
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
      footnote: "选好立即生效，无需刷新。",
    };

    const EN = {
      nav: "Native Deep Dive",
      title: "Native Deep Dive",
      desc: "Pick a color set for the interface.",
      presetDefault: "Default",
      presetMist: "Mist",
      presetMoss: "Moss",
      presetVine: "Wisteria",
      presetClay: "Clay",
      footnote: "Takes effect immediately — no refresh needed.",
    };

    const CSS = [
      /* ---------------- 1. 配色令牌 ---------------- */
      "body[" + SKIN_ATTR + "] {",
      "  --capy-radius: 14px;",
      "  --capy-radius-inner: 10px;",
      "  --capy-radius-sm: 6px;",
      "  --capy-gap: 8px;",
      "  --capy-canvas: #dfe3ea;",
      "  --capy-surface: #ffffff;",
      "  --capy-shadow: inset 0 0 0 0.5px rgba(17, 20, 28, 0.05), 0 1px 2px rgba(17, 20, 28, 0.04), 0 10px 24px rgba(17, 20, 28, 0.05);",
      "  --capy-sheen: linear-gradient(180deg, rgba(255, 255, 255, 0) 0%, rgba(17, 20, 28, 0.018) 100%);",
      "}",
      "body[" + SKIN_ATTR + "][data-ds-dark-theme] {",
      "  --capy-canvas: #08090b;",
      "  --capy-surface: #1c2027;",
      "  --capy-shadow: inset 0 0 0 0.5px rgba(255, 255, 255, 0.11), 0 14px 30px rgba(0, 0, 0, 0.55);",
      "  --capy-sheen: linear-gradient(180deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0) 47%);",
      "}",
      /* 预设不只染外框，卡片底色也跟着走一档，换配色才看得出整体在变 */
      "body[" + SKIN_ATTR + '][' + PRESET_ATTR + '="mist"] { --capy-canvas: #c2e5ff; --capy-surface: #e6f1ff; }',
      "body[" + SKIN_ATTR + '][' + PRESET_ATTR + '="mist"][data-ds-dark-theme] { --capy-canvas: #0d1520; --capy-surface: #17212f; }',
      "body[" + SKIN_ATTR + '][' + PRESET_ATTR + '="moss"] { --capy-canvas: #c4e8d1; --capy-surface: #e6f5ea; }',
      "body[" + SKIN_ATTR + '][' + PRESET_ATTR + '="moss"][data-ds-dark-theme] { --capy-canvas: #0e1512; --capy-surface: #17221c; }',
      "body[" + SKIN_ATTR + '][' + PRESET_ATTR + '="vine"] { --capy-canvas: #e1d9ff; --capy-surface: #f0e9ff; }',
      "body[" + SKIN_ATTR + '][' + PRESET_ATTR + '="vine"][data-ds-dark-theme] { --capy-canvas: #14121f; --capy-surface: #221b2e; }',
      "body[" + SKIN_ATTR + '][' + PRESET_ATTR + '="clay"] { --capy-canvas: #ffdfb5; --capy-surface: #ffeddb; }',
      "body[" + SKIN_ATTR + '][' + PRESET_ATTR + '="clay"][data-ds-dark-theme] { --capy-canvas: #17120e; --capy-surface: #261c13; }',

      /* 选中文字也用主题色，避免落到系统默认亮蓝 */
      "body[" + SKIN_ATTR + "] ::selection { background: color-mix(in srgb, var(--dsw-alias-brand-primary, #3b6cf6) 26%, transparent); }",

      /* ---------------- 2. 画布：外框留 8px、列间留 8px ---------------- */
      "body[" + SKIN_ATTR + '] div:has(> [data-rightbar-col]) {',
      "  box-sizing: border-box !important;",
      "  padding: var(--capy-gap) calc(var(--capy-gap) / 2) !important;",
      "  gap: 0 !important;",
      "  background: var(--capy-canvas) !important;",
      "}",

      /* ---------------- 3. 三张卡片 ---------------- */
      "body[" + SKIN_ATTR + '] [class*="sidebarCol"],',
      "body[" + SKIN_ATTR + '] [class*="centerCol"],',
      "body[" + SKIN_ATTR + '] [data-rightbar-col] {',
      "  --dsw-alias-bg-base: var(--capy-surface);",
      "  --dsw-specific-sidebar-fill: var(--capy-surface);",
      "  --dsw-radius-panel: var(--capy-radius-inner);",
      "  --dsw-radius-xl: var(--capy-radius);",
      "  --dsw-radius-lg: var(--capy-radius-inner);",
      "  --dsw-radius-md: 8px;",
      "  --dsw-radius-sm: var(--capy-radius-sm);",
      "  margin: 0 calc(var(--capy-gap) / 2) !important;",
      "  background-color: var(--capy-surface) !important;",
      "  background-image: var(--capy-sheen) !important;",
      "  box-shadow: var(--capy-shadow) !important;",
      "  border: 0 !important;",
      "  border-radius: var(--capy-radius) !important;",
      "  overflow: hidden !important;",
      "}",

      /* 左栏根节点原先按列宽定宽（比卡片宽 8px），右侧被卡片裁掉，
         导致内容右贴边。这里让它回到卡片宽度，左右留白对称。 */
      "body[" + SKIN_ATTR + '] [class*="sidebarCol"] [class*="_root"] { width: 100% !important; max-width: 100% !important; box-sizing: border-box !important; }',
      /* 插件管理页：标题条按页面底色刷、内容区却被另一层"卡片色"托着，
         两者之间露出一条色带接缝。这里把标题条和内容区统一成卡片底色。 */
      "body[" + SKIN_ATTR + '] [data-plugin-panel],',
      "body[" + SKIN_ATTR + '] [data-plugin-body],',
      "body[" + SKIN_ATTR + '] [class*="pageBar"]::before { background: var(--capy-surface) !important; }',

      /* 抽屉模式下左栏是浮层，不参与画布留白 */
      "body[" + SKIN_ATTR + '] div[data-sidebar-drawer] [class*="sidebarCol"] {',
      "  margin: 0 !important;",
      "  border-radius: 0 var(--capy-radius) var(--capy-radius) 0 !important;",
      "}",

      /* 右侧栏面板自身也收在同一条圆角里 */
      "body[" + SKIN_ATTR + '] [data-rightbar-col] [data-dockkit-pane],',
      "body[" + SKIN_ATTR + '] [data-rightbar-col] [data-dockkit-host="dock"],',
      "body[" + SKIN_ATTR + '] [data-rightbar-col] [data-dockkit-column] {',
      "  border-radius: var(--capy-radius-inner) !important;",
      "}",

      /* ---------------- 4. 设置页 ---------------- */
      ".capy-sec { padding: 20px 24px 28px; max-width: 780px; display: flex; flex-direction: column; gap: 16px; box-sizing: border-box; }",
      ".capy-sec__head { display: flex; flex-direction: column; gap: 4px; }",
      ".capy-sec__title { margin: 0; font-size: 15px; line-height: 22px; font-weight: 600; color: var(--dsw-alias-label-primary); }",
      ".capy-sec__desc { margin: 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); }",
      ".capy-sec__foot { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }",
      ".capy-presets { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }",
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
      '.capy-tile[data-preset="default"] .capy-tile__pane { --p-canvas: #dfe3ea; --p-card: #ffffff; }',
      '.capy-tile[data-preset="mist"] .capy-tile__pane { --p-canvas: #c2e5ff; --p-card: #e6f1ff; }',
      '.capy-tile[data-preset="moss"] .capy-tile__pane { --p-canvas: #c4e8d1; --p-card: #e6f5ea; }',
      '.capy-tile[data-preset="vine"] .capy-tile__pane { --p-canvas: #e1d9ff; --p-card: #f0e9ff; }',
      '.capy-tile[data-preset="clay"] .capy-tile__pane { --p-canvas: #ffdfb5; --p-card: #ffeddb; }',
      'body[data-ds-dark-theme] .capy-tile[data-preset="default"] .capy-tile__pane { --p-canvas: #08090b; --p-card: #1c2027; }',
      'body[data-ds-dark-theme] .capy-tile[data-preset="mist"] .capy-tile__pane { --p-canvas: #0d1520; --p-card: #17212f; }',
      'body[data-ds-dark-theme] .capy-tile[data-preset="moss"] .capy-tile__pane { --p-canvas: #0e1512; --p-card: #17221c; }',
      'body[data-ds-dark-theme] .capy-tile[data-preset="vine"] .capy-tile__pane { --p-canvas: #14121f; --p-card: #221b2e; }',
      'body[data-ds-dark-theme] .capy-tile[data-preset="clay"] .capy-tile__pane { --p-canvas: #17120e; --p-card: #261c13; }',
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

    function readConfigPreset(scope) {
      let value = null;
      try {
        const snap = scope && typeof scope.getSnapshot === "function" ? scope.getSnapshot() : null;
        value = snap ? snap.value : null;
      } catch (error) {
        value = null;
      }
      const preset = value && value.preset;
      return PRESET_ORDER.indexOf(preset) >= 0 ? preset : "default";
    }

    function readStoredPreset() {
      try {
        const value = window.localStorage.getItem(STORE_KEY);
        return PRESET_ORDER.indexOf(value) >= 0 ? value : null;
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

    function resolvePreset(scope) {
      return readStoredPreset() || readConfigPreset(scope);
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
        writeStoredPreset(next);
        setPreset(next);
        try {
          const result = scope.mutate([{ op: "set", path: ["preset"], value: next }]);
          if (result && typeof result.catch === "function") result.catch(function () {});
        } catch (error) {
          /* 设置服务拒绝写入时保持原值 */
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
          { className: "capy-presets", role: "radiogroup", ref: groupRef, onKeyDown: onKeyDown },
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

      const scope = services.configForms.get(SETTINGS_NAMESPACE);

      ctx.effect(function () {
        paintPreset(resolvePreset(scope));
        let unsubscribe = null;
        try {
          unsubscribe = scope.subscribe(function () {
            paintPreset(resolvePreset(scope));
          });
        } catch (error) {
          unsubscribe = null;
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

      services.slots.inject("settings.section", function () {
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
    }

    return {
      inject: ["slots", "configForms", "locale"],
      apply: apply,
    };
  },
});
