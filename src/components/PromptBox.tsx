import { FileText, PencilLine, RotateCcw, Check, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { countPlaceholders, segText, type Seg } from "../lib/prompts";
import { CopyButton, cx } from "./ui";

function toLines(segs: Seg[]): Seg[][] {
  const lines: Seg[][] = [[]];
  for (const s of segs) {
    const parts = s.t.split("\n");
    parts.forEach((p, i) => {
      if (i > 0) lines.push([]);
      if (p) lines[lines.length - 1].push({ t: p, k: s.k });
    });
  }
  return lines;
}

const SEG_CLASS: Record<Seg["k"], string | undefined> = {
  plain: undefined,
  filled: "seg-filled",
  placeholder: "seg-placeholder",
  url: "seg-url",
  strong: "seg-strong",
};

export function PromptLines({ segs }: { segs: Seg[] }) {
  const lines = useMemo(() => toLines(segs), [segs]);
  return (
    <div className="prompt-view">
      {lines.map((line, i) => (
        <div className="prompt-line" key={i}>
          <span>
            {line.length === 0
              ? "\u200b"
              : line.map((s, j) =>
                  SEG_CLASS[s.k] ? (
                    <span key={j} className={SEG_CLASS[s.k]}>
                      {s.t}
                    </span>
                  ) : (
                    <Fragment key={j}>{s.t}</Fragment>
                  ),
                )}
          </span>
        </div>
      ))}
    </div>
  );
}

function Fragment({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function PromptBox({
  segs,
  title = "提示词预览",
  resetKey,
  copyLabel = "一键复制提示词",
  toastTitle = "提示词已复制",
  hint,
  onCopied,
  className,
  bodyClassName,
  empty,
  extraActions,
}: {
  segs: Seg[];
  title?: string;
  resetKey?: string;
  copyLabel?: string;
  toastTitle?: string;
  hint?: string;
  onCopied?: () => void;
  className?: string;
  bodyClassName?: string;
  empty?: ReactNode;
  extraActions?: ReactNode;
}) {
  const generated = useMemo(() => segText(segs), [segs]);
  const [editing, setEditing] = useState(false);
  const [edited, setEdited] = useState<string | null>(null);
  const [baseAtEdit, setBaseAtEdit] = useState<string>("");
  const taRef = useRef<HTMLTextAreaElement>(null);

  // A different context (another stage / scenario) starts clean.
  useEffect(() => {
    setEditing(false);
    setEdited(null);
  }, [resetKey]);

  useEffect(() => {
    if (editing) taRef.current?.focus();
  }, [editing]);

  const current = edited ?? generated;
  const stale = edited !== null && baseAtEdit !== generated;
  const placeholders = edited === null ? countPlaceholders(segs) : 0;
  const chars = Array.from(current).length;
  const lines = current.split("\n").length;
  const isEmpty = segs.length === 0 && edited === null;

  const startEdit = () => {
    if (edited === null) {
      setEdited(generated);
      setBaseAtEdit(generated);
    }
    setEditing(true);
  };
  const restore = () => {
    setEdited(null);
    setEditing(false);
  };

  return (
    <div className={cx("card flex min-h-0 flex-col overflow-hidden", className)}>
      <div className="flex items-center gap-2 border-b border-line bg-surface-2 px-4 py-2.5">
        <FileText size={15} className="text-ink-3" />
        <span className="text-sm font-semibold text-ink-2">{title}</span>
        {!isEmpty ? (
          <span className="tnum font-mono text-2xs text-ink-4">
            {lines} 行 · {chars} 字
          </span>
        ) : null}
        {placeholders > 0 ? (
          <span
            className="chip ml-1"
            style={{ background: "var(--warn-soft)", borderColor: "var(--warn-line)", color: "var(--warn)" }}
            title="橙色虚线框是待填写的位置；可以先在左侧填好，也可以复制后在 Agent 对话框里再改"
          >
            {placeholders} 处待填写
          </span>
        ) : null}
        {edited !== null ? (
          <span className="chip chip-plain ml-1">
            <PencilLine size={11} /> 已手动修改
          </span>
        ) : null}
        <span className="flex-1" />
        {extraActions}
        {!isEmpty ? (
          editing ? (
            <button className="btn btn-sm btn-soft" onClick={() => setEditing(false)}>
              <Check size={13} /> 完成编辑
            </button>
          ) : (
            <button className="btn btn-sm btn-ghost" onClick={startEdit} title="在文本框里自由增删内容后再复制">
              <PencilLine size={13} /> 编辑
            </button>
          )
        ) : null}
        {edited !== null ? (
          <button className="btn btn-sm btn-ghost" onClick={restore} title="放弃手动修改，恢复自动生成的内容">
            <RotateCcw size={13} /> 恢复自动生成
          </button>
        ) : null}
      </div>

      {stale ? (
        <div
          className="flex items-center gap-2 border-b px-4 py-2 text-sm"
          style={{ background: "var(--warn-soft)", borderColor: "var(--warn-line)", color: "var(--ink-2)" }}
        >
          <TriangleAlert size={14} style={{ color: "var(--warn)" }} />
          <span className="flex-1">勾选或填写内容已变化，当前显示的是你手动修改过的版本。</span>
          <button className="text-link text-sm" onClick={restore}>
            用最新内容覆盖
          </button>
        </div>
      ) : null}

      <div className={cx("min-h-0 flex-1 overflow-y-auto", bodyClassName)}>
        {isEmpty ? (
          empty
        ) : editing ? (
          <textarea
            ref={taRef}
            className="block h-full min-h-[260px] w-full resize-none bg-surface px-4 py-3 text-[13px] leading-[1.75] text-ink outline-none"
            value={edited ?? ""}
            spellCheck={false}
            onChange={(e) => setEdited(e.target.value)}
          />
        ) : (
          <div className="py-3 pr-4 pl-1 select-text" onDoubleClick={startEdit}>
            {edited !== null ? <PromptLines segs={[{ t: edited, k: "plain" }]} /> : <PromptLines segs={segs} />}
          </div>
        )}
      </div>

      <div className="border-t border-line bg-surface px-4 pt-3 pb-3">
        <CopyButton
          full
          size="lg"
          disabled={isEmpty || current.trim() === ""}
          label={copyLabel}
          getText={() => current}
          toastTitle={toastTitle}
          toastDetail={(n) => `共 ${n} 字 · ${hint ?? "粘贴到 Agent 对话框，回车即可"}`}
          onCopied={onCopied}
        />
        {hint ? <div className="mt-2 text-center text-xs text-ink-3">{hint}</div> : null}
      </div>
    </div>
  );
}
