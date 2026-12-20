import { Moon, Settings2, Sun, Zap } from "lucide-react";
import { Fragment } from "react";
import { useCatalog, useCatalogCtx, useProgress } from "../lib/context";
import { useStore } from "../lib/store";
import type { Route } from "../lib/types";
import { cx, ExternalText, GithubMark, LogoMark, prettyUrl } from "./ui";

interface StepDef {
  route: Route;
  num: string;
  title: string;
  status: string;
  done: boolean;
  initial?: boolean;
  cond?: string;
}

export function Sidebar({ onOpenSettings }: { onOpenSettings: () => void }) {
  const c = useCatalog();
  const { state } = useCatalogCtx();
  const route = useStore((s) => s.route);
  const go = useStore((s) => s.go);
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const p = useProgress();

  const steps: StepDef[] = [
    { route: "home", num: "S0", title: "总览 · 开始", status: "4 步闭环", done: true, initial: true, cond: "开始" },
    {
      route: "agents",
      num: "S1",
      title: "选装 AI Agent",
      status: `已装 ${p.steps.agents.value}/${p.steps.agents.total}`,
      done: p.steps.agents.done,
      cond: "Agent 已就位",
    },
    {
      route: "arsenal",
      num: "S2",
      title: "工控弹药库",
      status: `已部署 ${p.steps.arsenal.value}/${p.steps.arsenal.total}`,
      done: p.steps.arsenal.done,
      cond: "工具已部署",
    },
    {
      route: "sop",
      num: "S3",
      title: "项目实战 SOP",
      status: `打卡 ${p.steps.sop.value}/${p.steps.sop.total}`,
      done: p.steps.sop.done,
    },
  ];

  const hasExternal = state.reports.some((r) => r.status === "merged");
  const hasError = state.reports.some((r) => r.status === "error");

  return (
    <aside className="no-select flex h-full w-[252px] shrink-0 flex-col border-r border-line bg-surface">
      {/* brand */}
      <div className="side-brand flex items-center gap-3 px-5 pt-5 pb-4">
        <LogoMark size={36} />
        <div className="min-w-0">
          <div className="truncate text-[15px] leading-tight font-bold tracking-[-0.01em] text-ink">{c.app.title}</div>
          <div className="mt-0.5 truncate text-xs text-ink-3">{c.app.subtitle}</div>
        </div>
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-4 pt-2 pb-3" aria-label="主导航">
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="font-mono text-2xs font-semibold tracking-[0.1em] text-ink-4">流程 · SFC</span>
          <span className="font-mono text-2xs text-ink-4">{p.percent}%</span>
        </div>
        <div className="pl-1">
          {steps.map((s, i) => {
            const active = route === s.route;
            const next = steps[i + 1];
            return (
              <Fragment key={s.route}>
                <button
                  className="sfc-step"
                  data-active={active}
                  data-done={s.done && s.route !== "home"}
                  data-initial={s.initial ? "true" : undefined}
                  onClick={() => go(s.route)}
                  aria-current={active ? "page" : undefined}
                >
                  {active ? <span className="sfc-token" aria-hidden /> : null}
                  <span className="sfc-num">{s.num}</span>
                  <span className="min-w-0 flex-1">
                    <span className={cx("block truncate text-base font-semibold", active ? "text-ink" : "text-ink-2")}>
                      {s.title}
                    </span>
                    <span className="tnum block truncate font-mono text-2xs text-ink-4">{s.status}</span>
                  </span>
                  {s.route !== "home" ? <span className="led" data-on={s.done} aria-hidden /> : null}
                </button>
                {next ? (
                  <div className="sfc-link" data-done={s.route === "home" ? p.steps.agents.done : s.done}>
                    <span className="bar" />
                    <span className="cond">{s.cond}</span>
                  </div>
                ) : null}
              </Fragment>
            );
          })}
        </div>

        {/* jump: scenario matcher */}
        <div className="side-jump mt-5 mb-2 flex items-center gap-2 px-1">
          <span className="font-mono text-2xs font-semibold tracking-[0.1em] text-ink-4">快速通道 · JUMP</span>
          <span className="h-px flex-1 bg-line" />
        </div>
        <button
          className="sfc-step"
          data-active={route === "scenarios"}
          onClick={() => go("scenarios")}
          aria-current={route === "scenarios" ? "page" : undefined}
        >
          {route === "scenarios" ? <span className="sfc-token" aria-hidden /> : null}
          <span className="sfc-num">
            <Zap size={12} strokeWidth={2.4} />
          </span>
          <span className="min-w-0 flex-1">
            <span
              className={cx(
                "block truncate text-base font-semibold",
                route === "scenarios" ? "text-ink" : "text-ink-2",
              )}
            >
              场景速配器
            </span>
            <span className="block truncate text-2xs text-ink-4">我要做什么项目 · {c.scenarios.length} 个场景</span>
          </span>
        </button>
      </nav>

      {/* milestones as an I/O module */}
      <div className="mx-4 mb-3 rounded-[10px] border border-line bg-surface-2 px-3 pt-2.5 pb-2.5">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-ink-2">闭环进度</span>
          <span className="tnum font-mono text-xs font-semibold text-ink-2">
            {p.doneCount}
            <span className="text-ink-4">/{p.milestones.length}</span>
          </span>
        </div>
        <div className="flex gap-1.5">
          {p.milestones.map((m) => (
            <div key={m.id} className="io-cell" data-on={m.done} title={`${m.label}${m.done ? "（已完成）" : ""}`}>
              <span className="io-led" data-on={m.done} />
              <span className="io-label">{m.short}</span>
            </div>
          ))}
        </div>
      </div>

      {/* footer: utilities + title block */}
      <div className="border-t border-line px-4 pt-3 pb-4">
        <div className="mb-3 flex items-center gap-1.5">
          <div className="seg-ctl" role="radiogroup" aria-label="主题">
            <button data-active={theme === "light"} onClick={() => setTheme("light")} role="radio" aria-checked={theme === "light"}>
              <Sun size={13} /> 浅色
            </button>
            <button data-active={theme === "dark"} onClick={() => setTheme("dark")} role="radio" aria-checked={theme === "dark"}>
              <Moon size={13} /> 深色
            </button>
          </div>
          <button className="icon-btn relative ml-auto" onClick={onOpenSettings} title="配置与数据" aria-label="配置与数据">
            <Settings2 size={16} />
            {hasError || hasExternal ? (
              <span
                className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full"
                style={{ background: hasError ? "var(--err)" : "var(--ok-led)" }}
              />
            ) : null}
          </button>
        </div>
        <div className="title-block">
          <span className="k">作者</span>
          <span className="flex min-w-0 items-center gap-1.5">
            <GithubMark size={12} className="shrink-0 text-ink-3" />
            <ExternalText url={c.app.authorGithub} className="truncate text-xs">
              {prettyUrl(c.app.authorGithub).replace(/^github\.com\//, "")}
            </ExternalText>
          </span>
          <span className="k">清单</span>
          <span className="tnum truncate font-mono text-2xs text-ink-3">
            v{c.version} · {hasExternal ? "内置 + 外置" : "内置"}
          </span>
        </div>
      </div>
    </aside>
  );
}
