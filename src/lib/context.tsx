import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { BUILTIN, composeCatalog, finalizeCatalog } from "./catalog";
import { loadExternalSources } from "./platform";
import { toast, useStore } from "./store";
import type { Catalog, CatalogState, Resource } from "./types";

interface Ctx {
  state: CatalogState;
  loading: boolean;
  reload: (opts?: { announce?: boolean }) => Promise<CatalogState>;
}

const CatalogContext = createContext<Ctx | null>(null);

export function CatalogProvider({ children, onFirstLoad }: { children: ReactNode; onFirstLoad?: () => void }) {
  const [state, setState] = useState<CatalogState>(() => ({
    catalog: finalizeCatalog(BUILTIN),
    builtinVersion: BUILTIN.version,
    reports: [],
    loadedAt: Date.now(),
  }));
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async (opts?: { announce?: boolean }) => {
    setLoading(true);
    const sources = await loadExternalSources();
    const { catalog, reports } = composeCatalog(sources);
    const next: CatalogState = { catalog, builtinVersion: BUILTIN.version, reports, loadedAt: Date.now() };
    setState(next);
    setLoading(false);
    const errors = reports.filter((r) => r.status === "error");
    const merged = reports.filter((r) => r.status === "merged");
    if (errors.length) {
      toast({
        kind: "error",
        title: "外置 catalog.json 未生效",
        detail: `${errors[0].message ?? "格式有误"}（可在「配置与数据」中查看详情）`,
      });
    } else if (opts?.announce) {
      toast({
        kind: "success",
        title: "配置已重新加载",
        detail: merged.length
          ? merged.map((r) => `${r.label}：新增 ${r.added} · 覆盖 ${r.updated}${r.hidden ? ` · 隐藏 ${r.hidden}` : ""}`).join("；")
          : "未发现外置 catalog.json，正在使用内置清单",
      });
    }
    return next;
  }, []);

  useEffect(() => {
    void reload().finally(() => onFirstLoad?.());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo(() => ({ state, loading, reload }), [state, loading, reload]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalogCtx(): Ctx {
  const c = useContext(CatalogContext);
  if (!c) throw new Error("CatalogProvider missing");
  return c;
}

export const useCatalog = (): Catalog => useCatalogCtx().state.catalog;

/* ------------------------------------------------------------------ */
/* Derived progress                                                     */
/* ------------------------------------------------------------------ */

export interface Milestone {
  id: string;
  label: string;
  short: string;
  done: boolean;
}

export function useProgress() {
  const c = useCatalog();
  const installedIds = useStore((s) => s.installedAgents);
  const deployedIds = useStore((s) => s.deployed);
  const sopDone = useStore((s) => s.sopDone);

  return useMemo(() => {
    const installed = c.agents.filter((a) => installedIds.includes(a.id));
    const deployed = c.resources.filter((r) => deployedIds.includes(r.id));
    const essentials = c.resources.filter((r) => r.essential);
    const essentialsDone = essentials.length > 0 && essentials.every((e) => deployedIds.includes(e.id));
    const toolsDone = deployed.some((r) => !r.categories.includes("general"));
    const stagesDone = c.sop.stages.filter((s) => sopDone.includes(s.id));
    const shortFor: Record<string, string> = { align: "对齐", execute: "执行", verify: "验收" };
    const milestones: Milestone[] = [
      { id: "agent", label: "装好至少 1 款 Agent", short: "选装", done: installed.length > 0 },
      { id: "essentials", label: "部署通用必装两件套", short: "必装", done: essentialsDone },
      { id: "tools", label: "部署至少 1 个工控工具", short: "工具", done: toolsDone },
      ...c.sop.stages.map((s) => ({
        id: `sop-${s.id}`,
        label: `SOP · ${s.phase}${s.title}`,
        short: shortFor[s.id] ?? s.title.slice(0, 2),
        done: sopDone.includes(s.id),
      })),
    ];
    const doneCount = milestones.filter((m) => m.done).length;
    return {
      installed,
      deployed,
      essentials,
      essentialsDone,
      toolsDone,
      stagesDone,
      milestones,
      doneCount,
      percent: milestones.length ? Math.round((doneCount / milestones.length) * 100) : 0,
      steps: {
        agents: { done: installed.length > 0, value: installed.length, total: c.agents.length },
        arsenal: { done: essentialsDone && toolsDone, value: deployed.length, total: c.resources.length },
        sop: {
          done: c.sop.stages.length > 0 && stagesDone.length === c.sop.stages.length,
          value: stagesDone.length,
          total: c.sop.stages.length,
        },
      },
    };
  }, [c, installedIds, deployedIds, sopDone]);
}

/** "Codex / WorkBuddy" – the agents the user marked as installed, for friendly hints. */
export function useAgentHint(): string {
  const c = useCatalog();
  const ids = useStore((s) => s.installedAgents);
  return useMemo(() => {
    const names = c.agents.filter((a) => ids.includes(a.id)).map((a) => a.shortName ?? a.name);
    if (!names.length) return "复制后粘贴到你常用的 Agent 对话框，回车即可";
    const shown = names.slice(0, 3).join(" / ");
    return `复制后直接粘贴到你的 ${shown} 对话框，回车即可`;
  }, [c, ids]);
}

export function useResourceMap(): Map<string, Resource> {
  const c = useCatalog();
  return useMemo(() => new Map(c.resources.map((r) => [r.id, r])), [c]);
}

export function toneOf(c: Catalog, r: Resource) {
  const cat = c.categories.find((x) => x.id === r.categories[0]);
  return cat?.tone ?? "slate";
}
