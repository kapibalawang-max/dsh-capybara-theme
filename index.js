import Schema from "@deepseek-ai/schemastery";

// 报给加载器的插件名，也是这个条目在 profile 里的 id
export const name = "dsh-capybara-theme";

// 前端绑定 config form 用的字符串。设置服务按 profile 条目 id 标识一份表单，那个 id 就是上面的插件名，
// 所以前后端必须拼出同一个字符串
export const SETTINGS_NAMESPACE = "dsh-capybara-theme";

// 配色预设。前端 client.js 里有一份同名的取值表，改这里就要改那一处
export const DEFAULT_PRESET = "default";
export const PRESETS = ["default", "mist", "moss", "vine", "clay"];

// 设置表单只投影标了 .volatile() 的字段，也只对带这类字段的条目暴露表单
export const Config = Schema.object({
  preset: Schema.union(PRESETS).default(DEFAULT_PRESET).volatile(),
});

// host 侧入口。这一半不持有运行时状态，配置值全部由浏览器侧读写
export function apply() {
  // 这里刻意什么都不做：这一半只声明 schema，投影由设置服务自己按 volatile 字段完成
}
