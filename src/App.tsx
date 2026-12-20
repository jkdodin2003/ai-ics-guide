import { useEffect, useState } from "react";
import { SettingsModal } from "./components/SettingsModal";
import { Sidebar } from "./components/Sidebar";
import { Toaster } from "./components/Toaster";
import { CatalogProvider } from "./lib/context";
import { notifyReady, openExternal, setNativeTheme } from "./lib/platform";
import { useStore } from "./lib/store";
import { AgentsPage } from "./pages/Agents";
import { ArsenalPage } from "./pages/Arsenal";
import { HomePage } from "./pages/Home";
import { ScenariosPage } from "./pages/Scenarios";
import { SopPage } from "./pages/Sop";

const isEditable = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || el.closest("input, textarea, [contenteditable=true], .select-text") !== null);

export function App() {
  const route = useStore((s) => s.route);
  const theme = useStore((s) => s.theme);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    void setNativeTheme(theme);
  }, [theme]);

  useEffect(() => {
    // Native-app manners: no browser context menu on chrome, and every link
    // leaves through the system browser instead of navigating this window.
    const onContext = (e: MouseEvent) => {
      if (!isEditable(e.target) && !window.getSelection()?.toString()) e.preventDefault();
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      e.preventDefault();
      if (/^https?:/i.test(a.href)) void openExternal(a.href);
    };
    const onAux = (e: MouseEvent) => {
      if (e.button === 1) e.preventDefault();
    };
    const onDrop = (e: DragEvent) => {
      if (!isEditable(e.target)) e.preventDefault();
    };
    window.addEventListener("contextmenu", onContext);
    window.addEventListener("click", onClick, true);
    window.addEventListener("auxclick", onAux, true);
    window.addEventListener("dragover", onDrop);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("contextmenu", onContext);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("auxclick", onAux, true);
      window.removeEventListener("dragover", onDrop);
      window.removeEventListener("drop", onDrop);
    };
  }, []);

  return (
    <CatalogProvider onFirstLoad={() => requestAnimationFrame(() => void notifyReady())}>
      <div className="flex h-full">
        <Sidebar onOpenSettings={() => setSettingsOpen(true)} />
        <main key={route} className="h-full min-w-0 flex-1 overflow-y-auto">
          {route === "home" ? <HomePage /> : null}
          {route === "agents" ? <AgentsPage /> : null}
          {route === "arsenal" ? <ArsenalPage /> : null}
          {route === "sop" ? <SopPage /> : null}
          {route === "scenarios" ? <ScenariosPage /> : null}
        </main>
      </div>
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <Toaster />
    </CatalogProvider>
  );
}
