import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BUILTIN, composeCatalog, exportCatalogJson, isHttpUrl } from "./catalog";
import { buildDeployPrompt, buildSopPrompt, scenarioResourceIds, segText, toolsText } from "./prompts";

const allUrls = (o: unknown): string[] => {
  const out: string[] = [];
  const walk = (v: unknown) => {
    if (typeof v === "string") out.push(...(v.match(/https?:\/\/[^\s，。；、）)」】"]+/g) ?? []));
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(o);
  return out;
};

describe("built-in catalog", () => {
  const { catalog } = composeCatalog([]);

  it("has the full content from the requirements", () => {
    expect(catalog.agents.filter((a) => a.region === "cn")).toHaveLength(3);
    expect(catalog.agents.filter((a) => a.region === "global")).toHaveLength(3);
    expect(catalog.resources.filter((r) => r.categories.includes("general"))).toHaveLength(2);
    expect(catalog.resources.filter((r) => r.sourceType === "author")).toHaveLength(5);
    expect(catalog.resources.filter((r) => r.sourceType === "community" && !r.categories.includes("general"))).toHaveLength(10);
    expect(catalog.scenarios).toHaveLength(7);
    expect(catalog.sop.stages.map((s) => s.id)).toEqual(["align", "execute", "verify"]);
  });

  it("uses unique ids and only http(s) links", () => {
    for (const list of [catalog.agents, catalog.resources, catalog.scenarios, catalog.categories]) {
      const ids = list.map((x) => x.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
    const urls = allUrls(catalog);
    expect(urls.length).toBeGreaterThanOrEqual(23);
    for (const u of urls) expect(isHttpUrl(u)).toBe(true);
  });

  it("only references resources that exist", () => {
    const ids = new Set(catalog.resources.map((r) => r.id));
    for (const s of catalog.scenarios) {
      for (const id of s.recommendedResourceIds) expect(ids.has(id)).toBe(true);
      for (const v of s.variants ?? []) for (const id of v.recommendedResourceIds) expect(ids.has(id)).toBe(true);
      const pack = scenarioResourceIds(catalog, s);
      expect(pack).toContain("in-your-own-words");
      expect(pack).toContain("create-verification-skill");
    }
  });

  it("uses objective neutral wording for all entries", () => {
    const text = JSON.stringify(catalog);
    const negativeLabels = ["不好用", "难用", "垃圾", "落后", "拉胯", "鸡肋"];
    for (const w of negativeLabels) expect(text.includes(w), w).toBe(false);
    for (const a of catalog.agents) {
      expect(a.envHint?.length ?? 0).toBeGreaterThan(0);
      expect(a.badges.length).toBeGreaterThan(0);
    }
  });
});

describe("external catalog merge", () => {
  const ext = {
    resources: [
      { id: "autocad-skill", name: "AutoCAD 电气图 Skill", categories: ["eplan"], sourceType: "author", summary: "测试新增", githubUrl: "https://github.com/example/autocad-skill" },
      { id: "eplan-mcp", summary: "覆盖后的说明" },
      { id: "bad-link", name: "坏链接", githubUrl: "file:///C:/Windows" },
    ],
    agents: [{ id: "antigravity", hidden: true }],
  };

  it("adds, overrides and hides by id", () => {
    const { catalog, reports } = composeCatalog([{ source: "exe_dir", found: true, content: JSON.stringify(ext) }]);
    const r = reports.find((x) => x.source === "exe_dir")!;
    expect(r.status).toBe("merged");
    expect(r.added).toBe(1);
    expect(r.updated).toBe(1);
    expect(r.hidden).toBe(1);
    expect(r.warnings.some((w) => w.includes("坏链接"))).toBe(true);
    expect(catalog.resources.find((x) => x.id === "autocad-skill")?.name).toBe("AutoCAD 电气图 Skill");
    expect(catalog.resources.find((x) => x.id === "eplan-mcp")?.summary).toBe("覆盖后的说明");
    expect(catalog.resources.find((x) => x.id === "eplan-mcp")?.githubUrl).toBe("https://github.com/asckye/eplan-mcp");
    expect(catalog.agents.find((x) => x.id === "antigravity")).toBeUndefined();
    expect(catalog.resources.find((x) => x.id === "bad-link")).toBeUndefined();
  });

  it("falls back to the built-in catalog on broken JSON, with a line number", () => {
    const broken = '{\n  "resources": [\n    { "id": "x", "name": "y" }\n    { "id": "z" }\n  ]\n}';
    const { catalog, reports } = composeCatalog([{ source: "exe_dir", found: true, content: broken }]);
    expect(reports[0].status).toBe("error");
    expect(reports[0].message).toMatch(/第 \d+ 行/);
    expect(catalog.resources).toHaveLength(BUILTIN.resources.length);
  });

  it("accepts a UTF-8 BOM and the documented sample shape (badge / category strings)", () => {
    const sample = {
      agents: [{ id: "codex", region: "global", name: "OpenAI Codex", badge: "高推荐", officialUrl: "https://chatgpt.com/codex" }],
      resources: [{ id: "demo", name: "Demo", category: "plc", sourceType: "community", githubUrl: "https://github.com/a/b", summary: "s" }],
    };
    const { catalog, reports } = composeCatalog([{ source: "app_data", found: true, content: "\uFEFF" + JSON.stringify(sample) }]);
    expect(reports[0].status).toBe("merged");
    expect(catalog.agents.find((a) => a.id === "codex")?.badges).toEqual(["高推荐", "环境要求较低"]);
    expect(catalog.resources.find((r) => r.id === "demo")?.categories).toEqual(["plc"]);
  });

  it("lets the copy next to the exe win over the app-data copy", () => {
    const a = JSON.stringify({ resources: [{ id: "eplan-mcp", summary: "来自用户数据目录" }] });
    const b = JSON.stringify({ resources: [{ id: "eplan-mcp", summary: "来自程序同目录" }] });
    const { catalog } = composeCatalog([
      { source: "exe_dir", found: true, content: b },
      { source: "app_data", found: true, content: a },
    ]);
    expect(catalog.resources.find((x) => x.id === "eplan-mcp")?.summary).toBe("来自程序同目录");
  });

  it("merges the documented example file", () => {
    const text = readFileSync(new URL("../../docs/catalog.示例-追加新仓库.json", import.meta.url), "utf8");
    const { catalog, reports } = composeCatalog([{ source: "exe_dir", found: true, content: text }]);
    expect(reports[0]).toMatchObject({ status: "merged", added: 1, updated: 2, hidden: 1 });
    expect(reports[0].warnings).toEqual([]);
    expect(catalog.scenarios.find((s) => s.id === "scene-inovance")?.recommendedResourceIds).toContain("my-new-skill");
  });

  it("round-trips its own export without changes", () => {
    const base = composeCatalog([]).catalog;
    const { catalog, reports } = composeCatalog([{ source: "exe_dir", found: true, content: exportCatalogJson(base) }]);
    expect(reports[0].added).toBe(0);
    expect(reports[0].warnings).toEqual([]);
    expect(JSON.stringify(catalog)).toBe(JSON.stringify(base));
  });
});

describe("prompts", () => {
  const { catalog } = composeCatalog([]);

  it("builds the deploy prompt in catalog order with every selected link", () => {
    const ids = ["eplan-mcp", "in-your-own-words", "inovance-autoshop-mcp"];
    const text = segText(buildDeployPrompt(catalog, ids));
    expect(text.startsWith("你好！请帮我把下面这些我选中的开源工控工具")).toBe(true);
    expect(text.indexOf("1. 需求复述对齐 Skill")).toBeGreaterThan(0);
    expect(text.indexOf("2. 汇川 AutoShop PLC MCP & Skill")).toBeGreaterThan(text.indexOf("1. 需求复述对齐 Skill"));
    expect(text.indexOf("3. EPLAN Electric P8 / Pro Panel MCP")).toBeGreaterThan(0);
    for (const id of ids) expect(text).toContain(catalog.resources.find((r) => r.id === id)!.githubUrl);
    expect(text).toContain("本机前置：需已安装 汇川 AutoShop");
    expect(text).toContain("5. 全部搞定后，用一张简单的清单告诉我");
    expect(text).not.toMatch(/\{\{|\}\}|undefined|null/);
  });

  it("keeps placeholders when the form is empty and fills them when given", () => {
    const [align, execute, verify] = catalog.sop.stages;
    const empty = segText(buildSopPrompt(catalog, align, {}));
    expect(empty).toContain("【请填写项目名称，例如：三工位搬运机械手控制系统】");
    expect(empty).toContain("in-your-own-words");
    const filled = segText(
      buildSopPrompt(catalog, execute, {
        projectName: "测试项目",
        tools: toolsText(catalog, ["gxworks-agent", "in-your-own-words"]),
        focus: ["X / Y 不重叠"],
      }),
    );
    expect(filled).toContain("已经部署好的三菱 gxworks-agent来执行");
    expect(filled).toContain("本项目每个关键阶段都要把好这几关：X / Y 不重叠；");
    const v = segText(buildSopPrompt(catalog, verify, { focus: ["A", "B"] }));
    expect(v).toContain("本项目专用校验项（每一项都要给出证据）：\n   - A\n   - B\n2. 重新运行");
    for (const t of [empty, filled, v]) expect(t).not.toMatch(/\{\{|\}\}|undefined/);
  });
});
