import {
  ArrowUpRight,
  Boxes,
  Cable,
  Check,
  Copy,
  Cpu,
  Factory,
  Gauge,
  Monitor,
  Sparkles,
  TriangleAlert,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { copyText, openExternal } from "../lib/platform";
import { toast } from "../lib/store";
import type { Tone } from "../lib/types";

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ");

/* ------------------------------------------------------------------ */
/* Icons                                                                */
/* ------------------------------------------------------------------ */

const ICONS: Record<string, LucideIcon> = {
  cpu: Cpu,
  monitor: Monitor,
  zap: Zap,
  gauge: Gauge,
  sparkles: Sparkles,
  cable: Cable,
  factory: Factory,
  boxes: Boxes,
};

export function NamedIcon({ name, size = 16, className }: { name?: string; size?: number; className?: string }) {
  const C = (name && ICONS[name]) || Boxes;
  return <C size={size} className={className} strokeWidth={1.9} />;
}

export function GithubMark({ size = 14, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" className={className} aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

/** The app mark: a PLC normally-open contact with an AI spark inside. */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <linearGradient id="lg-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2f70f2" />
          <stop offset="1" stopColor="#173fb0" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="64" height="64" rx="15" fill="url(#lg-bg)" />
      <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="14.3" fill="none" stroke="#fff" strokeOpacity=".14" strokeWidth="1.5" />
      <g stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none">
        <path d="M10.5 32h12M41.5 32h12" />
        <path d="M22.5 20v24M41.5 20v24" />
      </g>
      <path d="M32 26.2Q33.05 30.95 37.8 32Q33.05 33.05 32 37.8Q30.95 33.05 26.2 32Q30.95 30.95 32 26.2Z" fill="#ffd166" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Chips, LEDs                                                          */
/* ------------------------------------------------------------------ */

export function Chip({
  tone,
  mono,
  plain,
  className,
  children,
  title,
}: {
  tone?: Tone;
  mono?: boolean;
  plain?: boolean;
  className?: string;
  children: ReactNode;
  title?: string;
}) {
  return (
    <span data-tone={tone} title={title} className={cx("chip", mono && "chip-mono", plain && "chip-plain", className)}>
      {children}
    </span>
  );
}

export function Led({ on, state, className }: { on?: boolean; state?: "warn" | "active"; className?: string }) {
  return <span className={cx("led", className)} data-on={on ? "true" : "false"} data-state={state} aria-hidden />;
}

export function Checkbox({ checked, tone }: { checked: boolean; tone?: "ok" }) {
  return (
    <span className="cbx" data-checked={checked} data-tone={tone} aria-hidden>
      <Check size={12} strokeWidth={3.2} className={checked ? "pop" : undefined} />
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Links                                                                */
/* ------------------------------------------------------------------ */

export const prettyUrl = (u: string) => u.replace(/^https?:\/\//, "").replace(/\/$/, "");

export function ExternalButton({
  url,
  children,
  variant = "secondary",
  size = "sm",
  icon,
  className,
}: {
  url: string;
  children: ReactNode;
  variant?: "secondary" | "ghost" | "soft" | "primary";
  size?: "sm" | "md";
  icon?: "github" | "external";
  className?: string;
}) {
  const isGh = icon === "github" || (icon === undefined && /github\.com/.test(url));
  return (
    <button
      type="button"
      className={cx("btn", `btn-${variant}`, size === "sm" && "btn-sm", className)}
      title={`在浏览器中打开：${prettyUrl(url)}`}
      onClick={(e) => {
        e.stopPropagation();
        void openExternal(url);
      }}
    >
      {isGh ? <GithubMark size={13} /> : null}
      <span>{children}</span>
      <ArrowUpRight size={13} strokeWidth={2.2} className="opacity-60" />
    </button>
  );
}

export function ExternalText({ url, children, className }: { url: string; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      className={cx("text-link inline-flex items-center gap-0.5", className)}
      title={`在浏览器中打开：${prettyUrl(url)}`}
      onClick={(e) => {
        e.stopPropagation();
        void openExternal(url);
      }}
    >
      {children}
      <ArrowUpRight size={12} strokeWidth={2.4} className="opacity-70" />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Copy with strong feedback                                            */
/* ------------------------------------------------------------------ */

export function CopyButton({
  getText,
  label = "一键复制",
  copiedLabel = "已复制，去粘贴给 Agent 吧！",
  size = "md",
  variant = "primary",
  className,
  toastTitle = "已复制到剪贴板",
  toastDetail,
  onCopied,
  disabled,
  full,
}: {
  getText: () => string;
  label?: ReactNode;
  copiedLabel?: string;
  size?: "sm" | "md" | "lg";
  variant?: "primary" | "secondary" | "soft";
  className?: string;
  toastTitle?: string;
  toastDetail?: string | ((chars: number) => string);
  onCopied?: () => void;
  disabled?: boolean;
  full?: boolean;
}) {
  const [state, setState] = useState<"idle" | "ok" | "err">("idle");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const run = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const text = getText();
    const ok = await copyText(text);
    setState(ok ? "ok" : "err");
    if (ok) {
      const chars = Array.from(text).length;
      toast({
        kind: "success",
        title: toastTitle,
        detail: typeof toastDetail === "function" ? toastDetail(chars) : toastDetail,
      });
      onCopied?.();
    } else {
      toast({ kind: "error", title: "复制失败", detail: "请在文本框里手动全选（Ctrl+A）后复制" });
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2600);
  };

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={run}
      className={cx(
        "btn",
        size === "sm" && "btn-sm",
        size === "lg" && "btn-lg",
        state === "ok" ? "btn-ok" : `btn-${variant}`,
        full && "w-full",
        className,
      )}
      aria-live="polite"
    >
      {state === "ok" ? (
        <Check size={size === "lg" ? 17 : 15} strokeWidth={2.6} className="pop" />
      ) : state === "err" ? (
        <TriangleAlert size={15} />
      ) : (
        <Copy size={size === "lg" ? 16 : 14} strokeWidth={2.1} />
      )}
      <span>{state === "ok" ? copiedLabel : state === "err" ? "复制失败，请手动复制" : label}</span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Page header                                                          */
/* ------------------------------------------------------------------ */

export function PageHeader({
  eyebrow,
  title,
  desc,
  right,
  children,
}: {
  eyebrow: ReactNode;
  title: ReactNode;
  desc?: ReactNode;
  right?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="relative overflow-hidden border-b border-line">
      <div
        className="grid-paper pointer-events-none absolute inset-0"
        style={{ maskImage: "linear-gradient(to bottom, rgba(0,0,0,.9), rgba(0,0,0,.15))" }}
      />
      <div className="ph-wrap relative mx-auto flex max-w-[1320px] items-end justify-between gap-8 px-8 pt-7 pb-6">
        <div className="min-w-0">
          <div className="eyebrow mb-2">{eyebrow}</div>
          <h1 className="text-2xl leading-tight font-bold tracking-[-0.01em] text-ink">{title}</h1>
          {desc ? (
            <p className="ph-desc mt-2 max-w-[760px] text-md leading-relaxed text-ink-3" title={typeof desc === "string" ? desc : undefined}>
              {desc}
            </p>
          ) : null}
          {children}
        </div>
        {right ? <div className="flex shrink-0 items-end gap-3">{right}</div> : null}
      </div>
    </header>
  );
}

export function Stat({ label, value, total, ok }: { label: string; value: number; total?: number; ok?: boolean }) {
  return (
    <div className="ph-stat card flex min-w-[118px] flex-col gap-1 px-4 py-2.5">
      <div className="flex items-center gap-2 text-xs text-ink-3">
        <Led on={ok} />
        {label}
      </div>
      <div className="tnum font-mono text-xl leading-none font-semibold text-ink">
        {value}
        {total !== undefined ? <span className="text-sm font-medium text-ink-4"> / {total}</span> : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Modal                                                                */
/* ------------------------------------------------------------------ */

export function Modal({
  open,
  onClose,
  title,
  icon,
  children,
  width = 560,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  icon?: ReactNode;
  children: ReactNode;
  width?: number;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 grid place-items-center p-6" style={{ animation: "fade .18s ease both" }}>
      <div className="absolute inset-0 bg-[rgba(8,12,18,.42)] backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        className="card relative flex max-h-[calc(100vh-48px)] w-full flex-col outline-none"
        style={{ maxWidth: width, boxShadow: "var(--shadow-lg)", animation: "rise .25s cubic-bezier(.2,.7,.2,1) both" }}
      >
        <div className="flex items-center gap-3 border-b border-line px-5 py-3.5">
          {icon}
          <div className="flex-1 text-md font-bold text-ink">{title}</div>
          <button className="icon-btn" onClick={onClose} aria-label="关闭">
            <X size={16} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? <div className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}

/* ------------------------------------------------------------------ */
/* Misc                                                                 */
/* ------------------------------------------------------------------ */

export function SectionTitle({
  index,
  title,
  hint,
  right,
  className,
}: {
  index?: string;
  title: ReactNode;
  hint?: ReactNode;
  right?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("mb-3 flex items-end justify-between gap-4", className)}>
      <div className="flex min-w-0 items-baseline gap-2.5">
        {index ? <span className="font-mono text-xs font-semibold text-ink-4">{index}</span> : null}
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        {hint ? <span className="truncate text-sm text-ink-3">{hint}</span> : null}
      </div>
      {right}
    </div>
  );
}

export function Callout({
  icon,
  tone = "blue",
  children,
  className,
}: {
  icon?: ReactNode;
  tone?: Tone | "warn";
  children: ReactNode;
  className?: string;
}) {
  const style =
    tone === "warn"
      ? { background: "var(--warn-soft)", borderColor: "var(--warn-line)", color: "var(--ink-2)" }
      : undefined;
  return (
    <div
      data-tone={tone === "warn" ? undefined : tone}
      className={cx("flex items-start gap-3 rounded-[10px] border px-4 py-3 text-base leading-relaxed", className)}
      style={
        style ?? {
          background: "var(--tone-bg)",
          borderColor: "var(--tone-line)",
          color: "var(--ink-2)",
        }
      }
    >
      {icon ? <span className="mt-0.5 shrink-0 tone-text" style={tone === "warn" ? { color: "var(--warn)" } : undefined}>{icon}</span> : null}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function highlight(text: string, q: string): ReactNode {
  const query = q.trim();
  if (!query) return text;
  const i = text.toLowerCase().indexOf(query.toLowerCase());
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-[3px] bg-warn-soft px-0.5 text-inherit outline outline-1 outline-warn-line">
        {text.slice(i, i + query.length)}
      </mark>
      {text.slice(i + query.length)}
    </>
  );
}
