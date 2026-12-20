import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Route } from "./types";

export type Theme = "light" | "dark";

export interface SopForm {
  scenarioKey: string; // "" | scenarioId | scenarioId:variantId
  projectName: string;
  platform: string;
  requirements: string;
  toolIds: string[];
  focus: string[];
}

export interface ScenarioForm {
  projectName: string;
  requirements: string;
  platform?: string;
}

const EMPTY_SOP: SopForm = { scenarioKey: "", projectName: "", platform: "", requirements: "", toolIds: [], focus: [] };

interface Persisted {
  theme: Theme;
  route: Route;
  installedAgents: string[];
  deployed: string[];
  cart: string[];
  sopDone: string[];
  sopStage: string;
  sopForm: SopForm;
  scenarioId: string;
  variants: Record<string, string>;
  scenarioForms: Record<string, ScenarioForm>;
  arsenalCategory: string;
  arsenalSource: "all" | "author" | "community";
  firstRunAt: number;
}

interface Actions {
  setTheme: (t: Theme) => void;
  go: (r: Route) => void;
  toggleAgent: (id: string) => void;
  toggleDeployed: (id: string) => void;
  markDeployed: (ids: string[]) => void;
  toggleCart: (id: string) => void;
  addToCart: (ids: string[]) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  toggleSopDone: (id: string) => void;
  setSopStage: (id: string) => void;
  patchSopForm: (p: Partial<SopForm>) => void;
  resetSopForm: () => void;
  setScenario: (id: string) => void;
  setVariant: (scenarioId: string, variantId: string) => void;
  patchScenarioForm: (scenarioId: string, p: Partial<ScenarioForm>) => void;
  setArsenalCategory: (c: string) => void;
  setArsenalSource: (s: Persisted["arsenalSource"]) => void;
  resetProgress: () => void;
}

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
const union = (list: string[], ids: string[]) => Array.from(new Set([...list, ...ids]));

const initial: Persisted = {
  theme: "light",
  route: "home",
  installedAgents: [],
  deployed: [],
  cart: [],
  sopDone: [],
  sopStage: "align",
  sopForm: EMPTY_SOP,
  scenarioId: "scene-siemens-tia",
  variants: {},
  scenarioForms: {},
  arsenalCategory: "all",
  arsenalSource: "all",
  firstRunAt: 0,
};

export const useStore = create<Persisted & Actions>()(
  persist(
    (set) => ({
      ...initial,
      firstRunAt: Date.now(),
      setTheme: (theme) => set({ theme }),
      go: (route) => set({ route }),
      toggleAgent: (id) => set((s) => ({ installedAgents: toggle(s.installedAgents, id) })),
      toggleDeployed: (id) => set((s) => ({ deployed: toggle(s.deployed, id) })),
      markDeployed: (ids) => set((s) => ({ deployed: union(s.deployed, ids) })),
      toggleCart: (id) => set((s) => ({ cart: toggle(s.cart, id) })),
      addToCart: (ids) => set((s) => ({ cart: union(s.cart, ids) })),
      removeFromCart: (id) => set((s) => ({ cart: s.cart.filter((x) => x !== id) })),
      clearCart: () => set({ cart: [] }),
      toggleSopDone: (id) => set((s) => ({ sopDone: toggle(s.sopDone, id) })),
      setSopStage: (sopStage) => set({ sopStage }),
      patchSopForm: (p) => set((s) => ({ sopForm: { ...s.sopForm, ...p } })),
      resetSopForm: () => set({ sopForm: EMPTY_SOP }),
      setScenario: (scenarioId) => set({ scenarioId }),
      setVariant: (sid, vid) => set((s) => ({ variants: { ...s.variants, [sid]: vid } })),
      patchScenarioForm: (sid, p) =>
        set((s) => ({
          scenarioForms: {
            ...s.scenarioForms,
            [sid]: { projectName: "", requirements: "", ...(s.scenarioForms[sid] as Partial<ScenarioForm> | undefined), ...p },
          },
        })),
      setArsenalCategory: (arsenalCategory) => set({ arsenalCategory }),
      setArsenalSource: (arsenalSource) => set({ arsenalSource }),
      resetProgress: () =>
        set((s) => ({
          ...initial,
          theme: s.theme,
          route: "home",
          firstRunAt: s.firstRunAt,
        })),
    }),
    {
      name: "ai-ics-guide/v1",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s): Persisted => ({
        theme: s.theme,
        route: s.route,
        installedAgents: s.installedAgents,
        deployed: s.deployed,
        cart: s.cart,
        sopDone: s.sopDone,
        sopStage: s.sopStage,
        sopForm: s.sopForm,
        scenarioId: s.scenarioId,
        variants: s.variants,
        scenarioForms: s.scenarioForms,
        arsenalCategory: s.arsenalCategory,
        arsenalSource: s.arsenalSource,
        firstRunAt: s.firstRunAt,
      }),
      merge: (persisted, current) => {
        // Defensive merge: a damaged localStorage entry must never break the app.
        const p = (persisted ?? {}) as Partial<Persisted>;
        const arr = (v: unknown, d: string[]) => (Array.isArray(v) ? v.filter((x) => typeof x === "string") : d);
        const out = { ...current } as Persisted & Actions;
        if (p.theme === "light" || p.theme === "dark") out.theme = p.theme;
        if (typeof p.route === "string" && ["home", "agents", "arsenal", "sop", "scenarios"].includes(p.route))
          out.route = p.route;
        out.installedAgents = arr(p.installedAgents, []);
        out.deployed = arr(p.deployed, []);
        out.cart = arr(p.cart, []);
        out.sopDone = arr(p.sopDone, []);
        if (typeof p.sopStage === "string") out.sopStage = p.sopStage;
        if (p.sopForm && typeof p.sopForm === "object")
          out.sopForm = {
            ...EMPTY_SOP,
            ...p.sopForm,
            toolIds: arr(p.sopForm.toolIds, []),
            focus: arr(p.sopForm.focus, []),
          };
        if (typeof p.scenarioId === "string") out.scenarioId = p.scenarioId;
        if (p.variants && typeof p.variants === "object") out.variants = p.variants;
        if (p.scenarioForms && typeof p.scenarioForms === "object") out.scenarioForms = p.scenarioForms;
        if (typeof p.arsenalCategory === "string") out.arsenalCategory = p.arsenalCategory;
        if (p.arsenalSource === "all" || p.arsenalSource === "author" || p.arsenalSource === "community")
          out.arsenalSource = p.arsenalSource;
        if (typeof p.firstRunAt === "number") out.firstRunAt = p.firstRunAt;
        return out;
      },
    },
  ),
);

/* ------------------------------------------------------------------ */
/* Toasts (not persisted)                                               */
/* ------------------------------------------------------------------ */

export interface Toast {
  id: number;
  kind: "success" | "info" | "error";
  title: string;
  detail?: string;
}

interface ToastState {
  toasts: Toast[];
  push: (t: Omit<Toast, "id">) => void;
  dismiss: (id: number) => void;
}

let seq = 1;
export const useToasts = create<ToastState>()((set, get) => ({
  toasts: [],
  push: (t) => {
    const id = seq++;
    set({ toasts: [...get().toasts.slice(-2), { ...t, id }] });
    window.setTimeout(() => get().dismiss(id), t.kind === "error" ? 5200 : 3200);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((x) => x.id !== id) }),
}));

export const toast = (t: Omit<Toast, "id">) => useToasts.getState().push(t);
