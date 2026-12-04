import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Composer } from "../components/composer";
import { StyleMenu } from "../components/style-menu";
import { STYLE_DIRECTIONS } from "../shared/styles";
import type { Config, ProjectCard, StyleId, UploadInput } from "../shared/protocol";
import type { Theme } from "../theme";
import { ThemeToggle } from "../components/theme-toggle";
import { createProject, deleteProject, getConfig, listProjects, previewUrl } from "./api";
import { forgetVisit, readRecent, type RecentEntry } from "./recent";
import { useReveal } from "../hooks/use-reveal";
import { cn } from "@/lib/utils";

const EXAMPLES = ["做个番茄钟", "做个销售看板", "做个能出声的鼓机", "做个单词记忆卡片"];

const CREW = [
  ["制作人", "把一句话拆成可判定的需求", "先读你给的参考图与链接，缺什么补什么"],
  ["视觉总监", "定下风格并给出具体数值", "色板、字体、圆角、动效曲线，落到能抄进 CSS 的程度"],
  ["前端工程师", "写出单文件 HTML", "零外链、可直接运行；校验不过就按原因重写"],
  ["评审员", "逐条对照需求验收", "不合格给出具体意见，最多返修一次"],
] as const;

/**
 * 过程段的四段高度：一句话从地面爬到平流层，四个角色各占一段。
 * 配色取 brand/palette-study.png 的 01–04 号；05–10 号是深蓝紫，禁用。
 * 类名见 src/index.css 的 .sky-*；文字颜色跟着段的明度走，段内固定。
 */
const CLIMB = [
  { num: "01", alt: "0 m", sky: "Sunrise", band: "sky-sunrise" },
  { num: "02", alt: "2 km", sky: "Cloud Line", band: "sky-cloud" },
  { num: "03", alt: "11 km", sky: "Cruising", band: "sky-cruising" },
  { num: "04", alt: "50 km", sky: "Stratosphere", band: "sky-strato" },
] as const;

/** 三件示例各自的描述：只写应用真实能做的事，不三卡重复一句。id 见 src/server/seeds.ts。 */
const SEED_NOTES: Record<string, string> = {
  "seed-interval": "点开始就走，到点提醒你休息",
  "seed-pairs": "翻开两张找相同，步数帮你数着",
  "seed-seq8": "点亮格子排出节奏，按下 RUN 就出声",
};

/**
 * 三件示例的错位排布：列宽 5 : 4 : 3，逐级下沉，齐整的等宽三栏是营销页的默认姿态。
 * 高度写成 clamp：窄屏统一压到 180px 一档，缩略图才不会被放大裁掉两侧。
 */
const SEED_LAYOUT = [
  { span: "lg:col-span-5", offset: "", height: "clamp(200px, 22vw, 280px)" },
  { span: "lg:col-span-4", offset: "lg:mt-14", height: "clamp(180px, 17vw, 220px)" },
  { span: "lg:col-span-3", offset: "lg:mt-28", height: "clamp(160px, 15vw, 190px)" },
] as const;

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
 * 品牌标记：brand/atoms-mark.svg 的内联版。
 * 外框与四个轨道粒子用 currentColor，核用 --color-core-ink —— 亮色下 #cbe94f 在画布上只有 1.2:1，
 * 22px 的核看不见；core-ink 是同一色系的深一档，暗色下就是那颗发光的酸绿。
 */
function AtomMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true" fill="none">
      <path
        d="M38 14 H66 A20 20 0 0 1 86 34 V66 A20 20 0 0 1 66 86 H34 A20 20 0 0 1 14 66 V38"
        stroke="currentColor"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <circle cx="50" cy="50" r="8.5" fill="var(--color-core-ink)" />
      <rect x="46" y="10" width="8" height="8" fill="currentColor" />
      <rect x="86" y="46" width="8" height="8" fill="currentColor" />
      <rect x="46" y="86" width="8" height="8" fill="currentColor" />
      <rect x="10" y="46" width="8" height="8" fill="currentColor" />
    </svg>
  );
}

interface Props {
  navigate: (to: string) => void;
  theme: Theme;
  onToggleTheme: () => void;
}

