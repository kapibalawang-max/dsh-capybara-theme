# dsh-capybara-theme

给 [DeepSeek Harness](https://deepseek.com) 的三栏界面套上圆角卡片，并提供五套配色预设。浅色、深色各自成套。

![雾蓝预设下的三栏卡片](preview/live-mist.png)

## 效果

界面被收成一块浮起的卡片：左侧栏、会话区、右侧栏各自独立成圆角卡片，之间留 8px 缝隙，缝隙里透出配色底色。切换预设时，缝隙和卡片底色一起换，不是只染一圈边框。

| 改前 | 改后 |
| --- | --- |
| ![改前](preview/before.png) | ![改后](preview/after.png) |

## 五套预设

| 预设 | 浅色卡片 | 深色卡片 |
| --- | --- | --- |
| 默认 Default | `#ffffff` | `#1c2027` |
| 雾蓝 Mist | `#e6f1ff` | `#17212f` |
| 苔绿 Moss | `#e6f5ea` | `#17221c` |
| 藤紫 Vine | `#f0e9ff` | `#221b2e` |
| 陶橙 Clay | `#ffeddb` | `#261c13` |

设置页里五套选项各带一个三栏小样，点一下当场换，不用刷新。

## 其他细节

- 圆角、内圆角、缝隙都是令牌（`--capy-radius` / `--capy-radius-inner` / `--capy-gap`），皮肤内部不写死数值。
- 卡片往内缩靠的是三栏自己的外边距，不占用外框的留白，所以和会画标题条、侧边导轨的壳层皮肤可以共存。
- 选中文字用宿主品牌色淡淡铺一层，深浅主题都跟主题走。
- 配色选项是标准单选组：方向键、Home/End 可切换，读屏能念出选中状态。
- 系统开了「减少动态效果」时，选项的过渡直接关掉。
- 深浅主题都在同一次改动里给全，不靠半透明蒙层硬压。

## 安装

需要本机已装 DeepSeek Harness 桌面端。

```bash
git clone git@github.com:kapibalawang-max/dsh-capybara-theme.git
cd dsh-capybara-theme

# 装进你要用的 profile（桌面端一般是 desktop）
dsh plugin --profile desktop add "$PWD"
```

装完在 DSH 的「插件」页里确认 `dsh-capybara-theme` 处于启用状态，然后刷新界面。

## 使用

设置 → 原生改造 → 选一套配色。选好立即生效。

选择写进插件设置，是全套皮肤唯一的真源；本机还留一份缓存，只用来在设置读出来之前先把颜色画上，避免开局闪一下默认色。

## 兼容性

皮肤靠宿主页面的结构与令牌挂上去（三栏容器、配色变量、输入框上方的渐隐遮罩、设置表单的 section 槽位）。宿主版本大改结构时可能整块失效，表现为圆角卡片不见了；此时先确认插件是否仍启用，再看宿主的栏容器是否还叫原来的名字。

皮肤只给三张卡片自己上圆角，不改宿主那套圆角变量，宿主自带控件的圆角保持原样。右侧栏的抽屉跟着卡片的右缘、下缘走；卡片的内缩量取自三栏外边距，外框留白由画标题条的那一方决定。

## 目录

```
client.js           浏览器侧：样式、配色预设、设置页表单
index.js            宿主侧：插件名与设置表单的 schema
locale/             中英文文案
cordis.patch.yml    挂进 profile 的 patch 声明
icon.svg            插件图标
preview/            预览截图（含改版前后对比）
screenshots.json    插件市场用的截图清单
assets/             插件市场卡片用的位图图标
```

## License

MIT