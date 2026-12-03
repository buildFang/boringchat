import { useEffect, useState } from "react";
import { Composer } from "../components/composer";
import { StylePicker } from "../components/style-picker";
import { STYLE_DIRECTIONS } from "../shared/styles";
import type { Config, ProjectCard, StyleId, UploadInput } from "../shared/protocol";
import type { Theme } from "../theme";
import { ThemeToggle } from "../components/theme-toggle";
import { createProject, deleteProject, getConfig, listProjects, previewUrl } from "./api";
import { forgetVisit, readRecent, type RecentEntry } from "./recent";
import { useReveal } from "../hooks/use-reveal";
import { cn } from "@/lib/utils";

const EXAMPLES = ["做个番茄钟", "做个销售看板", "做个能出声的鼓机", "做个单词记忆卡片"];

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
  const seeds = cards.filter((card) => card.seed).slice(0, 3);

  return (
    <main ref={revealRef} className="editorial relative min-h-[100dvh] pb-32">
      <div className="grain" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-[1280px] px-4 pt-20 sm:px-8 sm:pt-28">
        {/* Editorial Split：左边巨型字与输入，右边三件示例按 Z 轴层叠 */}
        <div className="grid items-start gap-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
          <section>
            <div className="flex items-center justify-between gap-4">
              <p data-reveal className="eyebrow inline-flex items-center gap-2 rounded-full border border-hairline px-3 py-1">
                <span className="h-1.5 w-1.5 rounded-full bg-signal" aria-hidden="true" />
                Atoms · 一句话工厂
              </p>
              <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            </div>
            <h1
              data-reveal
              data-delay="1"
              className="mt-7 font-display text-[clamp(3rem,7.2vw,6.4rem)] leading-[0.98] tracking-[-0.035em]"
            >
              一句话，
              <br />
              一个能玩的
              <br />
              应用。
            </h1>
            <p
              data-reveal
              data-delay="2"
              className="mt-7 max-w-[46ch] text-[16.5px] leading-[1.8] text-muted"
            >
              四个 agent 角色分工：制作人写需求，视觉总监定风格，前端工程师写代码，评审员逐条验收。
              产物是一个自包含的 HTML 文件，右侧当场能点。整条流水线跑在 Durable Object 的 SQLite 上，关掉页面回来还在。
            </p>

            <div data-reveal data-delay="3" className="mt-10">
              <Composer
                placeholder="想让它做个什么？例如「做个番茄钟，到点提醒我休息」"
                submitLabel="开始生成"
                busy={busy}
                onSubmit={start}
                hint="⌘ + Enter 提交 · 可粘贴或拖入参考图 · 贴链接会去读那个网页"
              />
            </div>

            <div data-reveal data-delay="4" className="mt-6">
              <p className="eyebrow mb-3">风格方向 · 留空由视觉总监决定</p>
              <StylePicker value={style} onChange={setStyle} />
            </div>

            <div data-reveal data-delay="4" className="mt-6 flex flex-wrap gap-2">
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => start(example)}
                  disabled={busy}
                  className="rounded-full border border-hairline px-3.5 py-1.5 text-[12px] text-muted transition-all duration-500 ease-mass hover:border-ink/25 hover:text-ink active:scale-[0.97] disabled:opacity-40"
                >
                  {example}
                </button>
              ))}
            </div>

            {error !== null ? (
              <p className="mt-5 rounded-2xl border border-alert/40 bg-alert/10 px-4 py-3 text-[13px] text-alert">{error}</p>
            ) : null}

            {config !== null && config.demo ? (
              <div className="mt-6 rounded-2xl border border-brass/30 bg-white/70 px-5 py-4">
                <p className="font-mono text-[10px] tracking-[0.2em] text-brass uppercase">离线演示模式</p>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">
                  没有检测到模型凭证，现在用 pi-ai 的 faux provider 脚本化扮演四个角色。
                  会话、工具、校验与 Durable Object 存储走的都是真实路径，只有模型这一段是脚本，
                  产物从内置的应用模板按选定风格渲染。配好{" "}
                  <code className="font-mono text-ink">ATOMS_MODEL_BASE_URL</code>、
                  <code className="font-mono text-ink">ATOMS_MODEL_API_KEY</code> 与{" "}
                  <code className="font-mono text-ink">ATOMS_MODEL</code> 后重启，就换成真实模型生成。
                </p>
              </div>
            ) : null}

            {config !== null && !ready ? (
              <div className="mt-6 rounded-2xl border border-alert/35 bg-alert/8 px-5 py-4">
                <p className="font-mono text-[10px] tracking-[0.2em] text-alert uppercase">模型未配置</p>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">
                  生成需要模型。设置 <code className="font-mono text-ink">ATOMS_MODEL_BASE_URL</code>、
                  <code className="font-mono text-ink">ATOMS_MODEL_API_KEY</code> 与{" "}
                  <code className="font-mono text-ink">ATOMS_MODEL</code> 后重启开发服务器；
                  或者在 Cloudflare 上配好 AI Gateway。下面的示例作品不依赖模型，现在就能玩。
                </p>
              </div>
            ) : null}
          </section>

          <section className="relative hidden lg:block" aria-label="示例作品">
            {/* Z 轴层叠：三件示例斜置堆起来，hover 摆正 */}
            {seeds.map((card, index) => {
              const tilt = [-2.4, 1.6, 3][index] ?? 0;
              const lift = index * 92;
              return (
                <div
                  key={card.id}
                  data-reveal
                  data-delay={String(index + 1)}
                  className="absolute w-[80%] transition-all duration-700 ease-mass"
                  style={{
                    top: `${lift}px`,
                    zIndex: 10 - index,
                    transform: `rotate(${tilt}deg)`,
                    insetInlineStart: `${index * 38}px`,
                  }}
                >
                  <div className="bezel transition-transform duration-700 ease-mass hover:rotate-0">
                    <div className="bezel-core overflow-hidden">
                      <button
                        type="button"
                        onClick={() => navigate(`/w/${card.id}`)}
                        aria-label={`打开示例 ${card.title}`}
                        className="group block w-full text-left"
                      >
                        <div className="relative h-[236px] overflow-hidden border-b border-hairline bg-canvas">
                          {card.version > 0 ? (
                            <iframe
                              src={previewUrl(card.id, card.version)}
                              title={card.title}
                              loading="lazy"
                              sandbox="allow-scripts allow-forms"
                              className="pointer-events-none h-[700px] w-[1180px] origin-top-left border-0"
                              style={{ transform: "scale(0.26)" }}
                            />
                          ) : null}
                        </div>
                        <div className="flex items-center justify-between px-4 py-3">
                          <span className="text-[13px] tracking-tight text-ink">{card.title}</span>
                          <span className="font-mono text-[9.5px] tracking-[0.16em] text-muted uppercase">
                            {card.style !== null ? STYLE_DIRECTIONS[card.style].name : ""}
                          </span>
                        </div>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            <div className="h-[400px]" aria-hidden="true" />
          </section>
        </div>

        {/* 机组：编辑体四步说明 */}
        <section className="mt-28">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
            <div data-reveal>
              <p className="eyebrow">机组 · 怎么工作</p>
              <h2 className="mt-4 font-display text-[clamp(1.9rem,3.4vw,2.8rem)] leading-[1.1] tracking-[-0.025em]">
                四个角色，一条流水线。
              </h2>
              <p className="mt-5 max-w-[44ch] text-[15.5px] leading-[1.8] text-muted">
                每个角色是一个独立的 agent 运行时。制作人先读你给的参考图与链接，
                视觉总监把风格落成能抄进 CSS 的数值，前端工程师写出零外链的单文件 HTML，
                评审员逐条对照需求验收，最多一次返修。
              </p>
            </div>
            <ol className="space-y-0 border-t border-hairline">
              {[
                ["制作人", "把一句话变成 4 到 8 条可判定的需求"],
                ["视觉总监", "选定风格方向，给出能抄进 CSS 的数值"],
                ["前端工程师", "写单文件 HTML，零外链，校验不过就重写"],
                ["评审员", "逐条对照需求验收，最多一次返修"],
              ].map(([name, job], index) => (
                <li
                  key={name}
                  data-reveal
                  data-delay={String(index + 1)}
                  className="flex gap-5 border-b border-hairline py-6"
                >
                  <span className="mt-1 font-mono text-[11px] text-brass">{String(index + 1).padStart(2, "0")}</span>
                  <span className="min-w-0">
                    <span className="block text-[15px] tracking-tight text-ink">{name}</span>
                    <span className="mt-1 block text-[13px] leading-relaxed text-muted">{job}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {elsewhere.length > 0 ? (
          <section className="mt-24">
            <div data-reveal className="flex items-baseline justify-between border-b border-hairline pb-4">
              <h2 className="font-display text-[26px] tracking-[-0.02em]">最近打开</h2>
              <p className="eyebrow">在别的浏览器或标签页开过的</p>
            </div>
            <div data-reveal className="mt-5 flex flex-wrap gap-2.5">
              {elsewhere.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => navigate(`/w/${entry.id}`)}
                  className="group flex items-center gap-3 rounded-full border border-hairline bg-surface py-2 pr-4 pl-3 transition-all duration-500 ease-mass hover:border-brass/50 active:scale-[0.98]"
                >
                  <span className="flex overflow-hidden rounded-full" aria-hidden="true">
                    {(entry.style !== null ? STYLE_DIRECTIONS[entry.style].swatch : ["#efebdd", "#6b6a62", "#141412"]).map(
                      (color) => (
                        <span key={color} className="h-2.5 w-2.5" style={{ background: color }} />
                      ),
                    )}
                  </span>
                  <span className="text-[13px] text-ink/85 group-hover:text-ink">{entry.title}</span>
                  <span className="font-mono text-[9.5px] tracking-[0.14em] text-muted uppercase">{entry.id}</span>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        <section className="mt-24">
          <div data-reveal className="flex items-baseline justify-between border-b border-hairline pb-4">
            <h2 className="font-display text-[30px] tracking-[-0.02em]">我的项目与示例</h2>
            <p className="eyebrow">{cards.length} 件</p>
          </div>

          <div className="mt-9 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card, index) => {
              const lead = index === 0;
              return (
                <article
                  key={card.id}
                  data-reveal
                  data-delay={String(Math.min(3, index % 3) + 1)}
                  className={cn("bezel group min-w-0 overflow-hidden", lead && "sm:col-span-2")}
                >
                  <div className="bezel-core overflow-hidden">
                    <button
                      type="button"
                      onClick={() => navigate(`/w/${card.id}`)}
                      className="block w-full text-left"
                      aria-label={`打开 ${card.title}`}
                    >
                      <div
                        className={cn(
                          "relative overflow-hidden border-b border-hairline bg-canvas",
                          lead ? "h-[300px]" : "h-[210px]",
                        )}
                      >
                        {card.version > 0 ? (
                          <iframe
                            src={previewUrl(card.id, card.version)}
                            title={card.title}
                            loading="lazy"
                            sandbox="allow-scripts allow-forms"
                            className={cn(
                              "pointer-events-none origin-top-left border-0",
                              lead ? "h-[980px] w-[1240px]" : "h-[760px] w-[1280px]",
                            )}
                            style={{
                              transform: lead ? "scale(0.42)" : "scale(0.25)",
                              transformOrigin: "0 0",
                            }}
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center font-mono text-[11px] tracking-[0.2em] text-muted uppercase">
                            生成中
                          </div>
                        )}
                      </div>
                      <div className="p-5">
                        <div className="flex items-center gap-2">
                          {card.style !== null ? (
                            <span className="flex overflow-hidden rounded-full" aria-hidden="true">
                              {STYLE_DIRECTIONS[card.style].swatch.map((color) => (
                                <span key={color} className="h-2 w-2" style={{ background: color }} />
                              ))}
                            </span>
                          ) : null}
                          <span className="font-mono text-[10px] tracking-[0.16em] text-muted uppercase">
                            {card.style !== null ? STYLE_DIRECTIONS[card.style].name : "待定"}
                            {card.seed ? " · 示例" : ""}
                          </span>
                        </div>
                        <h3 className={cn("mt-2.5 tracking-tight text-ink", lead ? "text-[19px]" : "text-[16px]")}>
                          {card.title}
                        </h3>
                        <p className="mt-1 line-clamp-1 text-[12.5px] text-muted">{card.prompt}</p>
                      </div>
                    </button>
                    {!card.seed ? (
                      <div className="flex justify-end border-t border-hairline px-4 py-2">
                        <button
                          type="button"
                          onClick={() => remove(card.id)}
                          className="font-mono text-[10px] tracking-[0.16em] text-muted uppercase transition-colors duration-500 hover:text-alert"
                        >
                          删除
                        </button>
                      </div>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}