import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Composer } from "../components/composer";
import { StyleMenu } from "../components/style-menu";
import { STYLE_DIRECTIONS } from "../shared/styles";
import type { Config, ProjectCard, StyleId, UploadInput } from "../shared/protocol";
import type { Theme } from "../theme";
import { ThemeToggle } from "../components/theme-toggle";
import { createProject, deleteProject, getConfig, listProjects, previewUrl } from "./api";
import { useReveal } from "../hooks/use-reveal";

const EXAMPLES = [
  "做个番茄钟，到点自动轮到休息，别让我自己按",
  "做个看板，任务存进网址里，换台电脑不丢",
  "做个记忆翻牌，翻第一张才开始计时",
  "做个能出声的鼓机，随机一下就是新节奏",
];

const CREW = [
  ["制作人", "把一句话拆成可判定的需求", "先读你给的参考图与链接，缺什么补什么"],
  ["视觉总监", "定下风格并给出具体数值", "色板、字体、圆角、动效曲线，落到能抄进 CSS 的程度"],
  ["前端工程师", "写出单文件 HTML", "零外链、可直接运行；校验不过就按原因重写"],
  ["评审员", "逐条对照需求验收", "不合格给出具体意见，最多返修一次"],
] as const;

/** 四个角色各占一行：发丝线分隔的清单，编号用 mono。 */
const CLIMB = ["01", "02", "03", "04"] as const;

/** 三件示例各自的描述：只写应用真实能做的事，不三卡重复一句。id 见 src/server/seeds.ts。 */
const SEED_NOTES: Record<string, string> = {
  "seed-weeks": "输个生日，看自己走到第几格",
  "seed-morse": "字母配电码，对上了响一声",
  "seed-tape8": "点格子录节奏，RUN 起来带轮会转",
};

/** 三件示例的缩略图高度：三列等宽等高，Linear 的卡片网格是对齐的，不用错位。 */
const SEED_HEIGHT = "clamp(200px, 20vw, 240px)";

/** 缩略图缩放比与画面比例：按 1280×720 渲染再缩到 0.28。 */
const THUMB_SCALE = 0.28;
const THUMB_RATIO = 720 / 1280;

/**
 * 缩略图：缩放比定死 0.28，iframe 宽高用容器查询单位反算，
 * 宽铺满卡片、高盖满盒子，max 的第二项按盒高反算，窄卡时不留画布底空带，多余部分裁掉。
 * 旧写法固定 1280px 宽：宽卡右侧留大片死区，窄卡反而溢出。
 * 盒高是一个 CSS 长度（可以是 clamp），所以窄屏与宽屏能给不同高度。
 * 网页快照是物理几何，不随文字方向镜像，所以锁 LTR。
 */
function PreviewThumb({ id, version, title, height, children }: {
  id: string;
  version: number;
  title: string;
  /** 盒子高度：clamp 表达式，宽窄屏各取一档。 */
  height: string;
  /** 产物还没落库时的占位内容。 */
  children?: ReactNode;
}) {
  const width = `max(${(100 / THUMB_SCALE).toFixed(3)}cqw, calc(var(--thumb-h) / ${(THUMB_SCALE * THUMB_RATIO).toFixed(4)}))`;
  return (
    <div
      dir="ltr"
      className="@container relative overflow-hidden bg-canvas shadow-[0_0_0_1px_rgba(0,0,0,0.08)]"
      style={{ "--thumb-h": height, height: "var(--thumb-h)" } as CSSProperties}
    >
      {version > 0 ? (
        <iframe
          src={previewUrl(id, version)}
          title={title}
          loading="lazy"
          sandbox="allow-scripts allow-forms"
          className="pointer-events-none border-0"
          style={{
            width,
            height: `calc(${width} * ${THUMB_RATIO})`,
            transform: `scale(${THUMB_SCALE})`,
            transformOrigin: "0 0",
          }}
        />
      ) : (
        children
      )}
    </div>
  );
}

/**
 * 品牌标记：brand/boring-mark.svg 的内联版。
 * 气泡与尾巴用 currentColor，光标用 --color-core-ink（薰衣草蓝的亮档），两种主题下都够对比。
 */
function BoringMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true" fill="none">
      <path
        d="M86 52 A18 18 0 0 1 68 70 H46 L32 88 V70 A18 18 0 0 1 14 52 V36 A18 18 0 0 1 32 18 H68 A18 18 0 0 1 86 36 Z"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <rect x="46.5" y="32" width="7" height="24" rx="2" fill="var(--color-core-ink)" />
    </svg>
  );
}

interface Props {
  navigate: (to: string) => void;
  theme: Theme;
  onToggleTheme: () => void;
}

/** hero 右栏：一件真实运行的示例应用，iframe 直连 /api/preview，窗口条上是真实地址。不是假的示意图。 */
function BrandPanel() {
  return (
    <aside className="hidden lg:col-span-5 lg:block lg:pt-8" aria-label="一件真实运行的示例应用">
      <div className="edge-highlight overflow-hidden rounded-xl border border-hairline bg-surface">
        <div className="flex items-center gap-2.5 border-b border-hairline px-4 py-3">
          <BoringMark className="h-4 w-4 text-ink" />
          <span className="font-mono text-[11px] tracking-[0.02em] text-muted">boringchat.io/w/seed-tape8</span>
        </div>
        <PreviewThumb id="seed-tape8" version={1} title="TAPE-8 可编程卡带" height="clamp(280px, 26vw, 360px)" />
        <div className="flex items-center justify-between border-t border-hairline px-4 py-3">
          <span className="text-[13px] font-medium text-ink">TAPE-8 可编程卡带</span>
          <span className="font-mono text-[11px] text-muted">v1 · 零外链</span>
        </div>
      </div>
    </aside>
  );
}

