/**
 * Thin bridge to the native shell. Every function degrades gracefully when
 * the UI runs in a plain browser (vite dev / screenshots), so the same build
 * can be previewed anywhere.
 */
import type { ExternalSource } from "./types";
import { isHttpUrl } from "./catalog";

export const isTauri = (): boolean => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const core = await import("@tauri-apps/api/core");
  return core.invoke<T>(cmd, args);
}

/** Always open in the system browser, never inside the app window. */
export async function openExternal(url: string): Promise<void> {
  if (!isHttpUrl(url)) return;
  if (isTauri()) {
    await invoke("open_external", { url });
  } else {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

export async function copyText(text: string): Promise<boolean> {
  if (isTauri()) {
    try {
      const { writeText } = await import("@tauri-apps/plugin-clipboard-manager");
      await writeText(text);
      return true;
    } catch {
      /* fall through to web clipboard */
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* fall through to legacy path */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export async function loadExternalSources(): Promise<ExternalSource[]> {
  if (isTauri()) {
    try {
      return await invoke<ExternalSource[]>("load_external_catalogs");
    } catch (e) {
      return [{ source: "exe_dir", found: true, error: `读取外置配置失败：${String(e)}` }];
    }
  }
  // Browser preview: allow testing with public/catalog.json during development.
  if (import.meta.env.DEV) {
    try {
      const res = await fetch("/catalog.json", { cache: "no-store" });
      const type = res.headers.get("content-type") ?? "";
      if (res.ok && type.includes("json")) return [{ source: "dev", found: true, content: await res.text() }];
    } catch {
      /* ignore */
    }
  }
  return [];
}

export interface AppPaths {
  exeDir: string | null;
  appDataDir: string | null;
}

export async function getPaths(): Promise<AppPaths> {
  if (!isTauri()) return { exeDir: null, appDataDir: null };
  try {
    return await invoke<AppPaths>("get_paths");
  } catch {
    return { exeDir: null, appDataDir: null };
  }
}

/** Save a text file through a native "save as" dialog. Returns false when cancelled. */
export async function saveJsonFile(defaultName: string, content: string): Promise<"saved" | "cancelled" | "downloaded"> {
  if (isTauri()) {
    const { save } = await import("@tauri-apps/plugin-dialog");
    const paths = await getPaths();
    const sep = paths.exeDir?.includes("\\") ? "\\" : "/";
    const target = await save({
      title: "导出 catalog.json",
      defaultPath: paths.exeDir ? `${paths.exeDir}${sep}${defaultName}` : defaultName,
      filters: [{ name: "JSON", extensions: ["json"] }],
    });
    if (!target) return "cancelled";
    await invoke("write_text_file", { path: target, content });
    return "saved";
  }
  const blob = new Blob([content], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = defaultName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return "downloaded";
}

export async function openFolder(which: "exe_dir" | "app_data"): Promise<void> {
  if (!isTauri()) return;
  await invoke("open_folder", { which });
}

export async function setNativeTheme(theme: "light" | "dark"): Promise<void> {
  if (!isTauri()) return;
  try {
    const { getCurrentWindow } = await import("@tauri-apps/api/window");
    await getCurrentWindow().setTheme(theme);
  } catch {
    /* older WebView / platform without theme support */
  }
}

/** Tell the shell the first frame is painted so the window can appear without a flash. */
export async function notifyReady(): Promise<void> {
  if (!isTauri()) return;
  try {
    await invoke("app_ready");
  } catch {
    /* the native side also shows the window on a timer */
  }
}

export const platformName = (): "windows" | "mac" | "other" => {
  const ua = navigator.userAgent;
  if (/Windows/i.test(ua)) return "windows";
  if (/Macintosh|Mac OS X/i.test(ua)) return "mac";
  return "other";
};
