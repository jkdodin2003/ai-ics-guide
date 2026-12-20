import { Globe2, MapPin, Plug, Store, Terminal, Wrench } from "lucide-react";
import { NextStep } from "../components/NextStep";
import { Checkbox, Chip, CopyButton, ExternalButton, PageHeader, Stat, cx } from "../components/ui";
import { useCatalog, useProgress } from "../lib/context";
import { toast, useStore } from "../lib/store";
import type { Agent, Tone } from "../lib/types";

function badgeTone(b: string): Tone | undefined {
  if (b.includes("国内直连")) return "teal";
  if (b.includes("推荐")) return "blue";
  if (b.includes("高阶")) return "violet";
  return undefined;
}

export function AgentsPage() {
  const c = useCatalog();
  const p = useProgress();
  const go = useStore((s) => s.go);

  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="Step 01 · 选装 AI Agent"
        title="先挑一款顺手的 AI Agent"
        desc="Agent 就是帮你动手干活的 AI 助手。新手装好 1 款就够用，国内网络环境可优先从「国内直连板块」挑起；装好后点卡片右上角「我已装好」打卡。"
        right={<Stat label="已装好" value={p.steps.agents.value} total={p.steps.agents.total} ok={p.steps.agents.done} />}
      />

      <div className="mx-auto max-w-[1320px] px-8 pt-6 pb-8">
        <div className="grid grid-cols-2 gap-6 max-[1180px]:grid-cols-1">
          {c.regions.map((region, ri) => {
            const agents = c.agents.filter((a) => a.region === region.id);
            if (!agents.length) return null;
            const isCn = region.id === "cn";
            return (
              <section key={region.id} className="min-w-0">
                <div className="mb-3 flex items-start gap-3">
                  <span
                    data-tone={isCn ? "teal" : "blue"}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border"
                    style={{ background: "var(--tone-bg)", borderColor: "var(--tone-line)", color: "var(--tone)" }}
                  >
                    {isCn ? <MapPin size={17} /> : <Globe2 size={17} />}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-ink">{region.title}</h2>
                      {region.tag ? <Chip tone={isCn ? "teal" : "blue"}>{region.tag}</Chip> : null}
                      <span className="font-mono text-xs text-ink-4">{agents.length} 款</span>
                    </div>
                    {region.summary ? <p className="mt-0.5 text-sm text-ink-3">{region.summary}</p> : null}
                  </div>
                </div>
                <div className="flex flex-col gap-3">
                  {agents.map((a, i) => (
                    <AgentCard key={a.id} agent={a} tone={isCn ? "teal" : "blue"} index={ri * 3 + i} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        <NextStep show={p.steps.agents.done} action="进入第二步" onClick={() => go("arsenal")}>
          Agent 已就位，进入第二步挑选你的工控技能包
        </NextStep>
      </div>
    </div>
  );
}

function AgentCard({ agent: a, tone, index }: { agent: Agent; tone: Tone; index: number }) {
  const installed = useStore((s) => s.installedAgents.includes(a.id));
  const toggle = useStore((s) => s.toggleAgent);

  const links: { label: string; url: string; primary?: boolean }[] = [];
  if (a.officialUrl) links.push({ label: "官网直达", url: a.officialUrl, primary: true });
  if (a.repoUrl) links.push({ label: "GitHub 仓库", url: a.repoUrl });
  if (a.docsUrl) links.push({ label: "官方文档", url: a.docsUrl });

  return (
    <article
      className={cx("card rise relative overflow-hidden p-4 transition-[border-color,box-shadow] duration-200")}
      style={{
        ["--i" as string]: index,
        borderColor: installed ? "var(--ok-line)" : undefined,
        boxShadow: installed ? "0 0 0 1px var(--ok-line), var(--shadow-sm)" : undefined,
      }}
    >
      {installed ? <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: "var(--ok-led)" }} /> : null}
      <div className="flex items-start gap-3">
        <span
          data-tone={tone}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border font-mono text-[15px] font-bold"
          style={{ background: "var(--tone-bg)", borderColor: "var(--tone-line)", color: "var(--tone)" }}
          aria-hidden
        >
          {a.monogram ?? a.name.slice(0, 2)}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-md leading-snug font-bold text-ink">{a.name}</h3>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {a.badges.map((b) => (
              <Chip key={b} tone={badgeTone(b)} plain={!badgeTone(b)}>
                {b}
              </Chip>
            ))}
          </div>
        </div>
        <button
          className="flex shrink-0 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm font-semibold transition-colors"
          style={
            installed
              ? { background: "var(--ok-soft)", borderColor: "var(--ok-line)", color: "var(--ok-ink)" }
              : { background: "var(--surface)", borderColor: "var(--line-2)", color: "var(--ink-2)" }
          }
          onClick={() => {
            toggle(a.id);
            if (!installed)
              toast({ kind: "success", title: `已打卡：${a.shortName ?? a.name} 已装好`, detail: "进度已自动保存到本机" });
          }}
          aria-pressed={installed}
        >
          <Checkbox checked={installed} tone="ok" />
          我已装好
        </button>
      </div>

      <p className="mt-3 text-base leading-relaxed text-ink-3">{a.summary}</p>

      <div className="mt-3 flex flex-col gap-1.5 text-sm text-ink-3">
        {a.envHint ? (
          <div className="flex items-center gap-2">
            <Plug size={13} className="shrink-0 text-ink-4" />
            <span>
              环境提示：<span className="font-medium text-ink-2">{a.envHint}</span>
            </span>
          </div>
        ) : null}
        {a.tips?.map((t) => (
          <div key={t} className="flex items-center gap-2">
            <Store size={13} className="shrink-0 text-ink-4" />
            <span>{t}</span>
          </div>
        ))}
      </div>

      {a.commands?.length ? (
        <div className="mt-3 flex flex-col gap-1.5">
          {a.commands.map((cmd) => (
            <div key={cmd.command} className="flex items-center gap-2.5 rounded-lg border border-line bg-surface-2 py-1.5 pr-1.5 pl-3">
              <Terminal size={13} className="shrink-0 text-ink-4" />
              <div className="min-w-0 flex-1">
                <div className="text-2xs text-ink-4">{cmd.label}</div>
                <code className="block truncate font-mono text-[12px] text-ink select-text">{cmd.command}</code>
              </div>
              <CopyButton
                size="sm"
                variant="secondary"
                label="复制命令"
                copiedLabel="已复制"
                getText={() => cmd.command}
                toastTitle="安装命令已复制"
                toastDetail="粘贴到 PowerShell / 终端里回车执行即可"
              />
            </div>
          ))}
        </div>
      ) : null}

      <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-line pt-3">
        {links.map((l) => (
          <ExternalButton key={l.url} url={l.url} variant={l.primary ? "soft" : "secondary"} icon={l.primary ? "external" : undefined}>
            {l.label}
          </ExternalButton>
        ))}
        {a.links?.map((l) => (
          <ExternalButton key={l.url} url={l.url} variant="ghost">
            {l.label}
          </ExternalButton>
        ))}
      </div>

      {a.companionTools?.length ? (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-lg bg-surface-2 px-3 py-2 text-sm">
          <Wrench size={13} className="text-ink-4" />
          <span className="text-ink-3">配套小工具：</span>
          {a.companionTools.map((t) => (
            <ExternalButton key={t.url} url={t.url} variant="ghost" className="!h-6 !px-1.5">
              {t.name}
            </ExternalButton>
          ))}
        </div>
      ) : null}
    </article>
  );
}