export function Home({ navigate, theme, onToggleTheme }: Props) {
  const [config, setConfig] = useState<Config | null>(null);
  const [cards, setCards] = useState<ProjectCard[]>([]);
  const [style, setStyle] = useState<StyleId | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recent, setRecent] = useState<RecentEntry[]>([]);

  useEffect(() => {
    setRecent(readRecent());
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
    forgetVisit(id);
    setRecent((current) => current.filter((item) => item.id !== id));
    setCards((current) => current.filter((card) => card.id !== id));
  }

  const listed = new Set(cards.map((card) => card.id));
  const elsewhere = recent.filter((entry) => !listed.has(entry.id));
  const ready = config?.modelReady ?? false;
  const seeds = cards.filter((card) => card.seed);
  const mine = cards.filter((card) => !card.seed);

  return (
    <>
      <div className="grain" aria-hidden="true" />

      <main ref={revealRef} className="relative min-h-[100dvh] pb-24">
        <a className="skip-link" href="#composer">
          跳到输入框
        </a>

        {/* 导航：64px，画布底，发丝线分隔。滚动时粘顶起雾。 */}
        <header className="sticky top-0 z-30 border-b border-hairline bg-canvas/78 backdrop-blur-md">
          <div className="mx-auto flex h-16 w-full max-w-[1216px] items-center justify-between px-5 sm:px-8">
            <a
              href="/"
              onClick={(event) => {
                event.preventDefault();
                navigate("/");
              }}
              className="flex items-center gap-2.5 text-ink transition-opacity duration-300 hover:opacity-70"
            >
              <AtomMark className="h-[22px] w-[22px]" />
              <span className="text-[15px] font-semibold tracking-[-0.01em]">Atoms</span>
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

        {/* 承诺：一句话进，一个应用出。 */}
        <section className="relative overflow-hidden">
          <div className="core-grid pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
          <div
            className="core-glow pointer-events-none absolute -top-24 -right-32 h-[340px] w-[340px] sm:-top-32 sm:right-[-8%] sm:h-[560px] sm:w-[560px]"
            aria-hidden="true"
          />

          <div className="mx-auto w-full max-w-[1216px] px-5 pt-16 sm:px-8 sm:pt-24">
            <p className="eyebrow">Atoms · 单文件 HTML 生成器</p>

            <h1 className="mt-6 max-w-[15ch] text-balance text-[clamp(2.6rem,6.4vw,4.5rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-ink">
              一句话，
              <br />
              一个应用。
            </h1>
            <p className="mt-7 max-w-[50ch] text-[18px] leading-[1.7] text-muted">
              说一句话。四个 agent 接手：写需求、定风格、写代码、验收，逐条过了才交付。
              做完的应用当场运行，追问随时改。
            </p>

            <div id="composer" className="mt-10 max-w-[690px] scroll-mt-28">
              <Composer
                placeholder="描述你想要的应用，例如「做个番茄钟，到点提醒我休息」"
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
                  className="rounded-full border border-hairline bg-surface px-3.5 py-1.5 text-[13px] text-muted transition-colors duration-300 hover:border-ink hover:bg-ink hover:text-canvas active:scale-[0.98] disabled:opacity-40"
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
        </section>

        {/* 证据：三件示例应用，当场能上手。错位排布，不摆三张等宽卡。 */}
        <section
          id="gallery"
          className="mx-auto mt-24 w-full max-w-[1216px] scroll-mt-28 px-5 sm:mt-32 sm:px-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <h2 className="max-w-[30ch] text-balance text-[clamp(1.5rem,2.4vw,2rem)] font-semibold leading-[1.25] tracking-[-0.02em] text-ink">
              现在就能上手的三件。真实运行，不是截图。
            </h2>
            <p className="text-[13px] text-muted">点开就能上手；对它追问一句，就是你的版本。</p>
          </div>
          <div className="mt-8 grid gap-5 lg:grid-cols-12 lg:items-start">
            {seeds.map((card, index) => {
              const layout = SEED_LAYOUT[index] ?? { span: "", offset: "", height: 220 };
              return (
                <article
                  key={card.id}
                  data-reveal
                  data-delay={String(index + 1)}
                  className={cn("group min-w-0", layout.span, layout.offset)}
                >
                  <div className="overflow-hidden rounded-md border border-hairline bg-surface transition-colors duration-300 group-hover:border-hairline-strong">
                    <button
                      type="button"
                      onClick={() => navigate(`/w/${card.id}`)}
                      aria-label={`打开示例 ${card.title}`}
                      className="block w-full text-left"
                    >
                      <PreviewThumb id={card.id} version={card.version} title={card.title} height={layout.height} />
                      <div className="px-4 py-3.5">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[14px] font-medium text-ink">{card.title}</span>
                          <span className="text-[13px] text-muted">
                            {card.style !== null ? STYLE_DIRECTIONS[card.style].name : ""}
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] text-muted">
                          {SEED_NOTES[card.id] ?? "点开就能上手"}
                        </p>
                      </div>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 过程：四个角色是四段高度，一句话从地面爬到平流层。 */}
        <section
          id="crew"
          className="mx-auto mt-24 w-full max-w-[1216px] scroll-mt-28 px-5 sm:mt-32 sm:px-8"
        >
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-28">
                <p className="eyebrow">Process · 0 m — 50 km</p>
                <h2 className="mt-5 max-w-[24ch] text-balance text-[clamp(1.5rem,2.4vw,2rem)] font-semibold leading-[1.25] tracking-[-0.02em] text-ink">
                  四个 agent 接手之后，每一步都看得见。
                </h2>
                <p className="mt-4 max-w-[38ch] text-[14px] leading-relaxed text-muted">
                  角色之间不互相客套，也不重复。你能看着需求被逐条判定、风格被写成具体数值、
                  代码被写出来，再被逐条验收。
                </p>
              </div>
            </div>

            <ol className="lg:col-span-8 overflow-hidden rounded-xl">
              {CREW.map(([name, job, detail], index) => {
                const rung = CLIMB[index];
                return (
                  <li
                    key={name}
                    data-reveal
                    data-delay={String(index + 1)}
                    className={rung.band}
                  >
                    <div className="flex gap-6 px-6 py-7 sm:gap-10 sm:px-9">
                      <div className="w-20 shrink-0 font-mono text-[11px] leading-relaxed tracking-[0.06em] climb-num">
                        <span className="tabular-nums">{rung.num}</span>
                        <b className="mt-1 block font-sans text-[24px] font-semibold leading-none tracking-[-0.02em] climb-ink">
                          {rung.alt}
                        </b>
                        <span className="mt-1 block">{rung.sky}</span>
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[17px] font-semibold tracking-[-0.01em] climb-ink">{name}</h3>
                        <p className="mt-2 max-w-[46ch] text-[15px] leading-relaxed climb-soft">{job}</p>
                        <p className="mt-1.5 max-w-[46ch] text-[13px] leading-relaxed climb-soft">{detail}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* 你的应用 */}
        {mine.length > 0 ? (
          <section className="mx-auto mt-24 w-full max-w-[1216px] px-5 sm:mt-32 sm:px-8">
            <h2 className="text-balance text-[clamp(1.5rem,2.4vw,2rem)] font-semibold leading-[1.25] tracking-[-0.02em] text-ink">
              你的应用。追问可以继续改稿。
            </h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {mine.map((card, index) => (
                <article
                  key={card.id}
                  data-reveal
                  data-delay={String(Math.min(index + 1, 4))}
                  className="group min-w-0 overflow-hidden rounded-md border border-hairline bg-surface transition-colors duration-300 hover:border-hairline-strong"
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/w/${card.id}`)}
                    aria-label={`打开 ${card.title}`}
                    className="block w-full text-left"
                  >
                    <PreviewThumb id={card.id} version={card.version} title={card.title} height="clamp(180px, 26vw, 200px)">
                      <div className="flex h-full items-center justify-center text-[13px] text-muted">
                        机组正在写
                      </div>
                    </PreviewThumb>
                    <div className="px-4 py-3.5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[14px] font-medium text-ink">{card.title}</span>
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
                  <div className="flex justify-end border-t border-hairline px-4 py-2">
                    <button
                      type="button"
                      onClick={() => remove(card.id)}
                      className="text-[13px] text-muted transition-colors duration-300 hover:text-alert"
                    >
                      删除
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {/* 最近打开 */}
        {elsewhere.length > 0 ? (
          <section className="mx-auto mt-24 w-full max-w-[1216px] px-5 sm:mt-32 sm:px-8">
            <p className="text-[13px] text-muted">在别的浏览器或标签页里开过的，从这里回去。</p>
            <div className="mt-4 flex flex-wrap gap-3">
              {elsewhere.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => navigate(`/w/${entry.id}`)}
                  className="group flex items-center gap-3 rounded-full border border-hairline bg-surface py-1.5 pe-4 ps-3 transition-colors duration-300 hover:border-ink hover:bg-ink hover:text-canvas"
                >
                  <span className="flex overflow-hidden rounded-full" aria-hidden="true">
                    {(entry.style !== null ? STYLE_DIRECTIONS[entry.style].swatch : ["#e4e4e7", "#4d4d4d", "#171717"]).map(
                      (color) => (
                        <span key={color} className="h-2 w-2" style={{ background: color }} />
                      ),
                    )}
                  </span>
                  <span className="text-[13px] text-ink/85 group-hover:text-canvas">{entry.title}</span>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {/* 尾注 */}
        <footer className="mx-auto mt-24 w-full max-w-[1216px] px-5 sm:mt-32 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-6">
            <div className="flex items-center gap-2.5 text-ink">
              <AtomMark className="h-4 w-4" />
              <span className="text-[13px] font-medium">Atoms</span>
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
