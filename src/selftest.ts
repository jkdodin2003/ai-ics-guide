// End-to-end self check, compiled in only when VITE_SELFTEST=1 (never in releases).
import { invoke } from "@tauri-apps/api/core";
import { composeCatalog } from "./lib/catalog";
import { copyText, getPaths, loadExternalSources, setNativeTheme } from "./lib/platform";
import { useStore } from "./lib/store";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

(window as unknown as { __aigkSelfTest: () => Promise<void> }).__aigkSelfTest = async () => {
  const r: Record<string, unknown> = {};
  const step = async (name: string, fn: () => unknown) => {
    try {
      r[name] = await fn();
    } catch (e) {
      r[name] = { error: String(e) };
    }
  };
  await step("themeBootScriptRan", () => (window as unknown as { __themeBoot?: number }).__themeBoot === 1);
  await step("isTauri", () => "__TAURI_INTERNALS__" in window);
  await step("external", async () => {
    const { catalog, reports } = composeCatalog(await loadExternalSources());
    return {
      reports: reports.map((x) => ({ source: x.source, status: x.status, added: x.added, updated: x.updated, hidden: x.hidden })),
      agents: catalog.agents.length,
      resources: catalog.resources.length,
      hasAddedResource: catalog.resources.some((x) => x.id === "autocad-skill-test"),
    };
  });
  const paths = await getPaths();
  r.pathsResolved = { exeDir: !!paths.exeDir, appDataDir: !!paths.appDataDir };
  await step("clipboardWrite", () => copyText("AIGK 自检 · 剪贴板 ✓"));
  await step("openExternalRejectsFileUrl", async () => {
    try {
      await invoke("open_external", { url: "file:///etc/hosts" });
      return false;
    } catch {
      return true;
    }
  });
  await step("writeJson", async () => {
    await invoke("write_text_file", { path: `${paths.exeDir}/selftest-export.json`, content: '{"ok":true}' });
    return true;
  });
  await step("writeTxtRejected", async () => {
    try {
      await invoke("write_text_file", { path: `${paths.exeDir}/selftest.txt`, content: "x" });
      return false;
    } catch {
      return true;
    }
  });
  await step("setTheme", async () => {
    await setNativeTheme("dark");
    await setNativeTheme("light");
    return true;
  });
  await step("ui", async () => {
    const st = useStore.getState();
    const out: Record<string, unknown> = { title: document.title, sfcSteps: document.querySelectorAll(".sfc-step").length };
    st.go("arsenal");
    await sleep(700);
    out.arsenalCards = document.querySelectorAll('article[role="checkbox"]').length;
    out.footer = document.querySelector(".title-block")?.textContent;
    st.go("agents");
    await sleep(500);
    out.agentCards = document.querySelectorAll("article").length;
    st.go("home");
    await sleep(200);
    out.fontInter = document.fonts.check('13px "Inter Variable"');
    return out;
  });
  await invoke("selftest_report", { report: JSON.stringify(r) });
};
