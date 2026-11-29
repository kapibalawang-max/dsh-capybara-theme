#!/usr/bin/env node
// 静态自检：把"配色只写一份""预设清单只有一处""宿主锚点还在""文案三处一致"
// 这些靠人记的规矩变成断言。改完配色或加预设先跑 `npm run check`。
//
// 它不启动浏览器，检查的是"生成出来的那一份"：client.js 自己导出的 __capyCheck
// 里的 CSS 与调色板，加上 index.js / locale/*.json / package.json / cordis.patch.yml
// 之间的对账。

import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");

const failures = [];
const passes = [];

function check(name, fn) {
  try {
    const detail = fn();
    passes.push(detail ? `${name} — ${detail}` : name);
  } catch (error) {
    failures.push(`${name} — ${error && error.message ? error.message : error}`);
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function readText(rel) {
  return readFileSync(join(root, rel), "utf8");
}

function readJson(rel) {
  return JSON.parse(readText(rel));
}

// ---- 1. 把 client.js 装进一个假模块容器，拿到它导出的自检数据 ----
async function loadClient() {
  let captured = null;
  globalThis.window = {
    __ModuleLoader__: {
      load(spec) {
        captured = spec;
      },
    },
  };
  await import(pathToFileURL(join(root, "client.js")).href);
  assert(captured && typeof captured.factory === "function", "client.js 没有走 __ModuleLoader__.load 注册");
  assert(captured.id === "dsh-capybara-theme", `模块 id 变成了 ${captured.id}`);
  const exported = captured.factory(function stubRequire(name) {
    assert(name === "react", `client.js 引入了未声明的依赖 ${name}`);
    return {
      createElement() {
        return null;
      },
      useState: (value) => [typeof value === "function" ? value() : value, () => {}],
      useEffect() {},
      useRef: () => ({ current: null }),
    };
  });
  assert(exported && exported.__capyCheck, "client.js 没有导出 __capyCheck（自检数据丢了）");
  return { exported, internals: exported.__capyCheck, source: readText("client.js") };
}

const { exported, internals, source } = await loadClient();
const { presetOrder, palette, css, locales } = internals;
const pkg = readJson("package.json");
const indexSource = readText("index.js");
const zhJson = readJson("locale/zh.json");
const enJson = readJson("locale/en.json");

// ---- 2. 预设清单只有一处 ----
check("预设清单：client 与 index.js 一致", () => {
  const match = indexSource.match(/PRESETS\s*=\s*\[([^\]]*)\]/);
  assert(match, "index.js 里找不到 PRESETS");
  const list = match[1]
    .split(",")
    .map((s) => s.trim().replace(/^["']|["']$/g, ""))
    .filter(Boolean);
  assert(
    JSON.stringify(list) === JSON.stringify(presetOrder),
    `index.js PRESETS=${JSON.stringify(list)}，client PRESET_ORDER=${JSON.stringify(presetOrder)}`
  );
  const keys = Object.keys(palette);
  assert(JSON.stringify(keys) === JSON.stringify(presetOrder), `调色板里多了或少了：${keys.join(",")}`);
  return `${presetOrder.length} 套`;
});

check("预设清单：每套都有中英文案", () => {
  const camel = (name) => "preset" + name[0].toUpperCase() + name.slice(1);
  for (const name of presetOrder) {
    for (const [tag, dict] of [
      ["zh", locales.zh],
      ["en", locales.en],
    ]) {
      const text = dict[camel(name)];
      assert(typeof text === "string" && text.trim().length > 0, `${tag} 少了 ${camel(name)}`);
    }
    assert(typeof zhJson[camel(name)] === "string" && zhJson[camel(name)].length > 0, `locale/zh.json 少了 ${camel(name)}`);
    assert(typeof enJson[camel(name)] === "string" && enJson[camel(name)].length > 0, `locale/en.json 少了 ${camel(name)}`);
  }
  return "齐";
});

// ---- 3. 配色令牌与磁贴颜色都来自同一份调色板 ----
check("配色：令牌规则由调色板生成", () => {
  for (const name of presetOrder) {
    const pair = palette[name];
    for (const [mode, set] of [
      ["light", pair.light],
      ["dark", pair.dark],
    ]) {
      for (const [slot, value] of Object.entries(set)) {
        assert(
          new RegExp("--capy-" + slot + ":\\s*" + value + "\\b", "i").test(css),
          `${name}/${mode}/${slot} 的值 ${value} 没出现在 CSS 里`
        );
      }
    }
  }
  const base = palette.default.light;
  assert(css.includes("--capy-canvas: " + base.canvas), "基础令牌的卡片外框色与调色板默认值不一致");
  assert(css.includes("--capy-surface: " + base.surface), "基础令牌的卡片底色与调色板默认值不一致");
  return "双主题 × " + presetOrder.length + " 套";
});

check("配色：磁贴色块没有第二份手抄值", () => {
  const panes = [...css.matchAll(/--p-canvas:\s*(#[0-9a-fA-F]{6})/g)].map((m) => m[1].toLowerCase());
  const allowed = new Set();
  for (const pair of Object.values(palette)) {
    allowed.add(pair.light.canvas.toLowerCase());
    allowed.add(pair.dark.canvas.toLowerCase());
  }
  assert(panes.length === presetOrder.length * 2, `磁贴色块应有 ${presetOrder.length * 2} 条，实际 ${panes.length} 条`);
  const stray = panes.filter((hex) => !allowed.has(hex));
  assert(stray.length === 0, `磁贴里出现了调色板之外的颜色：${[...new Set(stray)].join(", ")}`);
  const cards = [...css.matchAll(/--p-card:\s*(#[0-9a-fA-F]{6})/g)].map((m) => m[1].toLowerCase());
  const allowedCard = new Set();
  for (const pair of Object.values(palette)) {
    allowedCard.add(pair.light.surface.toLowerCase());
    allowedCard.add(pair.dark.surface.toLowerCase());
  }
  const strayCard = cards.filter((hex) => !allowedCard.has(hex));
  assert(strayCard.length === 0, `磁贴里出现了调色板之外的卡片色：${[...new Set(strayCard)].join(", ")}`);
  return panes.length + " 条";
});

// ---- 4. 不碰别人家的私有变量、宿主锚点还在 ----
check("耦合：没有引用其他皮肤/插件的私有变量", () => {
  const borrowed = source.match(/--cherry-[a-z-]+/g) || [];
  assert(borrowed.length === 0, `还在读别人的变量：${[...new Set(borrowed)].join(", ")}`);
  assert(/--capy-shell-gap/.test(css), "--capy-shell-gap 没声明");
  return "只用 --capy-*";
});

check("锚点：宿主元素标记一个不少", () => {
  const anchors = [
    "data-rightbar-col",
    "data-sidebar-right-panel",
    "data-sidebar-right-session",
    "data-sidebar-right-open",
    "data-dockkit-pane",
    "data-dockkit-column",
    "composerSeat",
    "data-plugin-panel",
    "data-plugin-body",
    "pageBar",
    "data-sidebar-drawer",
    "sidebarCol",
    "centerCol",
    "data-ds-dark-theme",
  ];
  const missing = anchors.filter((a) => !css.includes(a));
  assert(missing.length === 0, `CSS 里少了：${missing.join(", ")}`);
  return anchors.length + " 个";
});

// ---- 5. 早先修掉的坑不许回退 ----
check("回归：写设置失败要退回并提示", () => {
  assert(/if \(ok === false\)/.test(source), "onPick 不再判断宿主返回 false（设置被拒时界面会停在没存上的颜色）");
  assert(/setSaveFailed\(true\)/.test(source), "失败时不再给提示");
  return "已接住 false";
});

check("回归：不许把合并后的默认值当成用户选择", () => {
  const body = source.slice(source.indexOf("function readConfigPreset"), source.indexOf("function hasUserPreset"));
  assert(!/snap\.value/.test(body), "readConfigPreset 又去读了 snap.value（会把默认值当选择，顶掉本地缓存）");
  return "只读 snapshot.user";
});

check("回归：设置接口拿不到也要上配色", () => {
  assert(/try \{\s*scope = services\.configForms\.get/.test(source), "configForms.get 没有兜住异常");
  return "有兜底";
});

// ---- 5b. 2026-11-29 那批「和宿主抢」的修法不许回退 ----
check("覆盖：皮肤规则都挂在 html 前缀下", () => {
  // 宿主深色主题与别的壳层皮肤写 body[data-...]，同为 (0,1,1) 时只靠插入顺序取胜。
  // 皮肤必须再挂一级元素，才能稳定压住宿主的同名令牌。
  const stripped = css.split("html body[data-capy-skin]").join("");
  const bare = stripped.match(/(^|[\s,>])body\[data-capy-skin\]/g) || [];
  assert(bare.length === 0, `还有 ${bare.length} 条规则没挂 html 前缀，加载顺序一变就会被抢回去`);
  assert(css.includes("html body[data-capy-skin]"), "SKIN_SELECTOR 丢了 html 前缀");
  return "全部 (0,1,2) 起";
});

check("裁切：不替宿主决定 overflow", () => {
  assert(!/overflow:\s*hidden\s*!important/.test(css), "又给列加了 overflow:hidden !important，越界的焦点环/下拉会被裁掉");
  return "交给宿主";
});

check("左栏：_root 走插槽锚点，只夹上限不压宽度", () => {
  // 左栏根节点不是 sidebarCol 的直接子节点：中间隔着 sidebar 插槽那层 div（display:contents）。
  // 写成 `sidebarCol > _root` 匹配不到，根节点按列宽多出 12px，右侧内边距就被卡片裁掉了。
  const rule = css.match(/(\[class\*="sidebarCol"\][^{}]*\[class\*="_root"\][^{}]*)\{([^}]*)\}/);
  assert(rule !== null, "找不到左栏根节点规则");
  assert(/\[data-slot="sidebar"\]/.test(rule[1]), "选择器没走 sidebar 插槽锚点，> 那层匹配不到 _root");
  assert(!/(^|[^-])width:\s*\d/.test(rule[2]), "又给左栏根节点压了固定 width，右侧内边距会被挤掉");
  assert(/max-width:\s*100%/.test(rule[2]), "丢了 max-width:100%，根节点会宽出卡片 12px");
  return "夹上限";
});

check("卸载：设置项注册挂在自己的 effect 里", () => {
  const body = source.slice(source.indexOf('services.slots.inject("settings.section"') - 600, source.indexOf('services.slots.inject("settings.section"') + 1200);
  assert(/ctx\.effect\(/.test(body), "settings.section 注册没包进 ctx.effect，卸载后会留下空白分区");
  assert(/typeof off === "function"/.test(body), "没接住 slots.inject 返回的清理函数");
  return "有清理器";
});

check("发布：包不再标 private", () => {
  assert(pkg.private !== true, "package.json 还写着 private:true，装不进插件市场");
  assert(typeof pkg.version === "string" && /^\d+\.\d+\.\d+/.test(pkg.version), `版本号不合规：${pkg.version}`);
  return "v" + pkg.version;
});

// ---- 6. 包与补丁 ----
check("包：发布清单里的文件都在", () => {
  const missing = (pkg.files || []).filter((rel) => !existsSync(join(root, rel)));
  assert(missing.length === 0, `files 里写着但不存在的：${missing.join(", ")}`);
  assert(Array.isArray(pkg.files) && pkg.files.includes("client.js"), "files 里没有 client.js");
  assert(pkg.files.includes("cordis.patch.yml"), "files 里没有 cordis.patch.yml");
  return pkg.files.length + " 项";
});

check("包：exports 指向真实文件", () => {
  for (const [key, target] of Object.entries(pkg.exports || {})) {
    assert(existsSync(join(root, target)), `exports["${key}"] → ${target} 不存在`);
  }
  return Object.keys(pkg.exports || {}).length + " 条";
});

check("包：补丁插入的 id 与包名一致", () => {
  const patch = readText(pkg.dsh.bundle.patch);
  assert(patch.includes("id: " + pkg.name), `补丁里没有 id: ${pkg.name}`);
  assert(pkg.dsh.client.platform === "web", "client.platform 不是 web");
  assert(pkg.dsh.client.inject.includes("@deepseek-ai/dsh-client-ui-settings"), "client.inject 少了设置模块");
  return pkg.name;
});

check("文案：三处键位一致", () => {
  const clientKeys = Object.keys(locales.zh).sort();
  const clientEnKeys = Object.keys(locales.en).sort();
  const jsonZh = Object.keys(zhJson).filter((k) => k !== "meta").sort();
  const jsonEn = Object.keys(enJson).filter((k) => k !== "meta").sort();
  assert(
    JSON.stringify(clientKeys) === JSON.stringify(clientEnKeys),
    `中英文键位不一致：${clientKeys.filter((k) => !clientEnKeys.includes(k)).join(", ")}`
  );
  assert(
    JSON.stringify(clientKeys) === JSON.stringify(jsonZh),
    `locale/zh.json 与代码里的中文键位不一致：${jsonZh.filter((k) => !clientKeys.includes(k)).join(", ")}`
  );
  assert(
    JSON.stringify(clientKeys) === JSON.stringify(jsonEn),
    `locale/en.json 与代码里的英文键位不一致：${jsonEn.filter((k) => !clientKeys.includes(k)).join(", ")}`
  );
  const missingMeta = ["title", "description"].filter(
    (k) => !zhJson.meta || typeof zhJson.meta[k] !== "string" || !enJson.meta || typeof enJson.meta[k] !== "string"
  );
  assert(missingMeta.length === 0, `meta 少了：${missingMeta.join(", ")}`);
  return clientKeys.length + " 个键";
});

check("设置项：注册形状没变", () => {
  assert(exported.inject && exported.inject.join(",") === "slots,configForms,locale", "inject 声明变了");
  assert(source.includes('"settings.section"'), "没有往 settings.section 里挂");
  assert(/role: "radiogroup"/.test(source) && /"aria-label"/.test(source), "配色分组缺 role/aria-label");
  return "settings.section";
});

// ---- 7. 结果 ----
if (failures.length) {
  console.error(`\n自检未通过：${failures.length} 项。\n`);
  for (const item of failures) console.error("  ✗ " + item);
  console.error(`\n通过 ${passes.length} 项。`);
  process.exit(1);
}

console.log(`自检通过：${passes.length} 项。`);
for (const item of passes) console.log("  ✓ " + item);
