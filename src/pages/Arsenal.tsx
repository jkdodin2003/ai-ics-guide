import {
  CheckCheck,
  CircleCheckBig,
  Factory,
  Info,
  PackagePlus,
  PenTool,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { NextStep } from "../components/NextStep";
import { PromptBox } from "../components/PromptBox";
import { Checkbox, Chip, ExternalButton, NamedIcon, PageHeader, Stat, cx, highlight } from "../components/ui";
import { toneOf, useAgentHint, useCatalog, useProgress } from "../lib/context";
import { buildDeployPrompt, orderResources } from "../lib/prompts";
import { toast, useStore } from "../lib/store";
import type { Catalog, Resource } from "../lib/types";

const norm = (s: string) => s.toLowerCase().replace(/[\s\-_/·.（）()]/g, "");

function matches(c: Catalog, r: Resource, q: string): boolean {
  const query = norm(q);
  if (!query) return true;
  const cats = r.categories.map((id) => c.categories.find((x) => x.id === id)?.label ?? id);
  const hay = [r.name, r.shortName, r.code, r.brand, r.kind, r.summary, r.description, r.originalSoftwareName, ...(r.tags ?? []), ...(r.compat ?? []), ...cats, r.githubUrl]
    .filter(Boolean)
    .map((x) => norm(String(x)))
    .join("|");
  return hay.includes(query);
}

export function ArsenalPage() {
  const c = useCatalog();
  const p = useProgress();
  const cart = useStore((s) => s.cart);
  const category = useStore((s) => s.arsenalCategory);
  const setCategory = useStore((s) => s.setArsenalCategory);
  const source = useStore((s) => s.arsenalSource);
  const setSource = useStore((s) => s.setArsenalSource);
  const [q, setQ] = useState("");

  const cartIds = useMemo(() => orderResources(c, cart).map((r) => r.id), [c, cart]);

  const filtered = useMemo(
    () =>
      c.resources.filter(
        (r) =>
          (category === "all" || r.categories.includes(category)) &&
          (source === "all" || r.sourceType === source) &&
          matches(c, r, q),
      ),
    [c, category, source, q],
  );

  const countFor = (cat: string) =>
    c.resources.filter((r) => (cat === "all" || r.categories.includes(cat)) && (source === "all" || r.sourceType === source)).length;

  return (
    <div className="page-enter flex h-full flex-col">
      <PageHeader
        eyebrow="Step 02 · 工控开源弹药库"
        title="勾选要装的 MCP / Skill，一键生成部署提示词"
        desc="按领域或品牌筛选，勾选「加入待部署清单」，右侧实时拼装大白话保姆级部署提示词；复制给 Agent 回车，坐等它克隆、配环境、注册并自检。"
        right={
          <>
            <Stat label="待部署清单" value={cartIds.length} />
            <Stat label="已部署" value={p.steps.arsenal.value} total={p.steps.arsenal.total} ok={p.steps.arsenal.done} />
          </>
        }
      />

      <div className="mx-auto flex min-h-0 w-full max-w-[1320px] flex-1 gap-6 px-8">
        {/* left: library */}
        <div className="@container min-w-0 flex-1 overflow-y-auto pt-5 pb-10 pr-1">
          <div
            className="mb-4 flex items-start gap-2.5 rounded-[10px] border px-3.5 py-2.5 text-sm leading-relaxed text-ink-3"
            style={{ background: "var(--surface-2)", borderColor: "var(--line)" }}
          >
            <Info size={15} className="mt-0.5 shrink-0 text-pri-ink" />
            <span>
              说明：工控类 MCP / Skill 普遍采用 <b className="text-ink-2">BYOI 模式</b>（需本机先装好对应的原厂工控软件，如博途、GX
              Works、AutoShop、EasyBuilder Pro、EPLAN 等），AI 通过合规接口协同操作。
            </span>
          </div>

          {/* filters */}
          <div className="flex flex-wrap items-center gap-2">
            <button className="pill" data-active={category === "all"} onClick={() => setCategory("all")}>
              全部 <span className="count">{countFor("all")}</span>
            </button>
            {c.categories.map((cat) => (
              <button
                key={cat.id}
                className="pill"
                data-active={category === cat.id}
                onClick={() => setCategory(cat.id)}
                title={cat.hint ? `${cat.label}（${cat.hint}）` : cat.label}
              >
                <span data-tone={cat.tone} className="tone-dot" />
                {cat.label}
                {cat.hint ? <span className="text-2xs font-medium opacity-70">（{cat.hint}）</span> : null}
                <span className="count">{countFor(cat.id)}</span>
              </button>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <div className="relative w-[300px] max-w-full">
              <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-4" />
              <input
                className="field !pl-9 !pr-8"
                placeholder="搜索品牌、型号或软件…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                aria-label="搜索仓库"
              />
              {q ? (
                <button className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-ink-4 hover:text-ink" onClick={() => setQ("")} aria-label="清除搜索">
                  <X size={14} />
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {c.searchHints.map((h) => (
                <button
                  key={h}
                  className={cx(
                    "rounded-md border px-2 py-0.5 text-xs font-medium transition-colors",
                    q === h ? "border-pri-line bg-pri-soft text-pri-ink" : "border-line text-ink-3 hover:border-line-strong hover:text-ink",
                  )}
                  onClick={() => setQ(q === h ? "" : h)}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 mb-3 flex items-center justify-between">
            <div className="text-sm text-ink-3">
              找到 <b className="tnum font-mono text-ink">{filtered.length}</b> 个
              {q ? (
                <>
                  {" "}
                  · 关键词「<span className="text-ink-2">{q}</span>」
                </>
              ) : null}
            </div>
            <div className="seg-ctl" role="radiogroup" aria-label="来源">
              {(
                [
                  ["all", "全部来源"],
                  ["author", "作者本人开源"],
                  ["community", "开源社区精选"],
                ] as const
              ).map(([k, label]) => (
                <button key={k} data-active={source === k} onClick={() => setSource(k)} role="radio" aria-checked={source === k}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filtered.length ? (
            <div className="grid grid-cols-1 gap-3 @min-[760px]:grid-cols-2">
              {filtered.map((r, i) => (
                <ResourceCard key={r.id} r={r} q={q} index={i} />
              ))}
            </div>
          ) : (
            <div className="card grid place-items-center px-6 py-14 text-center">
              <Search size={26} className="text-ink-4" />
              <div className="mt-3 text-md font-semibold text-ink-2">没有找到匹配「{q}」的仓库</div>
              <p className="mt-1 text-sm text-ink-3">试试品牌名（如 西门子、三菱）或软件名（如 博途、EasyBuilder）</p>
              <button
                className="btn btn-secondary btn-sm mt-4"
                onClick={() => {
                  setQ("");
                  setCategory("all");
                  setSource("all");
                }}
              >
                清除全部筛选
              </button>
            </div>
          )}

          <NextStep show={p.steps.arsenal.done} action="进入第三步" onClick={() => useStore.getState().go("sop")}>
            工具已就位，按三段式 SOP 开干
          </NextStep>
        </div>

        {/* right: composer */}
        <Composer cartIds={cartIds} />
      </div>
    </div>
  );
}

function ResourceCard({ r, q, index }: { r: Resource; q: string; index: number }) {
  const c = useCatalog();
  const selected = useStore((s) => s.cart.includes(r.id));
  const deployed = useStore((s) => s.deployed.includes(r.id));
  const toggleCart = useStore((s) => s.toggleCart);
  const toggleDeployed = useStore((s) => s.toggleDeployed);
  const cats = r.categories.map((id) => c.categories.find((x) => x.id === id)).filter(Boolean);
  const slug = r.githubUrl.replace(/\/+$/, "").split("/").pop();

  return (
    <article
      role="checkbox"
      aria-checked={selected}
      tabIndex={0}
      onClick={() => toggleCart(r.id)}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          toggleCart(r.id);
        }
      }}
      className="card rise group relative flex cursor-pointer flex-col p-4 transition-[border-color,box-shadow,background-color] duration-150 hover:border-line-strong"
      style={{
        ["--i" as string]: Math.min(index, 10),
        borderColor: selected ? "var(--pri)" : undefined,
        boxShadow: selected ? "0 0 0 1px var(--pri), var(--shadow-md)" : undefined,
      }}
    >
      <div className="flex items-center gap-1.5">
        {cats.map((cat) => (
          <Chip key={cat!.id} tone={cat!.tone}>
            <NamedIcon name={cat!.icon} size={11} />
            {cat!.short ?? cat!.label}
          </Chip>
        ))}
        {r.brand ? <span className="truncate text-xs font-medium text-ink-3">{highlight(r.brand, q)}</span> : null}
        <span className="flex-1" />
        {r.sourceType === "author" ? (
          <span
            className="chip shrink-0"
            style={{ background: "var(--pri)", borderColor: "var(--pri)", color: "#fff" }}
            title="本软件作者本人开源的项目"
          >
            <PenTool size={11} /> 作者本人开源
          </span>
        ) : (
          <span className="chip chip-plain shrink-0" title="开源社区精选项目">
            <Users size={11} /> 开源社区精选
          </span>
        )}
      </div>

      <h3 className="mt-2.5 text-md leading-snug font-bold text-ink">{highlight(r.name, q)}</h3>
      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 font-mono text-2xs text-ink-4">
        <span>{r.kind}</span>
        <span>·</span>
        <span className="truncate">{slug}</span>
      </div>

      {r.essential && r.stageTag ? (
        <div className="mt-2 flex gap-1.5">
          <Chip tone="violet">必装</Chip>
          <Chip tone="violet">{r.stageTag}</Chip>
        </div>
      ) : null}

      <p className="mt-2 text-sm leading-relaxed text-ink-3">{highlight(r.description ?? r.summary, q)}</p>

      {r.compat?.length ? (
        <div className="mt-2.5 flex flex-wrap gap-1">
          {r.compat.map((x) => (
            <span key={x} className="chip chip-plain chip-mono !h-5 !px-1.5">
              {highlight(x, q)}
            </span>
          ))}
        </div>
      ) : null}

      {r.requiresOriginalSoftware && r.originalSoftwareName ? (
        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-ink-3">
          <Factory size={12} className="shrink-0" style={{ color: "var(--warn)" }} />
          <span>
            需本机已装：<span className="font-semibold text-ink-2">{r.originalSoftwareName}</span>
            <span className="text-ink-4">（BYOI）</span>
          </span>
        </div>
      ) : null}

      <div className="flex-1" />
      <div className="mt-3.5 flex items-center gap-2 border-t border-line pt-3">
        <span className={cx("flex items-center gap-2 text-sm font-semibold", selected ? "text-pri-ink" : "text-ink-3")}>
          <Checkbox checked={selected} />
          {selected ? "已加入清单" : "加入待部署清单"}
        </span>
        <span className="flex-1" />
        <ExternalButton url={r.githubUrl} variant="ghost">
          GitHub
        </ExternalButton>
        {r.links?.map((l) => (
          <ExternalButton key={l.url} url={l.url} variant="ghost" icon="external">
            {l.label}
          </ExternalButton>
        ))}
        <button
          className="btn btn-sm"
          style={
            deployed
              ? { background: "var(--ok-soft)", borderColor: "var(--ok-line)", color: "var(--ok-ink)" }
              : { background: "transparent", borderColor: "var(--line-2)", color: "var(--ink-3)" }
          }
          onClick={(e) => {
            e.stopPropagation();
            toggleDeployed(r.id);
          }}
          title={deployed ? "点击取消「已部署」打卡" : "Agent 部署并自检通过后，点这里打卡"}
          aria-pressed={deployed}
        >
          {deployed ? <CircleCheckBig size={13} /> : <span className="h-3 w-3 rounded-full border-[1.5px] border-current opacity-70" />}
          {deployed ? "已部署" : "标记已部署"}
        </button>
      </div>
    </article>
  );
}

function Composer({ cartIds }: { cartIds: string[] }) {
  const c = useCatalog();
  const hint = useAgentHint();
  const addToCart = useStore((s) => s.addToCart);
  const removeFromCart = useStore((s) => s.removeFromCart);
  const clearCart = useStore((s) => s.clearCart);
  const markDeployed = useStore((s) => s.markDeployed);
  const deployedIds = useStore((s) => s.deployed);
  const [copied, setCopied] = useState(false);

  const items = useMemo(() => orderResources(c, cartIds), [c, cartIds]);
  const segs = useMemo(() => (items.length ? buildDeployPrompt(c, cartIds) : []), [c, cartIds, items.length]);
  const essentials = c.resources.filter((r) => r.essential);
  const hasAllEssentials = essentials.every((e) => cartIds.includes(e.id));
  const allDeployed = items.length > 0 && items.every((r) => deployedIds.includes(r.id));

  const addEssentials = () => {
    addToCart(essentials.map((e) => e.id));
    toast({ kind: "success", title: "已加选通用必装两件套", detail: "需求复述对齐 Skill + 实证验收 Skill" });
  };

  return (
    <aside className="flex w-[410px] shrink-0 flex-col gap-3 pt-5 pb-5 max-[1100px]:w-[360px]">
      <div className="card flex flex-col p-3.5">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-pri-soft text-pri-ink">
            <PackagePlus size={15} />
          </span>
          <div className="flex-1">
            <div className="text-base font-bold text-ink">一键部署提示词拼装器</div>
          </div>
          <span className="tnum font-mono text-sm font-semibold text-ink-2">已选 {items.length} 项</span>
        </div>

        {items.length ? (
          <ul className="composer-list mt-3 flex max-h-[148px] flex-col gap-1 overflow-y-auto pr-1">
            {items.map((r) => (
              <li key={r.id} className="group flex items-center gap-2 rounded-md px-2 py-1 hover:bg-surface-2">
                <span data-tone={toneOf(c, r)} className="tone-dot" />
                <span className="min-w-0 flex-1 truncate text-sm text-ink-2">{r.shortName ?? r.name}</span>
                {deployedIds.includes(r.id) ? (
                  <span className="text-2xs font-semibold text-ok-ink">已部署</span>
                ) : null}
                <button
                  className="rounded p-0.5 text-ink-4 opacity-0 transition-opacity group-hover:opacity-100 hover:text-err"
                  onClick={() => removeFromCart(r.id)}
                  aria-label={`移除 ${r.name}`}
                  title="移出清单"
                >
                  <X size={13} />
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-3 flex gap-2">
          <button className="btn btn-soft btn-sm flex-1" onClick={addEssentials} disabled={hasAllEssentials}>
            {hasAllEssentials ? <CheckCheck size={13} /> : <Plus size={13} />}
            {hasAllEssentials ? "通用两件套已在清单" : "加选通用必装两件套"}
          </button>
          <button className="btn btn-ghost btn-sm" onClick={clearCart} disabled={!items.length} title="清空待部署清单">
            <Trash2 size={13} /> 清空
          </button>
        </div>
      </div>

      <PromptBox
        className="min-h-0 flex-1"
        segs={segs}
        title="部署提示词"
        copyLabel="一键复制部署提示词"
        toastTitle="部署提示词已复制"
        hint={hint}
        onCopied={() => setCopied(true)}
        empty={
          <div className="flex h-full min-h-[240px] flex-col items-center justify-center px-8 text-center">
            <div className="grid-paper grid h-16 w-16 place-items-center rounded-2xl border border-line bg-surface-2 text-pri-ink">
              <PackagePlus size={26} strokeWidth={1.7} />
            </div>
            <div className="mt-4 text-md font-semibold text-ink-2">勾选左侧仓库，部署提示词会在这里实时生成</div>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-3">
              建议先加选「通用必装两件套」：开工前对齐需求 + 完工后实证验收，贯穿每一个项目。
            </p>
            <button className="btn btn-primary btn-sm mt-4" onClick={addEssentials}>
              <Plus size={13} /> 加选通用必装两件套
            </button>
          </div>
        }
      />

      {items.length ? (
        <button
          className={cx("btn w-full", copied && !allDeployed ? "btn-soft" : "btn-secondary")}
          onClick={() => {
            markDeployed(cartIds);
            toast({ kind: "success", title: `已打卡：${items.length} 项标记为已部署`, detail: "下一步：按三段式 SOP 开干" });
          }}
          disabled={allDeployed}
        >
          <CircleCheckBig size={14} />
          {allDeployed ? "清单内全部已部署" : "Agent 部署自检通过？清单全部标记为已部署"}
        </button>
      ) : null}
    </aside>
  );
}
