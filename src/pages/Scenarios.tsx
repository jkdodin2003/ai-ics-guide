import { ArrowRight, CircleCheckBig, ClipboardCheck, Eye, EyeOff, PackageCheck, PenTool, Swords, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { PromptBox, PromptLines } from "../components/PromptBox";
import { Checkbox, Chip, CopyButton, ExternalButton, NamedIcon, PageHeader, cx } from "../components/ui";
import { toneOf, useAgentHint, useCatalog } from "../lib/context";
import { buildDeployPrompt, buildSopPrompt, scenarioPlatform, scenarioResourceIds, segText, toolsText } from "../lib/prompts";
import { toast, useStore } from "../lib/store";
import type { Scenario } from "../lib/types";

export function ScenariosPage() {
  const c = useCatalog();
  const scenarioId = useStore((s) => s.scenarioId);
  const setScenario = useStore((s) => s.setScenario);
  const variants = useStore((s) => s.variants);
  const scenario = c.scenarios.find((s) => s.id === scenarioId) ?? c.scenarios[0];

  if (!scenario) {
    return (
      <div className="grid h-full place-items-center text-ink-3">当前清单里没有场景配置</div>
    );
  }
  const variantId = variants[scenario.id] ?? scenario.variants?.[0]?.id;

  return (
    <div className="page-enter flex h-full flex-col">
      <PageHeader
        eyebrow="快速通道 · 场景速配器"
        title="我要做什么项目？直接给我作战包"
        desc="点选项目类型，自动配好该装的仓库（默认附带通用两件套）和预填好平台与重点核对项的实战三连话术，微调工艺描述就能复制开干。"
      />
      <div className="mx-auto flex min-h-0 w-full max-w-[1320px] flex-1 gap-6 px-8">
        <nav className="w-[288px] shrink-0 overflow-y-auto pt-5 pb-6 max-[1180px]:w-[248px]" aria-label="场景列表">
          <div className="mb-2 px-1 font-mono text-2xs font-semibold tracking-[0.1em] text-ink-4">
            {c.scenarios.length} 大高频工控场景
          </div>
          <div className="flex flex-col gap-1.5">
            {c.scenarios.map((s, i) => {
              const active = s.id === scenario.id;
              const n = scenarioResourceIds(c, s, variants[s.id]).length;
              return (
                <button
                  key={s.id}
                  onClick={() => setScenario(s.id)}
                  className={cx(
                    "rise group relative flex items-center gap-3 rounded-[11px] border px-3 py-2.5 text-left transition-[border-color,background-color,box-shadow]",
                    active ? "border-pri bg-surface shadow-[0_0_0_1px_var(--pri),var(--shadow-md)]" : "border-transparent hover:border-line hover:bg-surface",
                  )}
                  style={{ ["--i" as string]: i }}
                  aria-current={active ? "true" : undefined}
                >
                  <span
                    className={cx(
                      "grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border transition-colors",
                      active ? "border-pri bg-pri text-white" : "border-line bg-surface text-ink-3 group-hover:text-pri-ink",
                    )}
                  >
                    <NamedIcon name={s.icon} size={17} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cx("block text-base leading-snug font-semibold", active ? "text-ink" : "text-ink-2")}>
                      {s.title}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-ink-4">
                      {s.subtitle ? `${s.subtitle} · ` : ""}
                      {n} 个仓库
                    </span>
                  </span>
                  <span className="font-mono text-2xs text-ink-4">0{i + 1}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="min-w-0 flex-1 overflow-y-auto pt-5 pb-10">
          <Pack key={`${scenario.id}:${variantId ?? ""}`} scenario={scenario} variantId={variantId} />
        </div>
      </div>
    </div>
  );
}

function Pack({ scenario: s, variantId }: { scenario: Scenario; variantId?: string }) {
  const c = useCatalog();
  const hint = useAgentHint();
  const setVariant = useStore((st) => st.setVariant);
  const deployed = useStore((st) => st.deployed);
  const addToCart = useStore((st) => st.addToCart);
  const patchSopForm = useStore((st) => st.patchSopForm);
  const setSopStage = useStore((st) => st.setSopStage);
  const go = useStore((st) => st.go);
  const form = useStore((st) => st.scenarioForms[s.id]);
  const patchForm = useStore((st) => st.patchScenarioForm);

  const packIds = useMemo(() => scenarioResourceIds(c, s, variantId), [c, s, variantId]);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [showDeploy, setShowDeploy] = useState(false);
  const [tab, setTab] = useState(c.sop.stages[0]?.id ?? "align");

  const selectedIds = packIds.filter((id) => !excluded.includes(id));
  const allSelected = selectedIds.length === packIds.length;
  const deploySegs = useMemo(() => (selectedIds.length ? buildDeployPrompt(c, selectedIds) : []), [c, selectedIds]);
  const variant = s.variants?.find((v) => v.id === variantId);
  const defaultPlatform = scenarioPlatform(s, variantId);
  const platform = form?.platform ?? defaultPlatform;
  const toolIds = selectedIds.filter((id) => !c.resources.find((r) => r.id === id)?.categories.includes("general"));
  const stage = c.sop.stages.find((x) => x.id === tab) ?? c.sop.stages[0];

  const sopSegs = useMemo(
    () =>
      stage
        ? buildSopPrompt(c, stage, {
            projectName: form?.projectName,
            platform,
            requirements: form?.requirements,
            tools: toolsText(c, toolIds),
            focus: s.focusChecklist,
          })
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [c, stage, form?.projectName, form?.requirements, platform, toolIds.join(","), s.focusChecklist],
  );

  const sendToSop = () => {
    patchSopForm({
      scenarioKey: variant ? `${s.id}:${variant.id}` : s.id,
      projectName: form?.projectName ?? "",
      platform,
      requirements: form?.requirements ?? "",
      toolIds,
      focus: s.focusChecklist,
    });
    setSopStage(c.sop.stages[0]?.id ?? "align");
    go("sop");
    toast({ kind: "success", title: "已带入第三步", detail: "按「对齐 → 执行 → 验收」逐段复制并打卡" });
  };

  let sec = 0;
  const secNo = () => `0${++sec}`;

  return (
    <div className="@container flex flex-col gap-4">
      {/* header */}
      <div className="card rise relative overflow-hidden p-5" style={{ ["--i" as string]: 0 }}>
        <div className="grid-paper pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-80" style={{ maskImage: "linear-gradient(90deg, transparent, #000)" }} />
        <div className="relative flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-pri text-white shadow-[0_6px_16px_-6px_var(--pri)]">
            <NamedIcon name={s.icon} size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="eyebrow">专属作战包</span>
              {s.category ? <Chip plain className="!h-5">{s.category}</Chip> : null}
            </div>
            <h2 className="mt-1 text-xl leading-snug font-bold text-ink">{s.title}</h2>
            <div className="mt-1 text-sm text-ink-3">
              目标平台：<span className="font-medium text-ink-2">{defaultPlatform}</span>
            </div>
          </div>
        </div>
        {s.variants?.length ? (
          <div className="relative mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-3.5">
            <span className="text-sm font-semibold text-ink-2">切换触摸屏品牌</span>
            <div className="seg-ctl">
              {s.variants.map((v) => (
                <button key={v.id} data-active={v.id === variantId} onClick={() => setVariant(s.id, v.id)}>
                  {v.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-ink-4">推荐仓库与目标平台会随品牌自动切换</span>
          </div>
        ) : null}
      </div>

      {/* 01 recommended deployment */}
      <section className="card rise p-5" style={{ ["--i" as string]: 1 }}>
        <div className="mb-3 flex items-center gap-2.5">
          <span className="font-mono text-xs font-semibold text-ink-4">{secNo()}</span>
          <PackageCheck size={16} className="text-pri-ink" />
          <h3 className="text-md font-bold text-ink">推荐部署</h3>
          <span className="text-sm text-ink-3">已默认附带通用两件套</span>
          <span className="flex-1" />
          <button
            className="text-link text-sm"
            onClick={() => setExcluded(allSelected ? packIds : [])}
          >
            {allSelected ? "全不选" : "全选"}
          </button>
        </div>
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-[10px] border border-line">
          {packIds.map((id, i) => {
            const r = c.resources.find((x) => x.id === id)!;
            const on = !excluded.includes(id);
            const isDeployed = deployed.includes(id);
            return (
              <li
                key={id}
                className={cx("rise flex cursor-pointer items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-surface-2", !on && "opacity-60")}
                style={{ ["--i" as string]: i + 2 }}
                onClick={() => setExcluded(on ? [...excluded, id] : excluded.filter((x) => x !== id))}
                role="checkbox"
                aria-checked={on}
              >
                <Checkbox checked={on} />
                <span data-tone={toneOf(c, r)} className="tone-dot" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-semibold text-ink-2">{r.name}</span>
                  <span className="block truncate text-xs text-ink-4">{r.summary}</span>
                </span>
                {r.essential ? <Chip tone="violet" className="!h-5">必装</Chip> : null}
                {r.sourceType === "author" ? (
                  <span className="chip !h-5 shrink-0 @max-[620px]:hidden" style={{ background: "var(--pri)", borderColor: "var(--pri)", color: "#fff" }}>
                    <PenTool size={10} /> 作者开源
                  </span>
                ) : (
                  <span className="chip chip-plain !h-5 shrink-0 @max-[620px]:hidden">
                    <Users size={10} /> 社区精选
                  </span>
                )}
                {isDeployed ? (
                  <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-ok-ink">
                    <CircleCheckBig size={12} /> 已部署
                  </span>
                ) : null}
                <ExternalButton url={r.githubUrl} variant="ghost">
                  GitHub
                </ExternalButton>
              </li>
            );
          })}
        </ul>

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <CopyButton
            size="lg"
            disabled={!selectedIds.length}
            label={allSelected ? "一键全选并复制部署提示词" : `复制所选 ${selectedIds.length} 项的部署提示词`}
            getText={() => segText(deploySegs)}
            toastTitle="部署提示词已复制"
            toastDetail={() => `已同步加入第二步待部署清单 · ${hint}`}
            onCopied={() => addToCart(selectedIds)}
          />
          <button
            className="btn btn-secondary btn-lg"
            disabled={!selectedIds.length}
            onClick={() => {
              addToCart(selectedIds);
              toast({ kind: "success", title: `已加入第二步清单（${selectedIds.length} 项）`, detail: "可在弹药库里继续增减后再复制" });
            }}
          >
            只加入第二步清单
          </button>
          <span className="flex-1" />
          <button className="btn btn-ghost" onClick={() => setShowDeploy((v) => !v)} disabled={!selectedIds.length}>
            {showDeploy ? <EyeOff size={14} /> : <Eye size={14} />}
            {showDeploy ? "收起预览" : "预览部署提示词"}
          </button>
        </div>
        {showDeploy && selectedIds.length ? (
          <div className="mt-3 max-h-[340px] overflow-y-auto rounded-[10px] border border-line bg-surface-2 py-3 pr-4 pl-1 select-text" style={{ animation: "rise .2s ease both" }}>
            <PromptLines segs={deploySegs} />
          </div>
        ) : null}
      </section>

      {/* 02 focus checklist */}
      {s.focusChecklist.length ? (
        <section className="card rise p-5" style={{ ["--i" as string]: 2 }}>
          <div className="mb-3 flex items-center gap-2.5">
            <span className="font-mono text-xs font-semibold text-ink-4">{secNo()}</span>
            <ClipboardCheck size={16} className="text-pri-ink" />
            <h3 className="text-md font-bold text-ink">重点核对</h3>
            <span className="text-sm text-ink-3">已自动写进下方三段话术</span>
          </div>
          <ul className="grid grid-cols-2 gap-2 max-[1240px]:grid-cols-1">
            {s.focusChecklist.map((f, i) => (
              <li key={f} className="rise flex items-start gap-2.5 rounded-lg border border-line bg-surface-2 px-3 py-2 text-sm text-ink-2" style={{ ["--i" as string]: i + 3 }}>
                <span className="mt-0.5 grid h-[18px] w-[26px] shrink-0 place-items-center rounded-[4px] border border-line-2 bg-surface font-mono text-2xs font-bold text-ink-3">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* 03 SOP trio */}
      <section className="card rise p-5" style={{ ["--i" as string]: 3 }}>
        <div className="mb-3 flex items-center gap-2.5">
          <span className="font-mono text-xs font-semibold text-ink-4">{secNo()}</span>
          <Swords size={16} className="text-pri-ink" />
          <h3 className="text-md font-bold text-ink">实战三连话术</h3>
          <span className="text-sm text-ink-3">平台、工具与核对项已预填，微调工艺描述即可</span>
        </div>

        <div className="grid grid-cols-2 gap-3 max-[1240px]:grid-cols-1">
          <div>
            <label className="label" htmlFor={`sc-name-${s.id}`}>
              项目名称
            </label>
            <input
              id={`sc-name-${s.id}`}
              className="field"
              placeholder={`例如：${s.exampleProject ?? "三工位搬运机械手控制系统"}`}
              value={form?.projectName ?? ""}
              onChange={(e) => patchForm(s.id, { projectName: e.target.value })}
            />
          </div>
          <div>
            <label className="label" htmlFor={`sc-platform-${s.id}`}>
              目标平台与软件
            </label>
            <input
              id={`sc-platform-${s.id}`}
              className="field"
              value={platform}
              onChange={(e) => patchForm(s.id, { platform: e.target.value })}
            />
          </div>
          <div className="col-span-2 max-[1240px]:col-span-1">
            <label className="label" htmlFor={`sc-req-${s.id}`}>
              工艺描述 <span className="font-normal text-ink-4">（可留空，复制后在 Agent 里拖入资料也行）</span>
            </label>
            <textarea
              id={`sc-req-${s.id}`}
              className="field"
              rows={3}
              placeholder="例如：上料 → 夹取 → 搬运 → 放料，三工位循环；急停后需手动复位；光电传感器均为 NPN 常开……"
              value={form?.requirements ?? ""}
              onChange={(e) => patchForm(s.id, { requirements: e.target.value })}
            />
          </div>
        </div>

        <div className="mt-4 mb-3 flex items-center gap-2">
          <div className="seg-ctl">
            {c.sop.stages.map((st) => (
              <button key={st.id} data-active={st.id === tab} onClick={() => setTab(st.id)}>
                <span className="font-mono text-2xs opacity-70">0{st.order}</span>
                {st.phase} · {st.title}
              </button>
            ))}
          </div>
        </div>

        {stage ? (
          <PromptBox
            segs={sopSegs}
            resetKey={`${s.id}:${variantId}:${stage.id}`}
            title={`${stage.phase} · ${stage.title}`}
            copyLabel={`一键复制「${stage.title}」话术`}
            toastTitle={`「${stage.title}」话术已复制`}
            hint={hint}
            bodyClassName="max-h-[420px]"
          />
        ) : null}

        <div className="mt-4 flex items-center justify-between gap-3 rounded-[10px] border border-dashed border-line-2 px-4 py-3">
          <div className="text-sm text-ink-3">想一段一段打卡推进？把这个场景带入第三步，进度会记进闭环。</div>
          <button className="btn btn-primary" onClick={sendToSop}>
            带入第三步 SOP <ArrowRight size={15} />
          </button>
        </div>
      </section>
    </div>
  );
}
