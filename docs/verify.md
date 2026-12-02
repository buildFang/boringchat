# 验证

本文给出检查命令与冒烟步骤。每一步写清楚该看到什么。看不到就停下来修，不往下走。

## 自动化检查

```bash
pnpm typecheck
```

期望：无输出，退出码 0。

```bash
pnpm lint
```

期望：无 error。

```bash
pnpm test
```

期望：35 项全部通过。覆盖 `validateApp` 的截断、外链、过小、过大、无脚本、合格六类输入；`projectLane` 对 streaming、tool、failed 三种状态的投影；四种应用 × 六种风格共 24 组产物的校验与互异性；三个手写示例的校验；离线演示 provider 的角色路由、section 覆盖语义与追问重调用。

```bash
pnpm build
```

期望：`.cloudflare/output/v1/workers/default/` 下同时生成 `assets/`（浏览器）与 `bundle/`（Worker），无未解析导入报错。

## 起本地服务

```bash
pnpm dev
```

期望：终端打印 `http://localhost:5173`，无 binding 缺失报错。

不带任何模型变量启动时进入离线演示模式。打开 `/api/config`，期望 `modelReady` 为 `true`、`demo` 为 `true`、`provider` 为 `atoms-demo`。

接真实模型时凭证从 shell 传入，不写进 `.env`：

```bash
ATOMS_MODEL_BASE_URL=https://your-endpoint/v1 ATOMS_MODEL_API_KEY=sk-... ATOMS_MODEL=your-model-id pnpm dev
```

这时 `/api/config` 的 `demo` 应为 `false`，`provider` 为 `atoms-compat`。

接 Anthropic 格式端点时 base URL 带 `/anthropic`，会自动选 `anthropic-messages`。用 `ATOMS_MODEL_API` 可以显式覆盖。

一次真实生成可能要几分钟。泳道里的「思考中」折叠块会实时显示模型在想什么，长度在涨就说明在推进，不是卡住。

## 冒烟步骤

### 1. 一句话生成

打开首页，风格留空，输入「做个番茄钟」，提交。

期望：跳到 `/w/:id`。四条泳道依次亮起：制作人写出 4 到 8 条需求，视觉总监给出一个风格 id 与具体色值，工程师调用 `write_app`，评审员给出结论。右侧 iframe 出现应用，点开始按钮秒数开始走，点暂停秒数停住。

### 2. 追问

在底部输入「改成深色，加一个休息倒计时」，提交。

期望：版本号加一，iframe 刷新，底色变深，出现休息倒计时。原版本在版本切换器里还能选回去。

### 3. 持久

刷新页面。关掉标签页再打开同一个 `/w/:id`。

期望：需求、四条泳道的历史、产物都还在，版本号不变。

### 4. 风格真的不同

回首页，指定 `terminal-crt`，输入「做个销售看板」。再建一个，指定 `editorial-serif`，同样输入。

期望：两个产物的字体、色板、圆角、布局都不同。看板用手写 SVG 画图表，不是游戏。终端版有扫描线与等宽字体，编辑版有衬线大标题与噪点层。

### 5. seed 与 fork

首页画廊里应有 3 个 seed。点开一个，直接能玩。对它追问一句。

期望：生成一个属于自己的副本，URL 变成新 id，原 seed 的版本号不变。

### 6. 删除

删掉一个自己的项目。

期望：画廊里消失，直接访问它的 `/api/preview/:id` 返回 404。

### 7. 归属与只读

用隐身窗口打开另一个会话的 `/w/:id`。

期望：能打开，标题栏带「只读」，底部提示「追问会 fork 出你自己的副本」，没有中止按钮。预览正常。
直接 `DELETE` 或 `POST /abort` 返回 403。
对它追问一句，响应里的 `id` 是一个新副本，出现在自己的画廊里，原项目版本号不变。再追问一次应当命中同一个副本（忙时返回 409）。

### 7b. 找回历史项目

在只读页点「← Atoms」回首页。

期望：首页出现「最近打开」一栏，列出刚开过的项目标题与 id，点一下能回去。自己创建的项目在「我的项目与示例」里，按更新时间倒序。
新建一个项目后回首页，它应当排在画廊第一位。

### 8. 沙箱

新标签页直接打开 `/api/preview/:id`。

期望：应用能跑。开发者工具 Network 面板里没有任何外部请求。控制台没有跨源访问报错。

### 9. 断线恢复

生成进行中，在开发者工具里把网络切成 offline 三秒再切回。

期望：SSE 重连，泳道继续更新，最终产物完整。生成期间重启 `pnpm dev`，重开页面后流水线从中断处继续，不从头重跑。

### 10. 模型未配置

设 `ATOMS_DEMO=0` 且不带任何模型变量启动，打开首页提交一句话。

期望：界面显示配置指引，说明缺哪三个变量，不是一直转圈。

### 11. 离线演示模式

不带模型变量启动，首页应显示「离线演示模式」说明。提交一句话，四条泳道依次给出 `write_brief`、`write_design`、`write_app`、`write_review` 的结果，产物出现。

期望：说明文字明确写出「只有模型这一段是脚本」，不把它冒充成模型生成。

## 线上

```bash
void cloudflare login
```

```bash
void deploy --platform cloudflare
```

拿到公网 URL 后，把上面 10 条在线上再过一遍。本地 workerd 与线上 Durable Object 的驱逐行为不同，第 9 条只有线上才算数。