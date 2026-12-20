import type { Catalog, Resource, Scenario, SopStage } from "./types";

/**
 * A prompt is rendered as typed segments so the UI can highlight what was
 * filled in, what is still a placeholder, and links. The copied text is
 * simply the concatenation of all segment texts.
 */
export type SegKind = "plain" | "filled" | "placeholder" | "url" | "strong";
export interface Seg {
  t: string;
  k: SegKind;
}

export const segText = (segs: Seg[]) => segs.map((s) => s.t).join("");

const URL_RE = /(https?:\/\/[^\s，。；、）)」】]+)/g;

/** Split plain text into plain/url segments. */
function linkify(t: string, base: SegKind = "plain"): Seg[] {
  if (!t) return [];
  const out: Seg[] = [];
  let last = 0;
  for (const m of t.matchAll(URL_RE)) {
    const i = m.index ?? 0;
    if (i > last) out.push({ t: t.slice(last, i), k: base });
    out.push({ t: m[0], k: "url" });
    last = i + m[0].length;
  }
  if (last < t.length) out.push({ t: t.slice(last), k: base });
  return out;
}

/** `{{var}}` renderer producing segments. Unknown variables render as empty. */
export function renderTemplate(tpl: string, vars: Record<string, Seg[] | string | undefined>): Seg[] {
  const out: Seg[] = [];
  let last = 0;
  for (const m of tpl.matchAll(/\{\{\s*(\w+)\s*\}\}/g)) {
    const i = m.index ?? 0;
    if (i > last) out.push(...linkify(tpl.slice(last, i)));
    const v = vars[m[1]];
    if (typeof v === "string") out.push(...linkify(v));
    else if (Array.isArray(v)) out.push(...v);
    last = i + m[0].length;
  }
  if (last < tpl.length) out.push(...linkify(tpl.slice(last)));
  return mergeAdjacent(out);
}

function mergeAdjacent(segs: Seg[]): Seg[] {
  const out: Seg[] = [];
  for (const s of segs) {
    if (!s.t) continue;
    const prev = out[out.length - 1];
    if (prev && prev.k === s.k) prev.t += s.t;
    else out.push({ ...s });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Deploy prompt                                                        */
/* ------------------------------------------------------------------ */

export function categoryText(c: Catalog, r: Resource): string {
  const cats = r.categories
    .map((id) => c.categories.find((x) => x.id === id))
    .filter(Boolean)
    .map((x) => x!.short ?? x!.label);
  const parts = [cats.join(" & "), r.brand, r.kind].filter(Boolean);
  return parts.join(" · ");
}

/** Items keep catalog order so the essentials always come first. */
export function orderResources(c: Catalog, ids: Iterable<string>): Resource[] {
  const set = new Set(ids);
  return c.resources.filter((r) => set.has(r.id));
}

export function buildDeployPrompt(c: Catalog, ids: Iterable<string>): Seg[] {
  const items = orderResources(c, ids);
  const list: Seg[] = [];
  items.forEach((r, i) => {
    if (i > 0) list.push({ t: "\n", k: "plain" });
    list.push({ t: `${i + 1}. `, k: "plain" });
    list.push({ t: r.name, k: "strong" });
    list.push({ t: `（${categoryText(c, r)}）\n`, k: "plain" });
    list.push({ t: "   仓库地址：", k: "plain" }, { t: r.githubUrl, k: "url" }, { t: "\n", k: "plain" });
    list.push({ t: `   用途说明：${r.summary}`, k: "plain" });
    if (r.requiresOriginalSoftware && r.originalSoftwareName) {
      list.push({ t: `\n   本机前置：需已安装 ${r.originalSoftwareName}（BYOI，原厂软件需自备）`, k: "plain" });
    }
    if (r.deployNote) {
      list.push({ t: "\n   特别说明：", k: "plain" }, ...linkify(r.deployNote));
    }
  });
  return renderTemplate(c.prompts.deploy, { items: list });
}

/* ------------------------------------------------------------------ */
/* SOP prompts                                                          */
/* ------------------------------------------------------------------ */

export interface SopInput {
  projectName?: string;
  platform?: string;
  requirements?: string;
  /** Pre-formatted tool names (already joined). */
  tools?: string;
  focus?: string[];
}

export function toolLabel(r: Resource): string {
  const slug = r.githubUrl.replace(/\/+$/, "").split("/").pop() ?? r.id;
  const base = r.shortName ?? r.name;
  return base.toLowerCase().includes(slug.toLowerCase()) ? base : `${base}（${slug}）`;
}

export function toolsText(c: Catalog, ids: Iterable<string>): string {
  return orderResources(c, ids)
    .filter((r) => !r.categories.includes("general"))
    .map(toolLabel)
    .join(" + ");
}

function fill(value: string | undefined, placeholder: string): Seg[] {
  const v = value?.trim();
  return v ? [{ t: v, k: "filled" }] : [{ t: placeholder, k: "placeholder" }];
}

function focusSegs(fmt: string, items: string[]): Seg[] {
  if (!items.length) return [];
  const joined = items.join("、");
  const list = items.map((x) => `   - ${x}`).join("\n");
  return renderTemplate(fmt, {
    items: [{ t: joined, k: "filled" }],
    list: [{ t: list, k: "filled" }],
  });
}

export function buildSopPrompt(c: Catalog, stage: SopStage, input: SopInput): Seg[] {
  const ph = c.sop.placeholders;
  const focus = input.focus ?? [];
  return renderTemplate(stage.template, {
    projectName: fill(input.projectName, ph.projectName ?? "【请填写项目名称】"),
    platform: fill(input.platform, ph.platform ?? "【请填写目标平台与软件】"),
    requirements: fill(input.requirements, ph.requirements ?? "【请粘贴工艺要求】"),
    tools: fill(input.tools, ph.tools ?? "【请填写对应工具】"),
    focusAlign: focusSegs(c.sop.focusFormats.align, focus),
    focusExecute: focusSegs(c.sop.focusFormats.execute, focus),
    focusVerify: focusSegs(c.sop.focusFormats.verify, focus),
  });
}

/** Resource ids a scenario (and optional variant) recommends, essentials always included. */
export function scenarioResourceIds(c: Catalog, s: Scenario, variantId?: string): string[] {
  const v = s.variants?.find((x) => x.id === variantId) ?? s.variants?.[0];
  const ids = v ? v.recommendedResourceIds : s.recommendedResourceIds;
  const essentials = c.resources.filter((r) => r.essential).map((r) => r.id);
  return orderResources(c, [...essentials, ...ids]).map((r) => r.id);
}

export function scenarioPlatform(s: Scenario, variantId?: string): string {
  const v = s.variants?.find((x) => x.id === variantId) ?? s.variants?.[0];
  return v?.platform ?? s.platform ?? "";
}

/** Count placeholders still unfilled in a prompt. */
export const countPlaceholders = (segs: Seg[]) => segs.filter((s) => s.k === "placeholder").length;
