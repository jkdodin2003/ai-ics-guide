import { CircleCheckBig, Info, TriangleAlert, X } from "lucide-react";
import { useToasts } from "../lib/store";

export function Toaster() {
  const toasts = useToasts((s) => s.toasts);
  const dismiss = useToasts((s) => s.dismiss);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex flex-col items-center gap-2" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className="toast pointer-events-auto flex max-w-[560px] min-w-[300px] items-start gap-3 rounded-xl px-4 py-3"
        >
          <span className="mt-0.5 shrink-0">
            {t.kind === "success" ? (
              <CircleCheckBig size={18} style={{ color: "var(--toast-ok)" }} />
            ) : t.kind === "error" ? (
              <TriangleAlert size={18} style={{ color: "var(--toast-err)" }} />
            ) : (
              <Info size={18} style={{ color: "var(--toast-info)" }} />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-base leading-snug font-semibold">{t.title}</div>
            {t.detail ? <div className="mt-0.5 text-sm leading-snug opacity-75">{t.detail}</div> : null}
          </div>
          <button className="-mr-1 shrink-0 rounded-md p-1 opacity-60 hover:opacity-100" onClick={() => dismiss(t.id)} aria-label="关闭">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
