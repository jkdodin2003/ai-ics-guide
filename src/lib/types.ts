export type Tone = "blue" | "violet" | "teal" | "orange" | "slate" | "green";

export interface LinkItem {
  label: string;
  url: string;
  kind?: "official" | "repo" | "docs" | "companion" | "extra";
}

export interface CommandItem {
  label: string;
  command: string;
}

export interface AppMeta {
  title: string;
  subtitle: string;
  authorGithub: string;
  authorName?: string;
}

export interface Region {
  id: string;
  title: string;
  tag?: string;
  summary?: string;
  hidden?: boolean;
}

export interface Agent {
  id: string;
  region: string;
  name: string;
  shortName?: string;
  vendor?: string;
  monogram?: string;
  badges: string[];
  envHint?: string;
  summary: string;
  officialUrl?: string;
  repoUrl?: string;
  docsUrl?: string;
  links?: LinkItem[];
  companionTools?: { name: string; url: string }[];
  commands?: CommandItem[];
  tips?: string[];
  hidden?: boolean;
}

export interface Category {
  id: string;
  label: string;
  hint?: string;
  short?: string;
  icon?: string;
  tone?: Tone;
  hidden?: boolean;
}

export interface Resource {
  id: string;
  name: string;
  shortName?: string;
  code?: string;
  categories: string[];
  brand?: string;
  sourceType: "author" | "community";
  kind?: string;
  essential?: boolean;
  stageTag?: string;
  requiresOriginalSoftware?: boolean;
  originalSoftwareName?: string;
  compat?: string[];
  summary: string;
  description?: string;
  githubUrl: string;
  links?: LinkItem[];
  deployNote?: string;
  tags?: string[];
  hidden?: boolean;
}

export interface ScenarioVariant {
  id: string;
  label: string;
  platform?: string;
  recommendedResourceIds: string[];
}

export interface Scenario {
  id: string;
  title: string;
  subtitle?: string;
  icon?: string;
  category?: string;
  platform?: string;
  exampleProject?: string;
  recommendedResourceIds: string[];
  variants?: ScenarioVariant[];
  focusChecklist: string[];
  hidden?: boolean;
}

export interface SopStage {
  id: string;
  order: number;
  phase: string;
  title: string;
  skillId?: string | null;
  why: string;
  guide: string[];
  template: string;
  hidden?: boolean;
}

export interface SopConfig {
  placeholders: Record<string, string>;
  focusFormats: { align: string; execute: string; verify: string };
  stages: SopStage[];
}

export interface Catalog {
  version: string;
  app: AppMeta;
  regions: Region[];
  agents: Agent[];
  categories: Category[];
  searchHints: string[];
  resources: Resource[];
  scenarios: Scenario[];
  sop: SopConfig;
  prompts: { deploy: string };
}

/** One external catalog.json candidate as reported by the native side. */
export interface ExternalSource {
  source: "exe_dir" | "app_data" | "dev";
  found: boolean;
  content?: string | null;
  error?: string | null;
}

export interface SourceReport {
  source: ExternalSource["source"];
  label: string;
  status: "absent" | "merged" | "error";
  added: number;
  updated: number;
  hidden: number;
  message?: string;
  warnings: string[];
}

export interface CatalogState {
  catalog: Catalog;
  builtinVersion: string;
  reports: SourceReport[];
  loadedAt: number;
}

export type Route = "home" | "agents" | "arsenal" | "sop" | "scenarios";
