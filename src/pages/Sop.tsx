import { ArrowLeft, ArrowRight, ChevronDown, CircleCheckBig, Eraser, Lightbulb, ListChecks, Plus, Wrench, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { NextStep } from "../components/NextStep";
import { PromptBox } from "../components/PromptBox";
import { Checkbox, Chip, PageHeader, Stat, cx } from "../components/ui";
import { toneOf, useAgentHint, useCatalog, useProgress } from "../lib/context";
import { buildSopPrompt, scenarioPlatform, scenarioResourceIds, toolsText } from "../lib/prompts";
import { toast, useStore } from "../lib/store";
import type { Catalog, SopStage } from "../lib/types";

export function scenarioOptions(c: Catalog) {
  const out: { key: string; label: string }[] = [];
  for (const s of c.scenarios) {
    if (s.variants?.length) for (const v of s.variants) out.push({ key: `${s.id}:${v.id}`, label: `${s.title} · ${v.label}` });
    else out.push({ key: s.id, label: s.title });
  }
  return out;
}

export function applyScenarioToSop(c: Catalog, key: string) {
  const [sid, vid] = key.split(":");
  const s = c.scenarios.find((x) => x.id === sid);
  const patch = useStore.getState().patchSopForm;
  if (!s) {
    patch({ scenarioKey: "" });
    return;
  }
  const ids = scenarioResourceIds(c, s, vid).filter((id) => !c.resources.find((r) => r.id === id)?.categories.includes("general"));
  patch({ scenarioKey: key, platform: scenarioPlatform(s, vid), toolIds: ids, focus: s.focusChecklist });
}

export function SopPage() {
  const c = useCatalog();
  const p = useProgress();
  const go = useStore((s) => s.go);
  const stageId = useStore((s) => s.sopStage);
  const setStage = useStore((s) => s.setSopStage);
  const sopDone = useStore((s) => s.sopDone);
  const stages = c.sop.stages;
  const stage = stages.find((s) => s.id === stageId) ?? stages[0];

  if (!stage) return null;

  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="Step 03 · 项目实战 SOP"
        title="拿到项目后，分三轮跟 AI 对话最稳"
        desc="先对齐、再干活、后验收。项目信息在左侧填一次，三段提示词自动同步填好；逐段复制给 Agent，完成一段打一次卡。"
        right={<Stat label="SOP 打卡" value={p.steps.sop.value} total={p.steps.sop.total} ok={p.steps.sop.done} />}
      />

      <div className="mx-auto max-w-[1320px] px-8 pt-6 pb-8">
        {/* stage flow */}
        <ol className="grid gap-0" style={{ gridTemplateColumns: stages.map(() => "minmax(0,1fr)").join(" 40px ") }}>
          {stages.flatMap((s, i) => {
            const active = s.id === stage.id;
            const done = sopDone.includes(s.id);
            const skill = s.skillId ? c.resources.find((r) => r.id === s.skillId) : undefined;
            const node = (
              <li key={s.id}>
                <button
                  onClick={() => setStage(s.id)}
                  className="card rise relative flex h-full w-full items-start gap-3 p-3.5 text-left transition-[border-color,box-shadow,background-color] hover:border-line-strong"
                  style={{
                    ["--i" as string]: i,
                    borderColor: active ? "var(--pri)" : done ? "var(--ok-line)" : undefined,
                    boxShadow: active ? "0 0 0 1px var(--pri), var(--shadow-md)" : undefined,
                    background: active ? "linear-gradient(180deg, var(--pri-soft), var(--surface) 70%)" : undefined,
                  }}
                  aria-current={active ? "step" : undefined}
                >
                  <span
                    className={cx(
                      "grid h-9 w-9 shrink-0 place-items-center rounded-[10px] font-mono text-sm font-bold",
                      done ? "bg-ok-soft text-ok-ink" : active ? "bg-pri text-white" : "bg-surface-3 text-ink-3",
                    )}
                  >
                    {done ? <CircleCheckBig size={17} /> : `0${s.order}`}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-ink-4">{s.phase}</span>
                    <span className="block truncate text-md font-bold text-ink">{s.title}</span>
                    <span className="mt-1.5 flex min-w-0 items-center gap-1.5">
                      {skill ? (
                        <Chip tone="violet" mono className="!h-5 max-w-full !px-1.5">
                          <span className="truncate">{skill.code ?? skill.shortName}</span>
                        </Chip>
                      ) : (
                        <Chip tone="blue" className="!h-5 !px-1.5">
                          <Wrench size={10} /> 按项目选工具
                        </Chip>
                      )}
                    </span>
                  </span>
                  <span className="led mt-1" data-on={done} data-state={!done && active ? "active" : undefined} />
                </button>
              </li>
            );
            if (i === stages.length - 1) return [node];
            return [
              node,
              <li key={`${s.id}-arrow`} className="relative flex items-center justify-center" aria-hidden>
                <span
                  className="absolute inset-x-1 top-1/2 h-[2px] -translate-y-1/2"
                  style={
                    done
                      ? { background: "var(--ok-led)" }
                      : { backgroundImage: "linear-gradient(90deg, var(--line-strong) 55%, transparent 0)", backgroundSize: "6px 2px" }
                  }
                />
                <span
                  className="relative grid h-5 w-5 place-items-center rounded-full border bg-surface"
                  style={{ borderColor: done ? "var(--ok-line)" : "var(--line-2)", color: done ? "var(--ok-ink)" : "var(--ink-4)" }}
                >
                  <ArrowRight size={11} strokeWidth={2.6} />
                </span>
              </li>,
            ];
          })}
        </ol>

        <div className="mt-5 grid grid-cols-[360px_1fr] items-start gap-5 max-[1180px]:grid-cols-[320px_1fr]">
          <ProjectForm />
          <StageDetail stage={stage} stages={stages} />
        </div>

        <NextStep show={p.steps.sop.done} action="打开场景速配器" onClick={() => go("scenarios")}>
          三段式闭环已跑通！下个项目可以直接用「场景速配器」一键开局
        </NextStep>
      </div>
    </div>
  );
}

