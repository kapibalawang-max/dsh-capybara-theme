#!/usr/bin/env node
// 运行时冒烟：在极简 DOM 桩里真正跑一遍 apply()，看它有没有把样式挂上、
// 把配色写到 body、把设置项注册进去，以及卸载时清得干净、拿不到设置接口时
// 不整块炸掉。这些是静态对账看不见的部分。
//
// 跑法：npm run smoke

import { readFileSync } from "node:fs";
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

// ---------- 极简 DOM ----------
function makeElement(tag) {
  const el = {
    tagName: String(tag).toUpperCase(),
    attributes: new Map(),
    children: [],
    style: {},
    className: "",
    textContent: "",
    parentNode: null,
    setAttribute(name, value) {
      this.attributes.set(String(name), String(value));
    },
    getAttribute(name) {
      return this.attributes.has(name) ? this.attributes.get(name) : null;
    },
    hasAttribute(name) {
      return this.attributes.has(name);
    },
    removeAttribute(name) {
      this.attributes.delete(name);
    },
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    },
    removeChild(child) {
      const index = this.children.indexOf(child);
      if (index >= 0) this.children.splice(index, 1);
      child.parentNode = null;
      return child;
    },
    remove() {
      if (this.parentNode) this.parentNode.removeChild(this);
    },
    addEventListener() {},
    removeEventListener() {},
    focus() {},
    querySelectorAll() {
      return [];
    },
    querySelector() {
      return null;
    },
  };
  // id 与 attributes 互通（client.js 用 el.id = STYLE_ID）
  Object.defineProperty(el, "id", {
    get() {
      return this.attributes.has("id") ? this.attributes.get("id") : "";
    },
    set(value) {
      this.attributes.set("id", String(value));
    },
  });
  // dataset 与属性互通，跟浏览器一致（client.js 用 dataset.plugin 打来源标记）
  el.dataset = new Proxy(
    {},
    {
      get(_target, prop) {
        const attr = "data-" + String(prop).replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
        const value = el.attributes.get(attr);
        return value === undefined ? undefined : value;
      },
      set(_target, prop, value) {
        const attr = "data-" + String(prop).replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
        el.attributes.set(attr, String(value));
        return true;
      },
      has(_target, prop) {
        const attr = "data-" + String(prop).replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
        return el.attributes.has(attr);
      },
    }
  );
  return el;
}

const head = makeElement("head");
const body = makeElement("body");
const documentStub = {
  head,
  body,
  documentElement: makeElement("html"),
  createElement: makeElement,
  createElementNS: (_ns, tag) => makeElement(tag),
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener() {},
  removeEventListener() {},
  getElementById(id) {
    const find = (node) => {
      if (node.getAttribute && node.getAttribute("id") === id) return node;
      for (const child of node.children || []) {
        const hit = find(child);
        if (hit) return hit;
      }
      return null;
    };
    return find(head) || find(body);
  },
};

const storage = new Map();
const localStorageStub = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: (k) => storage.delete(k),
};

globalThis.document = documentStub;
globalThis.localStorage = localStorageStub;
globalThis.window = {
  localStorage: localStorageStub,
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
};

// ---------- 加载模块 ----------
let captured = null;
globalThis.window.__ModuleLoader__ = {
  load(spec) {
    captured = spec;
  },
};

await import(pathToFileURL(join(root, "client.js")).href);

// 够用的 React 桩：createElement 直接把组件展开成一棵普通对象树，
// 这样测试能"看"到真正渲染出来的结构，而不是拿一个 null 自欺欺人。
function reactStub() {
  const createElement = (type, props, ...children) => {
    const merged = Object.assign({}, props || {});
    if (children.length) merged.children = children.length === 1 ? children[0] : children;
    if (typeof type === "function") return type(merged);
    return {
      type: type,
      attributes: merged,
      className: merged.className,
      children: merged.children,
    };
  };
  return {
    createElement,
    useState: (value) => [typeof value === "function" ? value() : value, () => {}],
    useEffect() {},
    useRef: () => ({ current: null }),
  };
}

