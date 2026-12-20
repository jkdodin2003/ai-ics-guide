import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

/** A soft, sticky "go to the next step" bar that appears once a step is done. */
export function NextStep({ show, children, action, onClick }: { show: boolean; children: ReactNode; action: string; onClick: () => void }) {
  if (!show) return null;
  return (
    <div className="pointer-events-none sticky bottom-5 z-20 mt-6 flex justify-center">
      <div
        className="pointer-events-auto flex items-center gap-3 rounded-full border py-1.5 pr-1.5 pl-4"
        style={{
          background: "color-mix(in srgb, var(--surface) 92%, transparent)",
          borderColor: "var(--ok-line)",
          boxShadow: "var(--shadow-lg)",
          backdropFilter: "blur(8px)",
          animation: "toast-in .35s cubic-bezier(.2,.7,.2,1) both",
        }}
      >
        <span className="led" data-on="true" />
        <span className="text-base font-semibold text-ink-2">{children}</span>
        <button className="btn btn-primary rounded-full" onClick={onClick}>
          {action}
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}
