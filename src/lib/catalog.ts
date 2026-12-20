import builtinRaw from "../data/catalog.default.json";
import type {
  Agent,
  Catalog,
  Category,
  CommandItem,
  ExternalSource,
  LinkItem,
  Region,
  Resource,
  Scenario,
  ScenarioVariant,
  SopStage,
  SourceReport,
  Tone,
} from "./types";

/* ------------------------------------------------------------------ */
/* Small tolerant readers: external JSON is hand-written by a human,   */
/* so every field is read defensively and bad values are dropped.      */
/* ------------------------------------------------------------------ */

type Raw = Record<string, unknown>;

const isObj = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string | undefined =>
  typeof v === "string" && v.trim() !== "" ? v.trim() : typeof v === "number" ? String(v) : undefined;
const text = (v: unknown): string | undefined => (typeof v === "string" && v.trim() !== "" ? v : undefined);
const strArr = (v: unknown): string[] =>
  Array.isArray(v) ? v.map(str).filter((s): s is string => !!s) : typeof v === "string" && v.trim() ? [v.trim()] : [];
const bool = (v: unknown): boolean | undefined => (typeof v === "boolean" ? v : undefined);

export const isHttpUrl = (v: unknown): v is string =>
  typeof v === "string" && /^https?:\/\/[^\s"'<>]+$/i.test(v.trim());
const url = (v: unknown): string | undefined => (isHttpUrl(v) ? v.trim() : undefined);

const TONES: Tone[] = ["blue", "violet", "teal", "orange", "slate", "green"];

function links(v: unknown, warn: (m: string) => void, where: string): LinkItem[] {
  if (!Array.isArray(v)) return [];
  const out: LinkItem[] = [];
  for (const it of v) {
    if (!isObj(it)) continue;
    const u = url(it.url);
    const label = str(it.label) ?? str(it.name);
    if (!u) {
      if (it.url !== undefined) warn(`${where}：链接 “${String(it.url)}” 不是 http(s) 地址，已忽略`);
      continue;
    }
    out.push({ label: label ?? u, url: u });
  }
  return out;
}

function commands(v: unknown): CommandItem[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter(isObj)
    .map((c) => ({ label: str(c.label) ?? "命令", command: text(c.command) ?? "" }))
    .filter((c) => c.command.trim() !== "");
}

/* ------------------------------------------------------------------ */
/* Normalizers: return null when a required field is missing.          */
/* ------------------------------------------------------------------ */

type Warn = (m: string) => void;

function normRegion(r: Raw): Region | null {
  const id = str(r.id);
  const title = str(r.title);
  if (!id || !title) return null;
  return { id, title, tag: str(r.tag), summary: text(r.summary), hidden: bool(r.hidden) };
}

function normAgent(r: Raw, warn: Warn): Agent | null {
  const id = str(r.id);
  const name = str(r.name);
  if (!id || !name) return null;
  const where = `Agent「${name}」`;
  const badges = strArr(r.badges);
  if (badges.length === 0 && str(r.badge)) badges.push(str(r.badge)!);
  const companionTools = Array.isArray(r.companionTools)
    ? r.companionTools
        .filter(isObj)
        .map((c) => ({ name: str(c.name) ?? str(c.label) ?? "配套工具", url: url(c.url) ?? "" }))
        .filter((c) => c.url !== "")
    : [];
  return {
    id,
    name,
    region: str(r.region) === "cn" || str(r.region) === "global" ? (str(r.region) as string) : str(r.region) ?? "global",
    shortName: str(r.shortName),
    vendor: str(r.vendor),
    monogram: str(r.monogram),
    badges,
    envHint: str(r.envHint),
    summary: text(r.summary) ?? "",
    officialUrl: url(r.officialUrl),
    repoUrl: url(r.repoUrl),
    docsUrl: url(r.docsUrl),
    links: links(r.links, warn, where),
    companionTools,
    commands: commands(r.commands),
    tips: strArr(r.tips),
    hidden: bool(r.hidden),
  };
}

function normCategory(r: Raw): Category | null {
  const id = str(r.id);
  const label = str(r.label);
  if (!id || !label) return null;
  const tone = str(r.tone) as Tone | undefined;
  return {
    id,
    label,
    hint: str(r.hint),
    short: str(r.short),
    icon: str(r.icon),
    tone: tone && TONES.includes(tone) ? tone : "slate",
    hidden: bool(r.hidden),
  };
}

function normResource(r: Raw, warn: Warn): Resource | null {
  const id = str(r.id);
  const name = str(r.name);
  const githubUrl = url(r.githubUrl) ?? url(r.url);
  if (!id || !name) return null;
  if (!githubUrl) {
    warn(`仓库「${name}」缺少有效的 githubUrl（需 https:// 开头），已跳过`);
    return null;
  }
  const categories = strArr(r.categories);
  if (categories.length === 0) categories.push(...strArr(r.category));
  return {
    id,
    name,
    shortName: str(r.shortName),
    code: str(r.code),
    categories: categories.length ? categories.map((c) => c.toLowerCase()) : ["efficiency"],
    brand: str(r.brand),
    sourceType: str(r.sourceType) === "author" ? "author" : "community",
    kind: str(r.kind),
    essential: bool(r.essential),
    stageTag: str(r.stageTag),
    requiresOriginalSoftware: bool(r.requiresOriginalSoftware),
    originalSoftwareName: str(r.originalSoftwareName),
    compat: strArr(r.compat),
    summary: text(r.summary) ?? text(r.description) ?? "",
    description: text(r.description),
    githubUrl,
    links: links(r.links, warn, `仓库「${name}」`),
    deployNote: text(r.deployNote),
    tags: strArr(r.tags),
    hidden: bool(r.hidden),
  };
}

function normVariant(r: Raw): ScenarioVariant | null {
  const id = str(r.id);
  const label = str(r.label);
  if (!id || !label) return null;
  return { id, label, platform: str(r.platform), recommendedResourceIds: strArr(r.recommendedResourceIds) };
}

function normScenario(r: Raw): Scenario | null {
  const id = str(r.id);
  const title = str(r.title);
  if (!id || !title) return null;
  const variants = Array.isArray(r.variants)
    ? r.variants.filter(isObj).map(normVariant).filter((v): v is ScenarioVariant => !!v)
    : [];
  return {
    id,
    title,
    subtitle: str(r.subtitle),
    icon: str(r.icon),
    category: str(r.category),
    platform: str(r.platform),
    exampleProject: str(r.exampleProject),
    recommendedResourceIds: strArr(r.recommendedResourceIds),
    variants: variants.length ? variants : undefined,
    focusChecklist: strArr(r.focusChecklist),
    hidden: bool(r.hidden),
  };
}

function normStage(r: Raw): SopStage | null {
  const id = str(r.id);
  const title = str(r.title);
  const template = text(r.template);
  if (!id || !title || !template) return null;
  return {
    id,
    order: typeof r.order === "number" ? r.order : 99,
    phase: str(r.phase) ?? "",
    title,
    skillId: str(r.skillId) ?? null,
    why: text(r.why) ?? "",
    guide: strArr(r.guide),
    template,
    hidden: bool(r.hidden),
  };
}

/* ------------------------------------------------------------------ */
/* Merge by id                                                         */
/* ------------------------------------------------------------------ */

interface MergeCounter {
  added: number;
  updated: number;
  hidden: number;
  warnings: string[];
}

function mergeById<T extends { id: string; hidden?: boolean }>(
  base: T[],
  patch: unknown,
  normalize: (r: Raw, warn: Warn) => T | null,
  section: string,
  ctr: MergeCounter,
): T[] {
  if (patch === undefined) return base;
  if (!Array.isArray(patch)) {
    ctr.warnings.push(`“${section}” 应该是数组 [ ... ]，已忽略该段`);
    return base;
  }
  const out = base.slice();
  const warn: Warn = (m) => ctr.warnings.push(m);
  patch.forEach((raw, i) => {
    if (!isObj(raw)) {
      warn(`“${section}” 第 ${i + 1} 项不是对象，已忽略`);
      return;
    }
    const id = str(raw.id);
    if (!id) {
      warn(`“${section}” 第 ${i + 1} 项缺少 id，已忽略`);
      return;
    }
    const idx = out.findIndex((x) => x.id === id);
    if (idx >= 0) {
      const merged = normalize({ ...(out[idx] as unknown as Raw), ...raw }, warn);
      if (!merged) {
        warn(`“${section}” 中 id 为 ${id} 的覆盖内容不完整，已保留原条目`);
        return;
      }
      out[idx] = merged;
      if (merged.hidden) ctr.hidden++;
      else ctr.updated++;
    } else {
      const created = normalize(raw, warn);
      if (!created) {
        warn(`“${section}” 中新增条目 ${id} 缺少必填字段（如 name / title），已忽略`);
        return;
      }
      out.push(created);
      if (!created.hidden) ctr.added++;
    }
  });
  return out;
}

/** Apply one parsed external catalog on top of `base`. Never throws. */
export function mergeCatalog(base: Catalog, ext: unknown): { catalog: Catalog; counter: MergeCounter } {
  const ctr: MergeCounter = { added: 0, updated: 0, hidden: 0, warnings: [] };
  if (!isObj(ext)) {
    ctr.warnings.push("文件最外层应该是一个 { ... } 对象");
    return { catalog: base, counter: ctr };
  }
  const next: Catalog = structuredClone(base);
  if (isObj(ext.app)) {
    const a = ext.app;
    next.app = {
      title: str(a.title) ?? next.app.title,
      subtitle: str(a.subtitle) ?? next.app.subtitle,
      authorGithub: url(a.authorGithub) ?? next.app.authorGithub,
      authorName: str(a.authorName) ?? next.app.authorName,
    };
  }
  if (str(ext.version)) next.version = str(ext.version)!;
  next.regions = mergeById(next.regions, ext.regions, normRegion, "regions", ctr);
  next.agents = mergeById(next.agents, ext.agents, normAgent, "agents", ctr);
  next.categories = mergeById(next.categories, ext.categories, normCategory, "categories", ctr);
  next.resources = mergeById(next.resources, ext.resources, normResource, "resources", ctr);
  next.scenarios = mergeById(next.scenarios, ext.scenarios, normScenario, "scenarios", ctr);
  if (Array.isArray(ext.searchHints)) next.searchHints = strArr(ext.searchHints);
  if (isObj(ext.sop)) {
    const s = ext.sop;
    if (isObj(s.placeholders)) {
      for (const [k, v] of Object.entries(s.placeholders)) if (text(v)) next.sop.placeholders[k] = v as string;
    }
    if (isObj(s.focusFormats)) {
      const f = s.focusFormats;
      next.sop.focusFormats = {
        align: typeof f.align === "string" ? f.align : next.sop.focusFormats.align,
        execute: typeof f.execute === "string" ? f.execute : next.sop.focusFormats.execute,
        verify: typeof f.verify === "string" ? f.verify : next.sop.focusFormats.verify,
      };
    }
    next.sop.stages = mergeById(next.sop.stages, s.stages, normStage, "sop.stages", ctr);
  }
  if (isObj(ext.prompts) && text(ext.prompts.deploy)) next.prompts.deploy = ext.prompts.deploy as string;
  return { catalog: next, counter: ctr };
}

/** Drop hidden items and dangling references so the UI never has to. */
export function finalizeCatalog(c: Catalog): Catalog {
  const regions = c.regions.filter((r) => !r.hidden);
  const categories = c.categories.filter((x) => !x.hidden);
  const resources = c.resources.filter((r) => !r.hidden);
  const resIds = new Set(resources.map((r) => r.id));
  const scenarios = c.scenarios
    .filter((s) => !s.hidden)
    .map((s) => ({
      ...s,
      recommendedResourceIds: s.recommendedResourceIds.filter((id) => resIds.has(id)),
      variants: s.variants?.map((v) => ({
        ...v,
        recommendedResourceIds: v.recommendedResourceIds.filter((id) => resIds.has(id)),
      })),
    }));
  const stages = c.sop.stages.filter((s) => !s.hidden).sort((a, b) => a.order - b.order);
  return {
    ...c,
    regions,
    agents: c.agents.filter((a) => !a.hidden),
    categories,
    resources,
    scenarios,
    sop: { ...c.sop, stages },
  };
}

/** Normalise the built-in file through the same code path as external input. */
function buildBuiltin(): Catalog {
  const raw = builtinRaw as unknown as Raw;
  const shell: Catalog = {
    version: str(raw.version) ?? "1.0.0",
    app: raw.app as Catalog["app"],
    regions: [],
    agents: [],
    categories: [],
    searchHints: [],
    resources: [],
    scenarios: [],
    sop: {
      placeholders: {},
      focusFormats: (raw.sop as Raw).focusFormats as Catalog["sop"]["focusFormats"],
      stages: [],
    },
    prompts: raw.prompts as Catalog["prompts"],
  };
  const { catalog, counter } = mergeCatalog(shell, raw);
  if (counter.warnings.length && import.meta.env?.DEV) console.warn("[catalog] builtin warnings", counter.warnings);
  return catalog;
}

export const BUILTIN: Catalog = buildBuiltin();

/* ------------------------------------------------------------------ */
/* JSON parsing with human-friendly error positions                    */
/* ------------------------------------------------------------------ */

export function stripBom(s: string): string {
  return s.charCodeAt(0) === 0xfeff ? s.slice(1) : s;
}

export function describeJsonError(src: string, err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  let line: number | undefined;
  let col: number | undefined;
  const lc = /line (\d+) column (\d+)/i.exec(msg);
  const pos = /position (\d+)/i.exec(msg);
  if (lc) {
    line = Number(lc[1]);
    col = Number(lc[2]);
  } else if (pos) {
    const p = Number(pos[1]);
    const before = src.slice(0, p);
    line = before.split("\n").length;
    col = p - before.lastIndexOf("\n");
  }
  const where = line ? `第 ${line} 行第 ${col} 列附近` : "某处";
  return `JSON 语法有误（${where}）：常见原因是漏了逗号、多了结尾逗号、或用了中文引号。`;
}

export const SOURCE_LABEL: Record<ExternalSource["source"], string> = {
  exe_dir: "程序同目录 catalog.json",
  app_data: "用户数据目录 catalog.json",
  dev: "开发预览 catalog.json",
};

/** Merge external sources (lowest priority first) over the built-in catalog. */
export function composeCatalog(sources: ExternalSource[]): { catalog: Catalog; reports: SourceReport[] } {
  let current = BUILTIN;
  const reports: SourceReport[] = [];
  // app_data first, exe_dir last so a portable copy next to the .exe wins.
  const order: ExternalSource["source"][] = ["app_data", "dev", "exe_dir"];
  const sorted = [...sources].sort((a, b) => order.indexOf(a.source) - order.indexOf(b.source));
  for (const s of sorted) {
    const base: SourceReport = {
      source: s.source,
      label: SOURCE_LABEL[s.source] ?? s.source,
      status: "absent",
      added: 0,
      updated: 0,
      hidden: 0,
      warnings: [],
    };
    if (!s.found) {
      reports.push(base);
      continue;
    }
    if (s.error || typeof s.content !== "string") {
      reports.push({ ...base, status: "error", message: s.error ?? "无法读取文件" });
      continue;
    }
    let parsed: unknown;
    const src = stripBom(s.content);
    try {
      parsed = JSON.parse(src);
    } catch (e) {
      reports.push({ ...base, status: "error", message: describeJsonError(src, e) + " 已自动使用内置清单。" });
      continue;
    }
    if (!isObj(parsed)) {
      reports.push({ ...base, status: "error", message: "文件最外层应该是一个 { ... } 对象，已自动使用内置清单。" });
      continue;
    }
    const { catalog, counter } = mergeCatalog(current, parsed);
    current = catalog;
    reports.push({
      ...base,
      status: "merged",
      added: counter.added,
      updated: counter.updated,
      hidden: counter.hidden,
      warnings: counter.warnings,
    });
  }
  return { catalog: finalizeCatalog(current), reports };
}

/** The catalog as a maintainer-friendly template file. */
export function exportCatalogJson(c: Catalog): string {
  const doc = {
    _readme: [
      "把本文件命名为 catalog.json，放在程序（.exe）同目录或用户数据目录，重启软件或点「重新加载配置」即可生效。",
      "合并规则：按 id 匹配——id 已存在则覆盖该条目中你写出的字段，id 不存在则作为新条目追加。",
      "想隐藏某个内置条目，只需写 { \"id\": \"条目 id\", \"hidden\": true }。",
      "所有链接必须以 https:// 或 http:// 开头；文件请保存为 UTF-8 编码。",
    ],
    version: c.version,
    app: c.app,
    regions: c.regions,
    agents: c.agents,
    categories: c.categories,
    searchHints: c.searchHints,
    resources: c.resources,
    scenarios: c.scenarios,
    sop: c.sop,
    prompts: c.prompts,
  };
  return JSON.stringify(doc, (_k, v) => (v === undefined || (Array.isArray(v) && v.length === 0) ? undefined : v), 2);
}
