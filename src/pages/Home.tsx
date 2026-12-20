import {
  ArrowRight,
  Bot,
  ClipboardCopy,
  CornerDownLeft,
  Eye,
  ListChecks,
  MessageSquareText,
  PackageCheck,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { useCatalog, useProgress } from "../lib/context";
import { useStore } from "../lib/store";
import type { Route } from "../lib/types";
import { cx, Led, NamedIcon } from "../components/ui";

const FLOW = [
  { icon: Bot, title: "选工具", desc: "挑一款顺手的 AI Agent" },
  { icon: PackageCheck, title: "勾仓库", desc: "按品牌勾选工控 MCP / Skill" },
  { icon: ClipboardCopy, title: "复制提示词", desc: "自动拼装大白话部署话术" },
  { icon: CornerDownLeft, title: "粘贴回车", desc: "Agent 自动部署并自检" },
  { icon: ListChecks, title: "打卡推进", desc: "三段式 SOP 稳稳交付" },
];

const PRINCIPLES = [
  {
    icon: ShieldCheck,
    title: "纯引导 · 零侵入",
    desc: "不修改电脑系统配置，不在后台运行任何脚本；所有操作都由你复制给 Agent 执行，每一步都看得见。",
  },
  {
    icon: MessageSquareText,
    title: "大白话 · 全 Agent 通用",
    desc: "生成的提示词把克隆、装依赖、排错兜底、自检验收都写清楚，粘贴给任意主流 Agent 回车即可。",
  },
  {
    icon: Eye,
    title: "开源可查 · 链接直达",
    desc: "每个仓库与官网都能一键在浏览器打开核验，「作者本人开源」与「开源社区精选」清楚标注。",
  },
];

export function HomePage() {
  const c = useCatalog();
  const go = useStore((s) => s.go);
  const p = useProgress();

  const next: { route: Route; label: string } = !p.steps.agents.done
    ? { route: "agents", label: p.doneCount === 0 ? "从第一步开始" : "继续：第一步 · 选装 Agent" }
    : !p.steps.arsenal.done
      ? { route: "arsenal", label: "继续：第二步 · 弹药库" }
      : !p.steps.sop.done
        ? { route: "sop", label: "继续：第三步 · 实战 SOP" }
        : { route: "scenarios", label: "闭环已跑通 · 用场景速配开新项目" };

  const stepRows = [
    { n: "01", t: "选装 AI Agent", s: `${p.steps.agents.value}/${p.steps.agents.total} 已装`, done: p.steps.agents.done, r: "agents" as Route },
    { n: "02", t: "工控开源弹药库", s: `${p.steps.arsenal.value}/${p.steps.arsenal.total} 已部署`, done: p.steps.arsenal.done, r: "arsenal" as Route },
    { n: "03", t: "三段式实战 SOP", s: `${p.steps.sop.value}/${p.steps.sop.total} 已打卡`, done: p.steps.sop.done, r: "sop" as Route },
  ];

  return (
    <div className="page-enter">
      {/* hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div
          className="grid-paper pointer-events-none absolute inset-0"
          style={{ maskImage: "radial-gradient(120% 90% at 0% 0%, #000 30%, transparent 85%)" }}
        />
        <div
          className="pointer-events-none absolute -top-40 -right-40 h-[420px] w-[420px] rounded-full opacity-60 blur-3xl"
          style={{ background: "radial-gradient(closest-side, var(--pri-soft-2), transparent)" }}
        />
        <div className="relative mx-auto max-w-[1320px] px-8 pt-10 pb-9">
          <div className="eyebrow mb-3">AI × 工控 · 实战向导</div>
          <h1 className="text-4xl leading-[1.15] font-bold tracking-[-0.02em] text-ink">{c.app.title}</h1>
          <p className="mt-2 text-xl font-medium text-ink-2">{c.app.subtitle}</p>
          <p className="mt-4 max-w-[760px] text-md leading-relaxed text-ink-3">
            不会选 AI 工具、不会装开源 MCP / Skill、不知道怎么跟 AI 对话把项目落地？跟着走就行——
            <b className="font-semibold text-ink-2">选工具 → 勾仓库 → 复制提示词 → 粘贴回车 → 打卡推进</b>，5
            分钟跑通 PLC 编程、HMI 画面、EPLAN 图纸项目的完整闭环。
          </p>

          {/* flow */}
          <ol className="mt-8 grid items-stretch" style={{ gridTemplateColumns: "repeat(4, minmax(0,1fr) 28px) minmax(0,1fr)" }}>
            {FLOW.flatMap((f, i) => {
              const card = (
                <li key={f.title} className="rise card flex flex-col gap-2 px-4 py-3.5" style={{ ["--i" as string]: i }}>
                  <div className="flex items-center justify-between">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-pri-soft text-pri-ink">
                      <f.icon size={17} strokeWidth={2} />
                    </span>
                    <span className="font-mono text-2xs font-semibold text-ink-4">0{i + 1}</span>
                  </div>
                  <div>
                    <div className="text-md font-bold text-ink">{f.title}</div>
                    <div className="text-sm text-ink-3">{f.desc}</div>
                  </div>
                </li>
              );
              if (i === FLOW.length - 1) return [card];
              const link = (
                <li key={`${f.title}-link`} className="relative flex items-center justify-center" aria-hidden>
                  <span
                    className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2"
                    style={{
                      backgroundImage: "linear-gradient(90deg, var(--pri-line) 55%, transparent 0)",
                      backgroundSize: "6px 2px",
                    }}
                  />
                  <span className="relative grid h-5 w-5 place-items-center rounded-full border border-pri-line bg-surface text-pri-ink">
                    <ArrowRight size={11} strokeWidth={2.6} />
                  </span>
                </li>
              );
              return [card, link];
            })}
          </ol>
        </div>
      </section>

      <div className="mx-auto max-w-[1320px] px-8 py-7">
        <div className="grid grid-cols-[1.25fr_1fr] gap-5">
          {/* stepwise path */}
          <div className="card rise flex flex-col p-5" style={{ ["--i" as string]: 2 }}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-ink">按步骤走</span>
                  <span className="chip" data-tone="blue">
                    新手推荐
                  </span>
                </div>
                <p className="mt-1 text-sm text-ink-3">三步闭环，每步都有清晰的打卡点，进度自动保存在本机。</p>
              </div>
              <div className="text-right">
                <div className="tnum font-mono text-3xl leading-none font-bold text-ink">
                  {p.percent}
                  <span className="text-lg text-ink-4">%</span>
                </div>
                <div className="mt-1 text-xs text-ink-4">闭环进度</div>
              </div>
            </div>

            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface-3">
              <div
                className="h-full rounded-full transition-[width] duration-700"
                style={{ width: `${p.percent}%`, background: "linear-gradient(90deg, var(--pri), var(--ok-led))" }}
              />
            </div>

            <div className="mt-4 flex flex-col gap-2">
              {stepRows.map((s) => (
                <button
                  key={s.n}
                  onClick={() => go(s.r)}
                  className="group flex items-center gap-3 rounded-[10px] border border-line px-3.5 py-2.5 text-left transition-colors hover:border-line-strong hover:bg-surface-2"
                >
                  <span
                    className={cx(
                      "grid h-7 w-9 place-items-center rounded-md font-mono text-xs font-bold",
                      s.done ? "bg-ok-soft text-ok-ink" : "bg-surface-3 text-ink-3",
                    )}
                  >
                    {s.n}
                  </span>
                  <span className="flex-1 text-base font-semibold text-ink-2">{s.t}</span>
                  <span className="tnum font-mono text-xs text-ink-4">{s.s}</span>
                  <Led on={s.done} />
                  <ArrowRight size={15} className="text-ink-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              ))}
            </div>

            <div className="mt-5 flex items-center gap-3">
              <button className="btn btn-primary btn-lg" onClick={() => go(next.route)}>
                {next.label}
                <ArrowRight size={16} />
              </button>
              <span className="text-sm text-ink-4">也可以随时点左侧流程图跳转任意一步</span>
            </div>
          </div>

          {/* scenario path */}
          <div className="card rise flex flex-col p-5" style={{ ["--i" as string]: 3 }}>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-ink">我知道要做什么项目</span>
              <span className="chip" data-tone="orange">
                <Zap size={11} /> 快速通道
              </span>
            </div>
            <p className="mt-1 text-sm text-ink-3">
              不想一个个挑？点选项目类型，直接给你该装的仓库 + 预填好的实战三连话术。
            </p>
            <div className="mt-4 grid flex-1 grid-cols-1 content-start gap-1.5">
              {c.scenarios.slice(0, 7).map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    useStore.getState().setScenario(s.id);
                    go("scenarios");
                  }}
                  className="group flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left transition-colors hover:bg-surface-2"
                >
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-surface-3 text-ink-3 group-hover:text-pri-ink">
                    <NamedIcon name={s.icon} size={13} />
                  </span>
                  <span className="truncate text-base font-medium text-ink-2 group-hover:text-ink">{s.title}</span>
                  {s.subtitle ? <span className="truncate text-xs text-ink-4">{s.subtitle}</span> : null}
                  <ArrowRight size={14} className="ml-auto shrink-0 text-ink-4 opacity-0 transition-opacity group-hover:opacity-100" />
                </button>
              ))}
            </div>
            <button className="btn btn-secondary mt-4 self-start" onClick={() => go("scenarios")}>
              打开场景速配器 <ArrowRight size={15} />
            </button>
          </div>
        </div>

        {/* principles */}
        <div className="mt-5 grid grid-cols-3 gap-5">
          {PRINCIPLES.map((x, i) => (
            <div key={x.title} className="rise flex gap-3.5 rounded-xl border border-line bg-surface-2 p-4" style={{ ["--i" as string]: 4 + i }}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-surface text-pri-ink">
                <x.icon size={17} />
              </span>
              <div>
                <div className="text-base font-bold text-ink">{x.title}</div>
                <p className="mt-1 text-sm leading-relaxed text-ink-3">{x.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
