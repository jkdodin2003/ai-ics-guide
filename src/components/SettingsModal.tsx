import { CircleCheckBig, Database, Download, FolderOpen, RefreshCw, RotateCcw, TriangleAlert, CircleDashed } from "lucide-react";
import { useState } from "react";
import { exportCatalogJson } from "../lib/catalog";
import { useCatalogCtx } from "../lib/context";
import { isTauri, openFolder, saveJsonFile } from "../lib/platform";
import { toast, useStore } from "../lib/store";
import { Modal } from "./ui";

export function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, reload, loading } = useCatalogCtx();
  const resetProgress = useStore((s) => s.resetProgress);
  const [confirmReset, setConfirmReset] = useState(false);
  const c = state.catalog;
  const native = isTauri();

  const doExport = async () => {
    try {
      const res = await saveJsonFile("catalog.json", exportCatalogJson(c));
      if (res === "saved") toast({ kind: "success", title: "已导出 catalog.json", detail: "修改后放回程序同目录，点「重新加载配置」即可生效" });
      if (res === "downloaded") toast({ kind: "success", title: "已下载 catalog.json" });
    } catch (e) {
      toast({ kind: "error", title: "导出失败", detail: String(e) });
    }
  };

  return (
    <>
      <Modal
        open={open && !confirmReset}
        onClose={onClose}
        title="配置与数据"
        icon={<Database size={17} className="text-pri-ink" />}
        width={620}
      >
        <section>
          <div className="mb-2 text-sm font-semibold text-ink-2">清单数据来源</div>
          <div className="overflow-hidden rounded-[10px] border border-line">
            <Row
              icon={<CircleCheckBig size={15} style={{ color: "var(--ok)" }} />}
              title={`内置默认清单 v${state.builtinVersion}`}
              detail={`Agent ${c.agents.length} 款 · 仓库 ${c.resources.length} 个 · 场景 ${c.scenarios.length} 个（当前生效）`}
            />
            {state.reports.map((r) => (
              <Row
                key={r.source}
                icon={
                  r.status === "merged" ? (
                    <CircleCheckBig size={15} style={{ color: "var(--ok)" }} />
                  ) : r.status === "error" ? (
                    <TriangleAlert size={15} style={{ color: "var(--err)" }} />
                  ) : (
                    <CircleDashed size={15} className="text-ink-4" />
                  )
                }
                title={r.label}
                detail={
                  r.status === "merged"
                    ? `已合并：新增 ${r.added} · 覆盖 ${r.updated}${r.hidden ? ` · 隐藏 ${r.hidden}` : ""}`
                    : r.status === "error"
                      ? r.message
                      : "未发现（可选）"
                }
                warnings={r.warnings}
                error={r.status === "error"}
              />
            ))}
            {!native ? (
              <Row icon={<CircleDashed size={15} className="text-ink-4" />} title="外置 catalog.json" detail="网页预览模式下不读取本机文件" />
            ) : null}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn btn-secondary btn-sm" disabled={loading} onClick={() => void reload({ announce: true })}>
              <RefreshCw size={13} className={loading ? "animate-spin" : undefined} /> 重新加载配置
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => void doExport()}>
              <Download size={13} /> 导出当前清单为 catalog.json
            </button>
            {native ? (
              <button className="btn btn-ghost btn-sm" onClick={() => void openFolder("exe_dir")}>
                <FolderOpen size={13} /> 打开程序所在文件夹
              </button>
            ) : null}
          </div>

          <div className="mt-3 rounded-[10px] bg-surface-2 px-3.5 py-3 text-sm leading-relaxed text-ink-3">
            <b className="text-ink-2">怎么追加新仓库？</b> 导出一份 <span className="code-inline">catalog.json</span>
            ，按需修改后放在<b className="text-ink-2">程序同目录</b>（或用户数据目录），点「重新加载配置」即可。按{" "}
            <span className="code-inline">id</span> 匹配：已有 id 覆盖对应字段，新 id 追加为新条目；想隐藏某条可写{" "}
            <span className="code-inline">"hidden": true</span>。文件写错时软件会自动回退到内置清单，不会白屏。
          </div>
        </section>

        <section className="mt-6">
          <div className="mb-2 text-sm font-semibold text-ink-2">学习进度</div>
          <div className="flex items-center justify-between gap-4 rounded-[10px] border border-line px-4 py-3">
            <div className="text-sm text-ink-3">
              清空 Agent 已装、仓库已部署、SOP 打卡、待部署清单与填写内容（主题设置会保留）。进度只保存在本机。
            </div>
            <button className="btn btn-danger btn-sm shrink-0" onClick={() => setConfirmReset(true)}>
              <RotateCcw size={13} /> 重置进度
            </button>
          </div>
        </section>
      </Modal>

      <Modal
        open={open && confirmReset}
        onClose={() => setConfirmReset(false)}
        title="确定重置全部进度吗？"
        icon={<TriangleAlert size={17} style={{ color: "var(--err)" }} />}
        width={440}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setConfirmReset(false)}>
              取消
            </button>
            <button
              className="btn btn-danger"
              onClick={() => {
                resetProgress();
                setConfirmReset(false);
                onClose();
                toast({ kind: "info", title: "进度已重置", detail: "从头再来一遍吧" });
              }}
            >
              确定重置
            </button>
          </>
        }
      >
        <p className="text-base text-ink-2">
          所有打卡记录、待部署清单和你填写的项目信息都会被清空，此操作无法撤销。
        </p>
      </Modal>
    </>
  );
}

function Row({
  icon,
  title,
  detail,
  warnings,
  error,
}: {
  icon: React.ReactNode;
  title: string;
  detail?: string;
  warnings?: string[];
  error?: boolean;
}) {
  return (
    <div className="flex items-start gap-3 border-b border-line px-3.5 py-2.5 last:border-b-0" style={error ? { background: "var(--err-soft)" } : undefined}>
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="text-base font-semibold text-ink">{title}</div>
        {detail ? <div className="text-sm text-ink-3">{detail}</div> : null}
        {warnings && warnings.length ? (
          <ul className="mt-1 list-disc pl-4 text-xs text-ink-3">
            {warnings.slice(0, 6).map((w, i) => (
              <li key={i}>{w}</li>
            ))}
            {warnings.length > 6 ? <li>…… 另有 {warnings.length - 6} 条提示</li> : null}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
