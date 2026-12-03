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

const EXAMPLES = ["做个番茄钟", "做个销售看板", "做个能出声的鼓机", "做个单词记忆卡片"];

const CREW = [
  ["制作人", "把一句话拆成可判定的需求", "先读你给的参考图与链接，缺什么补什么"],
  ["视觉总监", "定下风格并给出具体数值", "色板、字体、圆角、动效曲线，落到能抄进 CSS 的程度"],
  ["前端工程师", "写出单文件 HTML", "零外链、可直接运行；校验不过就按原因重写"],
  ["评审员", "逐条对照需求验收", "不合格给出具体意见，最多返修一次"],
] as const;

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
  const seeds = cards.filter((card) => card.seed);

  return (
    <main ref={revealRef} className="min-h-[100dvh] pb-24">
      {/* 导航：64px，画布底，发丝线分隔。 */}
      <header className="border-b border-hairline">
        <div className="mx-auto flex h-16 w-full max-w-[1216px] items-center justify-between px-5 sm:px-8">
          <span className="text-[15px] font-semibold tracking-[-0.01em] text-ink">Atoms</span>
          <div className="flex items-center gap-2">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </div>
        </div>
      </header>

      {/* 承诺：一句话进，一个应用出。 */}
      <section className="mx-auto w-full max-w-[1216px] px-5 pt-20 sm:px-8 sm:pt-28">
        <h1 className="max-w-[15ch] text-[clamp(2.6rem,6.4vw,4.5rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-ink">
          一句话，
          <br />
          一个应用。
        </h1>
        <p className="mt-7 max-w-[50ch] text-[18px] leading-[1.7] text-muted">
          说一句话。四个 agent 接手：写需求、定风格、写代码、验收。
          几十秒后，应用就在这里运行，可以直接上手。
        </p>

        <div className="mt-10 max-w-[690px]">
          <Composer
            placeholder="描述你想要的应用，例如「做个番茄钟，到点提醒我休息」"
            submitLabel="开始生成"
            busy={busy}
            onSubmit={start}
            hint="⌘ + Enter 提交 · 可粘贴或拖入参考图 · 贴链接会去读那个网页"
          />
        </div>

        <div className="mt-6 max-w-[690px]">
          <StylePicker value={style} onChange={setStyle} />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => start(example)}
              disabled={busy}
              className="rounded-full border border-hairline bg-surface px-3.5 py-1.5 text-[13px] text-muted transition-colors duration-300 hover:border-hairline-strong hover:text-ink disabled:opacity-40"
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
      </section>

      {/* 证据：三件示例应用，当场能上手。 */}
      <section className="mx-auto mt-24 w-full max-w-[1216px] px-5 sm:mt-32 sm:px-8">
        <h2 className="max-w-[30ch] text-[clamp(1.5rem,2.4vw,2rem)] font-semibold leading-[1.25] tracking-[-0.02em] text-ink">
          现在就能上手的三件。真实运行，不是截图。
        </h2>
        <div className="mt-8 grid gap-5 lg:grid-cols-[1.4fr_1fr_1fr]">
          {seeds.map((card, index) => (
            <article
              key={card.id}
              data-reveal
              data-delay={String(index + 1)}
              className="group min-w-0"
            >
              <div className="overflow-hidden rounded-md border border-hairline bg-surface transition-colors duration-300 group-hover:border-hairline-strong">
                <button
                  type="button"
                  onClick={() => navigate(`/w/${card.id}`)}
                  aria-label={`打开示例 ${card.title}`}
                  className="block w-full text-left"
                >
                  <div className="relative h-[240px] overflow-hidden bg-canvas shadow-[0_0_0_1px_rgba(0,0,0,0.08)]">
                    {card.version > 0 ? (
                      <iframe
                        src={previewUrl(card.id, card.version)}
                        title={card.title}
                        loading="lazy"
                        sandbox="allow-scripts allow-forms"
                        className="pointer-events-none h-[720px] w-[1280px] origin-top-left border-0"
                        style={{ transform: "scale(0.28)", transformOrigin: "0 0" }}
                      />
                    ) : null}
                  </div>
                  <div className="px-4 py-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[14px] font-medium text-ink">{card.title}</span>
                      <span className="text-[13px] text-muted">
                        {card.style !== null ? STYLE_DIRECTIONS[card.style].name : ""}
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] text-muted">点开即玩，追问可以改成你的版本</p>
                  </div>
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 过程：四个角色，每一步看得见。 */}
      <section className="mx-auto mt-24 w-full max-w-[1216px] px-5 sm:mt-32 sm:px-8">
        <h2 className="max-w-[30ch] text-[clamp(1.5rem,2.4vw,2rem)] font-semibold leading-[1.25] tracking-[-0.02em] text-ink">
          四个 agent 接手之后，每一步都看得见。
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CREW.map(([name, job, detail], index) => (
            <div
              key={name}
              data-reveal
              data-delay={String(index + 1)}
              className="rounded-xl border border-hairline bg-surface p-5"
            >
              <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-ink">{name}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-ink/85">{job}</p>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">{detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 你的应用 */}
      {cards.some((card) => !card.seed) ? (
        <section className="mx-auto mt-24 w-full max-w-[1216px] px-5 sm:px-8">
          <h2 className="text-[clamp(1.5rem,2.4vw,2rem)] font-semibold tracking-[-0.02em] text-ink">
            你的应用。追问可以继续改稿。
          </h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cards
              .filter((card) => !card.seed)
              .map((card) => (
                <article
                  key={card.id}
                  data-reveal
                  className="group min-w-0 overflow-hidden rounded-md border border-hairline bg-surface transition-colors duration-300 hover:border-hairline-strong"
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/w/${card.id}`)}
                    aria-label={`打开 ${card.title}`}
                    className="block w-full text-left"
                  >
                    <div className="relative h-[200px] overflow-hidden bg-canvas shadow-[0_0_0_1px_rgba(0,0,0,0.08)]">
                      {card.version > 0 ? (
                        <iframe
                          src={previewUrl(card.id, card.version)}
                          title={card.title}
                          loading="lazy"
                          sandbox="allow-scripts allow-forms"
                          className="pointer-events-none h-[720px] w-[1280px] origin-top-left border-0"
                          style={{ transform: "scale(0.28)", transformOrigin: "0 0" }}
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[13px] text-muted">
                          机组正在写
                        </div>
                      )}
                    </div>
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
        <section className="mx-auto mt-20 w-full max-w-[1216px] px-5 sm:px-8">
          <p className="text-[13px] text-muted">在别的浏览器或标签页里开过的，从这里回去。</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {elsewhere.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => navigate(`/w/${entry.id}`)}
                className="group flex items-center gap-3 rounded-full border border-hairline bg-surface py-1.5 pr-4 pl-3 transition-colors duration-300 hover:border-hairline-strong"
              >
                <span className="flex overflow-hidden rounded-full" aria-hidden="true">
                  {(entry.style !== null ? STYLE_DIRECTIONS[entry.style].swatch : ["#e4e4e7", "#4d4d4d", "#171717"]).map(
                    (color) => (
                      <span key={color} className="h-2 w-2" style={{ background: color }} />
                    ),
                  )}
                </span>
                <span className="text-[13px] text-ink/85 group-hover:text-ink">{entry.title}</span>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {/* 尾注 */}
      <footer className="mx-auto mt-24 w-full max-w-[1216px] px-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-6">
          <span className="text-[13px] font-medium text-ink">Atoms</span>
          <span className="text-[13px] text-muted">
            产物零外链，自包含单文件 HTML · 跑在 Cloudflare 的 Durable Object 上
          </span>
        </div>
      </footer>
    </main>
  );
}