function buildContext(options) {
  const opts = options || {};
  const record = {
    styles: [],
    localeRegistrations: [],
    sectionRegistrations: [],
    injectedNames: [],
    effects: [],
    warnings: [],
  };

  const scope = {
    getSnapshot: () =>
      opts.snapshot || { status: "ready", value: {}, base: {}, user: {}, revision: 1, writable: true },
    set: opts.set || (() => Promise.resolve(true)),
    mutate: opts.mutate || (() => Promise.resolve(true)),
    subscribe: () => () => {},
  };

  const services = {
    slots: {
      inject(name, fn) {
        record.injectedNames.push(name);
        record.disposers = record.disposers || [];
        const disposer = fn();
        record.disposers.push(disposer);
        return disposer;
      },
      register(spec, component) {
        record.sectionRegistrations.push({ slot: spec && spec.name, spec, component });
        return () => {
          record.unregistered = (record.unregistered || 0) + 1;
        };
      },
    },
    configForms: {
      get() {
        if (opts.configFormsThrows) throw new Error("设置服务还没就绪");
        return scope;
      },
    },
    locale: {
      register(ns, dict) {
        record.localeRegistrations.push({ ns, dict });
        return () => {};
      },
      bind() {
        return (key) => {
          const dict = record.localeRegistrations[0] ? record.localeRegistrations[0].dict.zh : {};
          return dict[key] || key;
        };
      },
    },
  };

  // 宿主把服务直接挂在 ctx 上（client.js 里 const services = ctx），不是第二个参数
  const ctx = Object.assign({}, services, {
    effect(fn) {
      const disposer = fn();
      record.effects.push(disposer);
      return () => {
        if (typeof disposer === "function") disposer();
      };
    },
  });

  return { ctx, services, record, scope };
}

const originalWarn = console.warn;
console.warn = (...args) => {
  console.warn.args = console.warn.args || [];
  console.warn.args.push(args);
  originalWarn.apply(console, args);
};

const factory = captured.factory(reactStub);
const exported = factory;

// ---------- 1. 模块加载即上皮肤 ----------
check("加载即生效：样式挂上、body 带标记", () => {
  assert(document.getElementById("dsh-capybara-theme-styles"), "样式没挂到 head");
  assert(body.hasAttribute("data-capy-skin"), "body 上没有皮肤标记");
  assert(body.hasAttribute("data-capy-preset"), "body 上没有配色标记");
  const preset = body.getAttribute("data-capy-preset");
  assert(exported.__capyCheck.presetOrder.includes(preset), `配色标记是意料之外的值 ${preset}`);
  return `预设 ${preset}`;
});

check("加载即生效：样式内容就是生成的那份", () => {
  const style = document.getElementById("dsh-capybara-theme-styles");
  const text = style.textContent || "";
  assert(text.length > 1000, `样式太短（${text.length} 字），像是没写进去`);
  assert(text.includes("--capy-canvas"), "样式里没有配色令牌");
  assert(text.includes("data-sidebar-right-panel"), "样式里没有右栏规则");
  return `${text.length} 字`;
});

// ---------- 2. 正常挂载 ----------
check("挂载：注入四个服务、注册设置项、注册文案", () => {
  const { ctx, services, record } = buildContext();
  const dispose = factory.apply(ctx);
  assert(record.injectedNames.includes("settings.section"), "没往设置页挂 section");
  assert(record.sectionRegistrations.length === 1, `设置项注册了 ${record.sectionRegistrations.length} 次`);
  const reg = record.sectionRegistrations[0];
  assert(reg.slot === "settings.section", `槽位名是 ${reg.slot}`);
  assert(reg.spec.id === "capybara-theme", `section id 是 ${reg.spec.id}`);
  assert(typeof reg.spec.label === "function", "label 不是函数（切语言不会重算）");
  assert(reg.spec.label() === "原生改造", `label 解析成「${reg.spec.label()}」`);
  assert(reg.spec.locale === "dsh-capybara-theme", "section 没绑 locale");
  assert(typeof reg.component === "function", "section 没给组件");
  assert(record.localeRegistrations.length === 1, "文案没注册");
  const dict = record.localeRegistrations[0].dict;
  assert(dict.zh && dict.en, "文案缺中文或英文");
  assert(dict.zh.presetGroup && dict.en.presetGroup, "文案缺配色分组名");
  assert(record.effects.length >= 3, `ctx.effect 只登记了 ${record.effects.length} 个清理器`);
  assert(record.effects.every((fn) => typeof fn === "function"), "有 ctx.effect 没返回清理函数，卸载时会留下样式和标记");
  return "settings.section / 文案 / 3 个清理器";
});