export function Home({ navigate, theme, onToggleTheme }: Props) {
  const [config, setConfig] = useState<Config | null>(null);
  const [cards, setCards] = useState<ProjectCard[]>([]);
  const [style, setStyle] = useState<StyleId | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [deleteCountdown, setDeleteCountdown] = useState(0);

  useEffect(() => {
    getConfig()
      .catch(() => null)
      .then((value) => {
        setConfig(value);
        return listProjects();
      })
      .then((result) => setCards(result.projects))
      .catch(() => setCards([]));
  }, []);

  /* 平滑滚动只属于首页：工作台左栏有自己的滚动语义，全局挂上会波及它。 */
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("atoms-home");
    return () => root.classList.remove("atoms-home");
  }, []);

  const revealRef = useReveal<HTMLDivElement>([cards.length]);

  async function start(prompt: string, images: UploadInput[] = []) {
    setBusy(true);
    setError(null);
    try {
      const created = await createProject(prompt, style, images);
      navigate(`/w/${created.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      setBusy(false);
    }
  }

  async function remove(id: string) {
    await deleteProject(id).catch(() => undefined);
    setCards((current) => current.filter((card) => card.id !== id));
  }

  /* 删除不可恢复，得先问一句。6 秒不确认自动收回，Esc 也能退。 */
  useEffect(() => {
    if (pendingDelete === null) return;
    setDeleteCountdown(6);
    const timeout = setTimeout(() => setPendingDelete(null), 6000);
    const tick = setInterval(() => {
      setDeleteCountdown((value) => Math.max(value - 1, 0));
    }, 1000);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPendingDelete(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timeout);
      clearInterval(tick);
      window.removeEventListener("keydown", onKey);
    };
  }, [pendingDelete]);

  async function confirmDelete(id: string) {
    setPendingDelete(null);
    await remove(id);
  }

  const ready = config?.modelReady ?? false;
  const seeds = cards.filter((card) => card.seed);
  const mine = cards.filter((card) => !card.seed);

  return (
    <>
      <main ref={revealRef} className="relative min-h-[100dvh] pb-24">
        <a className="skip-link" href="#composer">
          跳到输入框
        </a>

        {/* 导航：56px，画布底，发丝线分隔。滚动时粘顶起雾。 */}
        <header className="sticky top-0 z-30 border-b border-hairline bg-canvas/85 backdrop-blur-md">
          <div className="mx-auto flex h-14 w-full max-w-[1280px] items-center justify-between px-5 sm:px-8">
            <a
              href="/"
              onClick={(event) => {
                event.preventDefault();
                navigate("/");
              }}
              className="flex items-center gap-2.5 text-ink transition-opacity duration-300 hover:opacity-70"
            >
              <BoringMark className="h-[22px] w-[22px]" />
              <span className="text-[15px] font-semibold tracking-[-0.01em]">boringchat</span>
            </a>
            <div className="flex items-center gap-1 sm:gap-2">
              <nav className="flex items-center gap-1" aria-label="页面内导航">
                <a
                  href="#gallery"
                  className="rounded-full px-3 py-1.5 text-[13px] text-muted transition-colors duration-300 hover:text-ink"
                >
                  示例
                </a>
                <a
                  href="#crew"
                  className="rounded-full px-3 py-1.5 text-[13px] text-muted transition-colors duration-300 hover:text-ink"
                >
                  流程
                </a>
              </nav>
              <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            </div>
          </div>
        </header>

        {/* 承诺：一句话进，一个应用出。暗色画布本身就是留白，不加光晕与网格。 */}
        <section className="relative">
          <div className="mx-auto grid w-full max-w-[1280px] gap-12 px-5 pt-16 sm:px-8 sm:pt-24 lg:grid-cols-12 lg:gap-10">
            <div className="min-w-0 lg:col-span-7">
            <p className="eyebrow">boringchat · 单文件 HTML 生成器</p>

            <h1 className="mt-6 max-w-[16ch] text-balance text-[clamp(2.5rem,5vw,3.5rem)] font-semibold leading-[1.1] tracking-[-0.032em] text-ink">
              一句话，
              <br />
              一个应用。
            </h1>
            <p className="mt-7 max-w-[46ch] text-[18px] leading-[1.6] tracking-[-0.01em] text-ink/75">
              说一句话，四个 agent 接手：写需求、定风格、写代码、验收，交付一个当场能跑的应用。
            </p>

            <div id="composer" className="mt-10 max-w-[690px] scroll-mt-28">
              <Composer
                placeholder="描述你想要的应用，例如「做个番茄钟，到点自动轮到休息」"
                submitLabel="做出来"
                busy={busy}
                onSubmit={start}
                hint="⌘ + Enter 提交 · 可粘贴或拖入参考图 · 贴链接会去读那个网页"
                trailing={
                  <StyleMenu
                    value={style}
                    disabled={busy}
                    triggerTitle="选个风格，第一版就用它"
                    hint="选一个方向；不选，交给视觉总监定"
                    onAuto={() => setStyle(null)}
                    onPick={setStyle}
                  />
                }
              />
            </div>

            <div className="mt-6 flex max-w-[690px] flex-wrap items-center gap-2.5">
              <span className="text-[12px] text-muted">或者试试</span>
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => start(example)}
                  disabled={busy}
                  className="rounded-full border border-hairline bg-canvas px-3.5 py-1.5 text-[13px] text-muted transition-colors duration-300 hover:border-hairline-strong hover:bg-raised hover:text-ink active:scale-[0.98] disabled:opacity-40"
                >
                  {example}
                </button>
              ))}
            </div>

            {error !== null ? (
              <p className="mt-6 max-w-[690px] rounded-xl border border-alert/30 bg-alert/8 px-4 py-3 text-[13px] text-alert">
                {error}
              </p>
            ) : null}

            {config !== null && config.demo ? (
              <div className="mt-8 max-w-[690px] rounded-xl border border-hairline bg-surface px-5 py-4">
                <p className="text-[13px] font-medium text-ink">离线演示模式</p>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">
                  没有检测到模型凭证，四个角色由内置脚本扮演：会话、工具、校验与存储走的都是真实路径，
                  只有模型这一段是脚本。配好 <code className="font-mono text-[12px] text-ink">ATOMS_MODEL_BASE_URL</code>、
                  <code className="font-mono text-[12px] text-ink">ATOMS_MODEL_API_KEY</code> 与{" "}
                  <code className="font-mono text-[12px] text-ink">ATOMS_MODEL</code> 后重启，就换成真实模型生成。
                </p>
              </div>
            ) : null}

            {config !== null && !ready ? (
              <div className="mt-8 max-w-[690px] rounded-xl border border-alert/30 bg-alert/8 px-5 py-4">
                <p className="text-[13px] font-medium text-alert">模型未配置</p>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">
                  设置 <code className="font-mono text-[12px] text-ink">ATOMS_MODEL_BASE_URL</code>、
                  <code className="font-mono text-[12px] text-ink">ATOMS_MODEL_API_KEY</code> 与{" "}
                  <code className="font-mono text-[12px] text-ink">ATOMS_MODEL</code> 后重启开发服务器；
                  或者在 Cloudflare 上配好 AI Gateway。下面的示例作品不依赖模型，现在就能上手。
                </p>
              </div>
            ) : null}
            </div>

            <BrandPanel />
          </div>
        </section>

        {/* 证据：三件示例应用，当场能上手。等宽三列，Linear 的卡片网格是对齐的。 */}
        <section
          id="gallery"
          className="mx-auto mt-24 w-full max-w-[1280px] scroll-mt-24 px-5 sm:mt-32 sm:px-8"
        >
          <h2 className="max-w-[30ch] text-balance text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
            现在就能上手的三件。真实运行，不是截图。
          </h2>
          <p className="mt-3 max-w-[46ch] text-[14px] text-muted">点开就能上手；对它追问一句，就是你的版本。</p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {seeds.map((card) => (
              <article
                key={card.id}
                data-reveal
                className="group min-w-0 overflow-hidden rounded-xl border border-hairline bg-surface transition-colors duration-300 hover:border-hairline-strong"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/w/${card.id}`)}
                  aria-label={`打开示例 ${card.title}`}
                  className="block w-full text-left"
                >
                  <PreviewThumb id={card.id} version={card.version} title={card.title} height={SEED_HEIGHT} />
                  <div className="px-5 py-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[15px] font-medium tracking-[-0.01em] text-ink">{card.title}</span>
                      <span className="text-[13px] text-muted">
                        {card.style !== null ? STYLE_DIRECTIONS[card.style].name : ""}
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] text-muted">
                      {SEED_NOTES[card.id] ?? "点开就能上手"}
                    </p>
                  </div>
                </button>
              </article>
            ))}
          </div>
        </section>

        {/* 过程：四个角色各占一行，编号 mono，发丝线分隔。色带撤了，暗色画布就是留白。 */}
        <section
          id="crew"
          className="mx-auto mt-24 w-full max-w-[1280px] scroll-mt-24 px-5 sm:mt-32 sm:px-8"
        >
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-24">
                <p className="eyebrow">Process</p>
                <h2 className="mt-5 max-w-[24ch] text-balance text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
                  四个 agent 接手之后，每一步都看得见。
                </h2>
                <p className="mt-4 max-w-[38ch] text-[14px] leading-relaxed text-muted">
                  角色之间不互相客套，也不重复。你能看着需求被逐条判定、风格被写成具体数值、
                  代码被写出来，再被逐条验收。
                </p>
              </div>
            </div>

            <ol className="lg:col-span-8">
              {CREW.map(([name, job, detail], index) => (
                <li
                  key={name}
                  data-reveal
                  className="border-b border-hairline py-7 first:pt-0"
                >
                  <div className="flex gap-6 sm:gap-10">
                    <span className="w-8 shrink-0 pt-1.5 font-mono text-[13px] leading-none text-muted tabular-nums">
                      {CLIMB[index]}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[22px] font-medium leading-[1.25] tracking-[-0.02em] text-ink">{name}</h3>
                      <p className="mt-2 max-w-[46ch] text-[15px] leading-relaxed text-ink/80">{job}</p>
                      <p className="mt-1.5 max-w-[46ch] text-[13px] leading-relaxed text-muted">{detail}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 你的应用 */}
        {mine.length > 0 ? (
          <section className="mx-auto mt-24 w-full max-w-[1280px] px-5 sm:mt-32 sm:px-8">
            <h2 className="text-balance text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
              你的应用。追问可以继续改稿。
            </h2>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {mine.map((card, index) => (
                <article
                  key={card.id}
                  data-reveal
                  data-delay={String(Math.min(index + 1, 4))}
                  className="group min-w-0 overflow-hidden rounded-xl border border-hairline bg-surface transition-colors duration-300 hover:border-hairline-strong"
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/w/${card.id}`)}
                    aria-label={`打开 ${card.title}`}
                    className="block w-full text-left"
                  >
                    <PreviewThumb id={card.id} version={card.version} title={card.title} height="clamp(180px, 24vw, 220px)">
                      <div className="flex h-full items-center justify-center text-[13px] text-muted">
                        机组正在写
                      </div>
                    </PreviewThumb>
                    <div className="px-5 py-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[15px] font-medium tracking-[-0.01em] text-ink">{card.title}</span>
                        {card.style !== null ? (
                          <span className="flex shrink-0 overflow-hidden rounded-full" aria-hidden="true">
                            {STYLE_DIRECTIONS[card.style].swatch.map((color) => (
                              <span key={color} className="h-2 w-2" style={{ background: color }} />
                            ))}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 line-clamp-1 text-[13px] text-muted">{card.prompt}</p>
                    </div>
                  </button>
                  <div className="flex justify-end border-t border-hairline px-5 py-2">
                    {pendingDelete === card.id ? (
                      <span
                        role="group"
                        aria-label={`确认删除 ${card.title}`}
                        className="flex items-center gap-1.5 overflow-hidden"
                      >
                        <span className="truncate text-[12px] text-alert">
                          删除「{card.title}」？{deleteCountdown}s
                        </span>
                        <button
                          type="button"
                          onClick={() => void confirmDelete(card.id)}
                          autoFocus
                          className="shrink-0 rounded-full bg-alert px-3 py-1 text-[12px] text-canvas transition-opacity duration-300 hover:opacity-90"
                        >
                          确认删除
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(null)}
                          className="shrink-0 rounded-full px-2.5 py-1 text-[12px] text-muted transition-colors duration-300 hover:text-ink"
                        >
                          保留
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPendingDelete(card.id)}
                        className="text-[13px] text-muted transition-colors duration-300 hover:text-alert"
                      >
                        删除
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {/* 收尾 CTA：Linear 的 cta-banner，surface 面 + 巨内边距，一句话加一个主按钮。 */}
        <section className="mx-auto mt-24 w-full max-w-[1280px] px-5 sm:mt-32 sm:px-8">
          <div className="edge-highlight flex flex-col items-start gap-6 rounded-xl border border-hairline bg-surface px-6 py-10 sm:px-12 sm:py-12">
            <h2 className="max-w-[24ch] text-balance text-[clamp(1.5rem,2.4vw,1.75rem)] font-semibold leading-[1.2] tracking-[-0.02em] text-ink">
              说一句话，剩下的交给四个 agent。
            </h2>
            <p className="max-w-[46ch] text-[15px] leading-relaxed text-muted">
              boring 是个承诺：不表演，交付即可用。做完的应用当场运行，追问随时改。
            </p>
            <button
              type="button"
              onClick={() => {
                document.getElementById("composer")?.scrollIntoView({ behavior: "smooth" });
                document.getElementById("composer")?.focus({ preventScroll: true });
              }}
              className="rounded-lg bg-core px-4 py-2 text-[14px] font-medium text-white transition-colors duration-300 hover:bg-core-hover active:scale-[0.98]"
            >
              回到输入框
            </button>
          </div>
        </section>

        {/* 尾注 */}
        <footer className="mx-auto mt-24 w-full max-w-[1280px] px-5 sm:mt-32 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-6">
            <div className="flex items-center gap-2.5 text-ink">
              <BoringMark className="h-4 w-4" />
              <span className="text-[13px] font-medium">boringchat</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-muted">
              <a href="#gallery" className="transition-colors duration-300 hover:text-ink">
                示例
              </a>
              <a href="#crew" className="transition-colors duration-300 hover:text-ink">
                流程
              </a>
              <span>产物零外链，自包含单文件 HTML · 跑在 Cloudflare 上</span>
            </div>
          </div>
        </footer>
      </main>
    </>
  );
}
