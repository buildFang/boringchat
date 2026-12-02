import { useEffect, useState } from "react";
import { Composer } from "../components/composer";
import { StylePicker } from "../components/style-picker";
import { STYLE_DIRECTIONS } from "../shared/styles";
import type { Config, ProjectCard, StyleId, UploadInput } from "../shared/protocol";
import { createProject, deleteProject, getConfig, listProjects, previewUrl } from "./api";
import { forgetVisit, readRecent, type RecentEntry } from "./recent";

const EXAMPLES = ["做个番茄钟", "做个销售看板", "做个能出声的鼓机", "做个单词记忆卡片"];

interface Props {
  navigate: (to: string) => void;
}

export function Home({ navigate }: Props) {
  const [config, setConfig] = useState<Config | null>(null);
  const [cards, setCards] = useState<ProjectCard[]>([]);
  const [style, setStyle] = useState<StyleId | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recent, setRecent] = useState<RecentEntry[]>([]);

  useEffect(() => {
    setRecent(readRecent());
    getConfig().then(setConfig).catch(() => setConfig(null));
    listProjects()
      .then((result) => setCards(result.projects))
      .catch(() => setCards([]));
  }, []);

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

  return (
    <main className="mx-auto w-full max-w-[1180px] px-4 pt-16 pb-28 sm:px-8">
      <div className="grid gap-14 lg:grid-cols-[1.15fr_0.85fr] lg:gap-20">
        <section>
          <p className="eyebrow">Atoms · 一句话工厂</p>
          <h1 className="mt-5 font-display text-[clamp(2.4rem,5vw,4.1rem)] leading-[1.06] tracking-[-0.03em]">
            一句话，
            <br />
            一个能玩的应用。
          </h1>
          <p className="mt-6 max-w-[46ch] text-[16px] leading-[1.75] text-muted">
            四个 agent 角色分工：制作人写需求，视觉总监定风格，前端工程师写代码，评审员逐条验收。
            产物是一个自包含的 HTML 文件，右侧当场能点。整条流水线跑在 Durable Object 的 SQLite 上，关掉页面回来还在。
          </p>

          <div className="mt-9">
            <Composer
              placeholder="想让它做个什么？例如「做个番茄钟，到点提醒我休息」"
              submitLabel="开始生成"
              busy={busy}
              onSubmit={start}
              hint="⌘ + Enter 提交 · 可粘贴或拖入参考图 · 贴链接会去读那个网页"
            />
          </div>

          <div className="mt-5">
            <p className="eyebrow mb-3">风格方向 · 留空由视觉总监决定</p>
            <StylePicker value={style} onChange={setStyle} />
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => start(example)}
                disabled={busy}
                className="rounded-full border border-hairline px-3.5 py-1.5 text-[12px] text-muted transition-all duration-500 ease-mass hover:border-ink/30 hover:text-ink active:scale-[0.97] disabled:opacity-40"
              >
                {example}
              </button>
            ))}
          </div>

          {error !== null ? (
            <p className="mt-5 rounded-2xl border border-alert/40 bg-alert/10 px-4 py-3 text-[13px] text-alert">{error}</p>
          ) : null}

          {config !== null && config.demo ? (
            <div className="mt-6 rounded-2xl border border-brass/35 bg-brass/8 px-5 py-4">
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
            <div className="mt-6 rounded-2xl border border-alert/40 bg-alert/10 px-5 py-4">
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

        <section className="lg:pt-14">
          <div className="bezel">
            <div className="bezel-core p-6">
              <p className="eyebrow">机组</p>
              <ol className="mt-4 space-y-4">
                {[
                  ["制作人", "把一句话变成 4 到 8 条可判定的需求"],
                  ["视觉总监", "选定风格方向，给出能抄进 CSS 的数值"],
                  ["前端工程师", "写单文件 HTML，零外链，校验不过就重写"],
                  ["评审员", "逐条对照需求验收，最多一次返修"],
                ].map(([name, job], index) => (
                  <li key={name} className="flex gap-4">
                    <span className="mt-0.5 font-mono text-[11px] text-brass">{String(index + 1).padStart(2, "0")}</span>
                    <span>
                      <span className="block text-[14px] text-ink">{name}</span>
                      <span className="block text-[12.5px] leading-relaxed text-muted">{job}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          {config !== null && ready ? (
            <p className="mt-4 px-2 font-mono text-[10px] tracking-[0.16em] text-muted uppercase">
              {config.demo ? "离线演示机组" : `模型 ${config.provider} / ${config.modelId}`}
            </p>
          ) : null}
        </section>
      </div>

      {elsewhere.length > 0 ? (
        <section className="mt-20">
          <div className="flex items-baseline justify-between border-b border-hairline pb-4">
            <h2 className="font-display text-[26px] tracking-[-0.02em]">最近打开</h2>
            <p className="eyebrow">在别的浏览器或标签页开过的</p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {elsewhere.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => navigate(`/w/${entry.id}`)}
                className="group flex items-center gap-3 rounded-full border border-hairline py-2 pr-4 pl-3 transition-all duration-500 ease-mass hover:border-brass/50 active:scale-[0.98]"
              >
                <span className="flex overflow-hidden rounded-full" aria-hidden="true">
                  {(entry.style !== null ? STYLE_DIRECTIONS[entry.style].swatch : ["#2a2a2e", "#8d8d86", "#ededea"]).map(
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

      <section className="mt-20">
        <div className="flex items-baseline justify-between border-b border-hairline pb-4">
          <h2 className="font-display text-[30px] tracking-[-0.02em]">我的项目与示例</h2>
          <p className="eyebrow">{cards.length} 件</p>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <article key={card.id} className="bezel group">
              <div className="bezel-core overflow-hidden">
                <button
                  type="button"
                  onClick={() => navigate(`/w/${card.id}`)}
                  className="block w-full text-left"
                  aria-label={`打开 ${card.title}`}
                >
                  <div className="relative h-[190px] overflow-hidden border-b border-hairline bg-canvas">
                    {card.version > 0 ? (
                      <iframe
                        src={previewUrl(card.id, card.version)}
                        title={card.title}
                        loading="lazy"
                        sandbox="allow-scripts allow-forms"
                        className="pointer-events-none h-[760px] w-[1280px] origin-top-left border-0"
                        style={{ transform: "scale(0.25)" }}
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
                    <h3 className="mt-2.5 text-[16px] tracking-tight text-ink">{card.title}</h3>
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
          ))}
        </div>
      </section>
    </main>
  );
}