check("挂载：配色按已存的选择画出来", () => {
  storage.set("dsh-capybara-theme:preset", "moss");
  const { ctx, services } = buildContext();
  factory.apply(ctx);
  const preset = body.getAttribute("data-capy-preset");
  assert(preset === "moss", `本机存的是 moss，body 上却是 ${preset}`);
  storage.delete("dsh-capybara-theme:preset");
  return "moss";
});

check("挂载：设置里存的值优先于本机缓存", () => {
  storage.set("dsh-capybara-theme:preset", "moss");
  const { ctx, services } = buildContext({ snapshot: { user: { preset: "clay" } } });
  factory.apply(ctx);
  const preset = body.getAttribute("data-capy-preset");
  assert(preset === "clay", `设置里是 clay，body 上却是 ${preset}（缓存把设置顶掉了）`);
  storage.delete("dsh-capybara-theme:preset");
  return "clay";
});

check("挂载：用户选过之后，本机缓存不再覆盖设置", () => {
  storage.set("dsh-capybara-theme:preset", "vine");
  let writes = 0;
  const { ctx, services } = buildContext({
    snapshot: { user: { preset: "moss" }, value: { preset: "moss" } },
    set: () => {
      writes += 1;
      return Promise.resolve(true);
    },
    mutate: () => {
      writes += 1;
      return Promise.resolve(true);
    },
  });
  factory.apply(ctx);
  assert(body.getAttribute("data-capy-preset") === "moss", "设置里的 moss 没被采用");
  assert(writes === 0, `设置里已经有选择，却还写了 ${writes} 次（会把用户的选择顶掉）`);
  storage.delete("dsh-capybara-theme:preset");
  return "不写回";
});

check("挂载：老版本只存了缓存时，补写一次设置", () => {
  storage.set("dsh-capybara-theme:preset", "vine");
  const writes = [];
  const { ctx, services } = buildContext({
    snapshot: { user: {}, value: { preset: "default" } },
    set: (field, value) => {
      writes.push([field, value]);
      return Promise.resolve(true);
    },
    mutate: (ops) => {
      writes.push(ops);
      return Promise.resolve(true);
    },
  });
  factory.apply(ctx);
  assert(body.getAttribute("data-capy-preset") === "vine", "缓存里的 vine 没被画出来");
  assert(writes.length === 1, `应该补写 1 次，实际 ${writes.length} 次`);
  return "补写 1 次";
});

check("挂载：缓存里就是默认值时，不去动设置", () => {
  storage.delete("dsh-capybara-theme:preset");
  let writes = 0;
  const { ctx, services } = buildContext({
    snapshot: { user: {}, value: { preset: "default" } },
    set: () => {
      writes += 1;
      return Promise.resolve(true);
    },
    mutate: () => {
      writes += 1;
      return Promise.resolve(true);
    },
  });
  factory.apply(ctx);
  assert(writes === 0, `没有值得迁移的选择，却写了 ${writes} 次`);
  return "不写";
});

check("挂载：设置里存过值时按设置画", () => {
  storage.set("dsh-capybara-theme:preset", "vine");
  const { ctx, services } = buildContext({ snapshot: { user: { preset: "mist" }, value: { preset: "mist" } } });
  factory.apply(ctx);
  assert(body.getAttribute("data-capy-preset") === "mist", "设置里的 mist 没被采用");
  storage.delete("dsh-capybara-theme:preset");
  return "mist";
});

// ---------- 3. 设置接口不可用 ----------
check("降级：设置接口报错时配色照上，界面不崩", () => {
  const { ctx, services, record } = buildContext({ configFormsThrows: true });
  factory.apply(ctx);
  assert(document.getElementById("dsh-capybara-theme-styles"), "样式没挂上");
  assert(body.hasAttribute("data-capy-skin"), "body 没标记");
  assert(record.sectionRegistrations.length === 0, "设置接口都挂了还想挂 section");
  return "只上配色";
});

