# Product Marketing Context

**Document version:** v1
**Last updated:** 2026-12-03

## Product Overview
**One-liner:** 一句话，生成一个能运行的自包含网页应用。
**What it does:** 四个 agent 角色（制作人、视觉总监、前端工程师、评审员）流水线协作，把一句话变成零外链的单文件 HTML 应用，当场在页面里运行。追问可以继续改稿，版本可回看，支持参考图与参考链接。产物持久存在 Durable Object 里，关掉页面回来还在。
**Product category:** AI 应用生成器（用户会搜「一句话生成应用」「AI 网页生成器」这类词）
**Product type:** 开源自托管工具，跑在 Cloudflare Workers 上，无账号体系
**Business model:** 无收费。成本是用户自带的模型 API 凭证（BYOK 或 Cloudflare AI Gateway）

## Target Audience
**Target companies:** 个人项目，无组织决策链。两类使用者，公众访客优先（见 PRODUCT.md）
**Decision-makers:** 访客本人
**Primary use case:** 想要一个小应用、又不想写代码的人，从分享链接进来，停留几十秒，需要立刻看懂「给一句话，能拿到什么」
**Jobs to be done:**
- 「我想要个小工具，但不想为它写代码或装 App」
- 「我想看看 AI 做应用到底行不行，亲手试而不是看演示视频」
- 「我把这个分享给朋友，他们打开就能玩」
**Use cases:**
- 番茄钟、销售看板、鼓机、单词记忆卡片（内置示例即典型场景）
- 对示例追问，fork 出自己的版本

## Personas
不适用（个人工具，无多方购买决策）。

## Problems & Pain Points
**Core problem:** 想要一个小应用时，现有的路都太重：学代码、翻应用商店找现成的、或对着聊天 AI 拿一段跑不起来的代码。
**Why alternatives fall short:**
- 通用聊天 AI：给代码不给运行环境，非技术人拿到也用不了
- 应用商店/小程序：只有别人做好的，没有你想要的那个
- v0/Bolt/Lovable 类：生成的代码项目要注册、要部署，访客不能当场玩
**What it costs them:** 时间，以及「这个想法太小了不值得动手」的搁置感。
**Emotional tension:** 想法落不了地的挫败；对「AI 生成」的期望被演示视频吊高、亲手试时落空。

## Competitive Landscape
**Direct:** v0 / Bolt / Lovable — 生成的是代码项目，要注册登录、要部署，访客不能当场上手玩
**Secondary:** ChatGPT / Claude 写代码 — 给代码片段，不是正在运行的应用
**Indirect:** 应用商店、现成模板 — 合用但不会刚好是你要的那个

## Differentiation
**Key differentiators:**
- 产物即证据：单文件 HTML，零外链，当场在页面里运行，30 秒内可操作
- 过程透明：四个角色谁在做什么看得见，等待不是黑箱转圈
- 追问改稿：对示例追问就 fork 出自己的副本，版本可回看
- 无账号：打开链接就能用
**How we do it differently:** 生成结果是一个自包含单文件，校验器是真防线（零外链、有脚本、尺寸合格才落库），而不是一段贴在聊天框里的代码。
**Why that's better:** 访客不需要懂代码、不需要注册、不需要等待部署——点开就在跑。
**Why customers choose us:** 「这真的是刚生成出来的？我也想要一个。」（PRODUCT.md 的情绪目标）

## Objections
| Objection | Response |
|-----------|----------|
| 生成的质量行吗 | 评审员逐条对照需求验收，不合格打回重写（最多一次）；首页三件示例真实运行，不是截图 |
| 要等多久 | 四条泳道实时显示每个角色在想什么、写什么；等待过程本身就是内容 |
| 生成的东西会不会丢 | 存在 Durable Object 的 SQLite 里，关页面、断线、重启都在；版本可回看 |

**Anti-persona:** 要做生产级大型应用的工程团队；想要像素级控制的设计师（Atoms 是「一句话得一个小应用」，不是 IDE）。

## Switching Dynamics
**Push:** 模板应用不合身；聊天 AI 给的代码跑不起来。
**Pull:** 当场可玩、追问就变成自己的。
**Habit:** 「用现成的凑合一下」；习惯性认为生成 = 漫长等待 + 黑箱。
**Anxiety:** 生成质量靠不靠谱；会不会白等一场。

## Customer Language
**How they describe the problem:**
（尚无真实访客访谈记录，以下按目标语境推断，待真实访客语言回填）
- 「我想要个 XX，找不到现成的」
- 「AI 给了我一段代码，我不知道怎么跑」
**How they describe us:**
- 「发我一个链接，打开就能玩」
**Words to use:** 应用、生成、追问、改稿、示例、版本、当场、能点、真实运行
**Words to avoid:** 「玩」字（H1 已明令去掉）、一键、魔法、神奇、革命、AI slop 口号、渐变按钮式形容词
**Glossary:**
| Term | Meaning |
|------|---------|
| seed | 内置示例项目，画廊里的三件 |
| fork | 对示例追问，生成自己的副本，原示例不变 |
| 泳道 | 工作台里每个角色一条的对话流 |
| 施工图 | 写代码阶段的实时代码流视图 |

## Brand Voice
**Tone:** 克制、透明、可靠（PRODUCT.md）
**Style:** 直陈，句子短，一句一个意思；形容词换成语境与数字；失败时给人能读的原因
**Personality:** 克制、透明、可靠、工程师味

## Proof Points
**Metrics:** 真实模型端到端验证：8 条需求、93.7 KB 单文件产物、评审员逐条 pass、零外部请求（README「当前状态」）
**Customers:** 暂无（内测阶段）
**Testimonials:** 暂无
**Value themes:**
| Theme | Proof |
|-------|-------|
| 产物即证据 | 首页三件示例真实运行可上手 |
| 过程透明 | 四条泳道 + 施工图实时代码流 |
| 可靠持久 | 45 项测试全过；刷新/断线/重启不丢工作 |

## Goals
**Business goal:** 访客理解「一句话进，一个应用出」，并亲手提交一句话或点开一件示例
**Conversion action:** 在首页输入框提交一句话生成；或点开一件示例直接玩
**Current metrics:** PRODUCT.md 成功标准 — 访客 30 秒内看到一个正在运行、可操作的应用，并理解这是四个角色分工做出来的

## Changelog
*Newest first. One line per revision: what changed and why.*
- v1 (2026-12-03) — Initial context. 从 PRODUCT.md、README、DESIGN.md 与 docs/ 自动起草；访客语言与证言待真实数据回填。