function ProjectForm() {
  const c = useCatalog();
  const form = useStore((s) => s.sopForm);
  const patch = useStore((s) => s.patchSopForm);
  const reset = useStore((s) => s.resetSopForm);
  const [focusDraft, setFocusDraft] = useState("");
  const options = useMemo(() => scenarioOptions(c), [c]);
  const scenario = c.scenarios.find((s) => s.id === form.scenarioKey.split(":")[0]);

  return (
    <div className="card sticky top-5 p-4">
      <div className="mb-3 flex items-center gap-2">
        <ListChecks size={16} className="text-pri-ink" />
        <span className="text-base font-bold text-ink">项目信息</span>
        <span className="text-xs text-ink-4">填一次，三段通用</span>
        <span className="flex-1" />
        <button className="btn btn-ghost btn-sm !px-2" onClick={reset} title="清空所有填写内容">
          <Eraser size={13} /> 清空
        </button>
      </div>

      <div className="flex flex-col gap-3.5">
        <div>
          <label className="label" htmlFor="sop-scene">
            套用场景 <span className="font-normal text-ink-4">（可选，自动带入平台、工具与重点核对项）</span>
          </label>
          <select
            id="sop-scene"
            className="field"
            value={form.scenarioKey}
            onChange={(e) => {
              applyScenarioToSop(c, e.target.value);
              if (e.target.value) toast({ kind: "info", title: "已带入场景配置", detail: "平台、工具与重点核对项已自动填好，可继续修改" });
            }}
          >
            <option value="">不套用，自己填写</option>
            {options.map((o) => (
              <option key={o.key} value={o.key}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="sop-name">
            项目名称
          </label>
          <input
            id="sop-name"
            className="field"
            placeholder={`例如：${scenario?.exampleProject ?? "三工位搬运机械手控制系统"}`}
            value={form.projectName}
            onChange={(e) => patch({ projectName: e.target.value })}
          />
        </div>

        <div>
          <label className="label" htmlFor="sop-platform">
            目标平台与软件
          </label>
          <input
            id="sop-platform"
            className="field"
            placeholder="例如：西门子 S7-1200（博途）+ 威纶通触摸屏"
            value={form.platform}
            onChange={(e) => patch({ platform: e.target.value })}
          />
        </div>

        <div>
          <span className="label">本次调用的工控工具</span>
          <ToolPicker value={form.toolIds} onChange={(toolIds) => patch({ toolIds })} />
        </div>

        <div>
          <span className="label">
            重点核对项 <span className="font-normal text-ink-4">（可选，会写进三段提示词）</span>
          </span>
          {form.focus.length ? (
            <ul className="mb-2 flex flex-col gap-1">
              {form.focus.map((f, i) => (
                <li key={f + i} className="group flex items-start gap-2 rounded-md bg-surface-2 px-2.5 py-1.5 text-sm text-ink-2">
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-[2px] bg-pri" />
                  <span className="flex-1">{f}</span>
                  <button
                    className="rounded p-0.5 text-ink-4 opacity-0 group-hover:opacity-100 hover:text-err"
                    onClick={() => patch({ focus: form.focus.filter((_, j) => j !== i) })}
                    aria-label="删除该核对项"
                  >
                    <X size={12} />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="flex gap-2">
            <input
              className="field !py-1.5 text-sm"
              placeholder="添加一条，例如：急停回路双通道"
              value={focusDraft}
              onChange={(e) => setFocusDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && focusDraft.trim()) {
                  patch({ focus: [...form.focus, focusDraft.trim()] });
                  setFocusDraft("");
                }
              }}
            />
            <button
              className="btn btn-secondary btn-sm !h-[34px]"
              disabled={!focusDraft.trim()}
              onClick={() => {
                patch({ focus: [...form.focus, focusDraft.trim()] });
                setFocusDraft("");
              }}
            >
              <Plus size={13} />
            </button>
          </div>
        </div>

        <div>
          <label className="label" htmlFor="sop-req">
            工艺要求 / IO 点表 / 参考资料
          </label>
          <textarea
            id="sop-req"
            className="field"
            rows={4}
            placeholder="可留空——复制后在 Agent 对话框里直接拖入技术协议、Word 文档或 Excel 点表也可以"
            value={form.requirements}
            onChange={(e) => patch({ requirements: e.target.value })}
          />
        </div>
      </div>
    </div>
  );
}

export function ToolPicker({ value, onChange }: { value: string[]; onChange: (ids: string[]) => void }) {
  const c = useCatalog();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const tools = c.resources.filter((r) => !r.categories.includes("general"));
  const selected = tools.filter((r) => value.includes(r.id));

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);

  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        className="field flex min-h-[36px] flex-wrap items-center gap-1.5 text-left"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        {selected.length ? (
          selected.map((r) => (
            <span key={r.id} data-tone={toneOf(c, r)} className="chip !h-6">
              {r.shortName ?? r.name}
              <span
                role="button"
                tabIndex={-1}
                className="-mr-1 rounded p-0.5 opacity-60 hover:opacity-100"
                onClick={(e) => {
                  e.stopPropagation();
                  toggle(r.id);
                }}
              >
                <X size={11} />
              </span>
            </span>
          ))
        ) : (
          <span className="text-ink-4">点击选择（可多选）</span>
        )}
        <ChevronDown size={15} className="ml-auto text-ink-4" />
      </button>
      {open ? (
        <div
          className="card absolute inset-x-0 top-full z-30 mt-1.5 max-h-[320px] overflow-y-auto p-1.5"
          style={{ boxShadow: "var(--shadow-lg)", animation: "rise .18s ease both" }}
        >
          {c.categories
            .filter((cat) => cat.id !== "general")
            .map((cat) => {
              const list = tools.filter((r) => r.categories[0] === cat.id);
              if (!list.length) return null;
              return (
                <div key={cat.id} className="mb-1">
                  <div className="flex items-center gap-1.5 px-2 pt-1.5 pb-1 text-2xs font-semibold text-ink-4">
                    <span data-tone={cat.tone} className="tone-dot" />
                    {cat.label}
                  </div>
                  {list.map((r) => (
                    <button
                      key={r.id}
                      className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm text-ink-2 hover:bg-surface-2"
                      onClick={() => toggle(r.id)}
                    >
                      <Checkbox checked={value.includes(r.id)} />
                      <span className="flex-1 truncate">{r.name}</span>
                      <span className="truncate text-2xs text-ink-4">{r.brand}</span>
                    </button>
                  ))}
                </div>
              );
            })}
        </div>
      ) : null}
    </div>
  );
}

function StageDetail({ stage, stages }: { stage: SopStage; stages: SopStage[] }) {
  const c = useCatalog();
  const hint = useAgentHint();
  const form = useStore((s) => s.sopForm);
  const done = useStore((s) => s.sopDone.includes(stage.id));
  const toggleDone = useStore((s) => s.toggleSopDone);
  const setStage = useStore((s) => s.setSopStage);
  const deployed = useStore((s) => s.deployed);
  const addToCart = useStore((s) => s.addToCart);
  const go = useStore((s) => s.go);

  const segs = useMemo(
    () =>
      buildSopPrompt(c, stage, {
        projectName: form.projectName,
        platform: form.platform,
        requirements: form.requirements,
        tools: toolsText(c, form.toolIds),
        focus: form.focus,
      }),
    [c, stage, form],
  );

  const idx = stages.findIndex((s) => s.id === stage.id);
  const prev = stages[idx - 1];
  const next = stages[idx + 1];
  const skill = stage.skillId ? c.resources.find((r) => r.id === stage.skillId) : undefined;
  const skillDeployed = skill ? deployed.includes(skill.id) : false;
  const tools = c.resources.filter((r) => form.toolIds.includes(r.id));

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="card p-5">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-pri-ink">阶段 0{stage.order}</span>
              <Chip plain>{stage.phase}</Chip>
            </div>
            <h2 className="mt-1 text-xl font-bold text-ink">
              {stage.phase} · {stage.title}
            </h2>
          </div>
          <button
            className={cx("btn", done ? "btn-ok" : "btn-secondary")}
            onClick={() => {
              toggleDone(stage.id);
              if (!done) toast({ kind: "success", title: `已打卡：${stage.phase} · ${stage.title}`, detail: next ? `下一阶段：${next.phase} · ${next.title}` : "三段式 SOP 全部完成" });
            }}
            aria-pressed={done}
          >
            <Checkbox checked={done} tone="ok" />
            {done ? "本阶段已完成" : "标记本阶段完成"}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 max-[1280px]:grid-cols-1">
          <div className="rounded-[10px] border p-3.5" style={{ background: "var(--warn-soft)", borderColor: "var(--warn-line)" }}>
            <div className="flex items-center gap-1.5 text-sm font-bold" style={{ color: "var(--warn)" }}>
              <Lightbulb size={14} /> 为什么要做这一步
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{stage.why}</p>
          </div>
          <div className="rounded-[10px] border border-line bg-surface-2 p-3.5">
            <div className="flex items-center gap-1.5 text-sm font-bold text-ink-2">
              <ListChecks size={14} className="text-pri-ink" /> 操作指引
            </div>
            <ol className="mt-1.5 flex flex-col gap-1">
              {stage.guide.map((g, i) => (
                <li key={i} className="flex gap-2 text-sm leading-relaxed text-ink-2">
                  <span className="mt-[3px] grid h-4 w-4 shrink-0 place-items-center rounded bg-surface-3 font-mono text-2xs font-bold text-ink-3">
                    {i + 1}
                  </span>
                  <span>{g}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-[10px] border border-line px-3.5 py-2.5 text-sm">
          <span className="font-semibold text-ink-2">本阶段调用：</span>
          {skill ? (
            <>
              <Chip tone="violet" mono>
                {skill.code}
              </Chip>
              <span className="text-ink-3">{skill.name}</span>
              <span className="flex-1" />
              {skillDeployed ? (
                <span className="flex items-center gap-1 text-xs font-semibold text-ok-ink">
                  <CircleCheckBig size={13} /> 已部署
                </span>
              ) : (
                <button
                  className="btn btn-soft btn-sm"
                  onClick={() => {
                    addToCart(c.resources.filter((r) => r.essential).map((r) => r.id));
                    go("arsenal");
                    toast({ kind: "info", title: "已把通用两件套加入待部署清单", detail: "复制部署提示词交给 Agent 即可" });
                  }}
                >
                  还没部署？去弹药库一键加选 <ArrowRight size={13} />
                </button>
              )}
            </>
          ) : tools.length ? (
            <>
              {tools.map((r) => (
                <Chip key={r.id} tone={toneOf(c, r)}>
                  {r.shortName ?? r.name}
                  {deployed.includes(r.id) ? <CircleCheckBig size={11} /> : null}
                </Chip>
              ))}
            </>
          ) : (
            <span className="text-ink-4">还没选工具——在左侧「本次调用的工控工具」里选择，或「套用场景」自动带入</span>
          )}
        </div>
      </div>

      <PromptBox
        segs={segs}
        resetKey={stage.id}
        title={`阶段 0${stage.order} 提示词`}
        copyLabel={`一键复制「${stage.title}」提示词`}
        toastTitle={`「${stage.title}」提示词已复制`}
        hint={hint}
        bodyClassName="max-h-[460px]"
      />

      <div className="flex items-center justify-between">
        {prev ? (
          <button className="btn btn-ghost" onClick={() => setStage(prev.id)}>
            <ArrowLeft size={15} /> 上一阶段：{prev.title}
          </button>
        ) : (
          <span />
        )}
        {next ? (
          <button className={cx("btn", done ? "btn-primary" : "btn-secondary")} onClick={() => setStage(next.id)}>
            下一阶段：{next.title} <ArrowRight size={15} />
          </button>
        ) : null}
      </div>
    </div>
  );
}