// ---------- 4. 卸载 ----------
check("卸载：样式移除、标记清掉", () => {
  const { ctx, services, record } = buildContext();
  factory.apply(ctx);
  assert(record.effects.length >= 3, "ctx.effect 没登记清理器");
  for (const dispose of record.effects) dispose();
  assert(!document.getElementById("dsh-capybara-theme-styles"), "卸载后样式还在 head 里");
  assert(!body.hasAttribute("data-capy-skin"), "卸载后 body 还带着皮肤标记");
  assert(!body.hasAttribute("data-capy-preset"), "卸载后 body 还带着配色标记");
  assert(record.unregistered === 1, `卸载后设置项没摘掉（摘了 ${record.unregistered || 0} 次），设置页会留下空白分区`);
  return "清干净（含设置项）";
});

// ---------- 5. 配色写入路径 ----------
check("选配色：写设置返回的是可等待的结果", () => {
  const { scope } = buildContext();
  const result = scope.set("preset", "clay");
  assert(result && typeof result.then === "function", "写设置没返回 Promise，界面无法判断存没存上");
  return "Promise<boolean>";
});

check("选配色：写失败时不静默", () => {
  const source = readFileSync(join(root, "client.js"), "utf8");
  assert(/ok === false/.test(source), "没接住宿主返回的 false");
  assert(/setSaveFailed\(true\)/.test(source), "失败后没提示");
  assert(/writeStoredPreset\(previous\)/.test(source), "失败后没把本机缓存退回去");
  return "退回 + 提示";
});

check("设置项：真的能渲染出五张磁贴和说明", () => {
  const { ctx, services, record } = buildContext();
  factory.apply(ctx);
  const component = record.sectionRegistrations[0].component;
  const injected = record.sectionRegistrations[0].spec.inject();
  const tree = component(injected);
  const flat = [];
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(walk);
    flat.push(node);
    walk(node.children);
  };
  walk(tree);
  const tiles = flat.filter((node) => typeof node.className === "string" && node.className.split(" ").includes("capy-tile"));
  assert(tiles.length === 5, `磁贴数量是 ${tiles.length}，应为 5`);
  const presets = tiles.map((node) => node.attributes["data-preset"]);
  assert(
    JSON.stringify(presets) === JSON.stringify(exported.__capyCheck.presetOrder),
    `磁贴顺序是 ${presets.join(",")}，与预设清单不一致`
  );
  const labels = tiles.map((node) => {
    const kids = Array.isArray(node.children) ? node.children : [node.children];
    const labelNode = kids.find((child) => child && child.className === "capy-tile__label");
    if (!labelNode) return "";
    const inner = Array.isArray(labelNode.children) ? labelNode.children[0] : labelNode.children;
    return inner && inner.children ? inner.children : "";
  });
  assert(labels.every((text) => typeof text === "string" && text.length > 0), `有磁贴没有文字：${labels.join(", ")}`);
  const group = flat.find((node) => node.className === "capy-presets");
  assert(group, "没找到配色分组容器");
  assert(group.attributes.role === "radiogroup", "分组不是 radiogroup");
  assert(group.attributes["aria-label"] === "配色", `分组没有可读名字（${group.attributes["aria-label"]}）`);
  const checked = tiles.filter((node) => node.attributes["aria-checked"] === "true");
  assert(checked.length === 1, `选中的磁贴有 ${checked.length} 张，应恰好 1 张`);
  const foot = flat.find((node) => node.className === "capy-sec__foot");
  assert(foot, "没有底部说明");
  const text = flat.map((node) => (typeof node.children === "string" ? node.children : "")).join("");
  assert(!/^[a-z][A-Za-z]*$/.test(text.trim()), `文案没解析出来，渲染成了键名：${text.trim().slice(0, 40)}`);
  return `5 张磁贴 / 选中 ${checked[0].attributes["data-preset"]} / 文案 ${labels.join("·")}`;
});

console.warn = originalWarn;

// ---------- 6. 结果 ----------
if (failures.length) {
  console.error(`\n冒烟未通过：${failures.length} 项。\n`);
  for (const item of failures) console.error("  ✗ " + item);
  console.error(`\n通过 ${passes.length} 项。`);
  process.exit(1);
}

console.log(`冒烟通过：${passes.length} 项。`);
for (const item of passes) console.log("  ✓ " + item);
