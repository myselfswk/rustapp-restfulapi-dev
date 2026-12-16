import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Database,
  Globe,
  RefreshCw,
  Plus,
  Search,
  Trash2,
  Pencil,
  Copy,
  Check,
  KeyRound,
  PanelLeftClose,
  PanelLeftOpen,
  AlertTriangle,
  Activity,
  FolderPlus,
} from "lucide-react";
import { api } from "./api";
import type {
  ApiObject,
  ApiTelemetry,
  AppError,
  CollectionSummary,
  ObjectPayload,
} from "./types";
import { ObjectModal } from "./components/ObjectModal";
import { SettingsModal } from "./components/SettingsModal";

type SourceMode =
  | { kind: "public" }
  | { kind: "collection"; name: string };

interface LastRequestInfo {
  method: string;
  url: string;
  status: number;
  elapsedMs?: number;
  ok: boolean;
}

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [source, setSource] = useState<SourceMode>({ kind: "public" });
  const [collections, setCollections] = useState<CollectionSummary[]>([]);
  const [objects, setObjects] = useState<ApiObject[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [simulateStatus, setSimulateStatus] = useState<number | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const [lastReq, setLastReq] = useState<LastRequestInfo | null>(null);
  const [copied, setCopied] = useState(false);

  const [maskedKey, setMaskedKey] = useState("••••••••");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [modalState, setModalState] = useState<{
    open: boolean;
    mode: "create" | "put" | "patch";
    target?: ApiObject | null;
  }>({ open: false, mode: "create" });

  const activeCollection = source.kind === "collection" ? source.name : null;

  const recordTelemetry = <T,>(res: ApiTelemetry<T>) => {
    setLastReq({
      method: res.method,
      url: res.url,
      status: res.status,
      elapsedMs: res.elapsedMs,
      ok: res.status >= 200 && res.status < 300,
    });
  };

  const handleApiError = (err: unknown) => {
    if (typeof err === "object" && err !== null && "message" in err) {
      const appErr = err as AppError;
      setError(appErr);
      setLastReq({
        method: "ERR",
        url: appErr.url ?? "https://api.restful-api.dev",
        status: appErr.status ?? 0,
        ok: false,
      });
    } else {
      setError({ kind: "unknown", message: String(err) });
    }
  };

  const loadCollections = useCallback(async () => {
    try {
      const res = await api.listCollections();
      setCollections(res.data);
    } catch {
      // Non-fatal on startup if offline or key invalid
    }
  }, []);

  const loadObjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listObjects(activeCollection, simulateStatus);
      setObjects(res.data);
      recordTelemetry(res);
      setSelectedId((prev) =>
        res.data.some((o) => o.id === prev) ? prev : res.data[0]?.id ?? null
      );
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoading(false);
    }
  }, [activeCollection, simulateStatus]);

  useEffect(() => {
    api.getApiKeyMasked().then(setMaskedKey).catch(() => {});
    loadCollections();
  }, [loadCollections]);

  useEffect(() => {
    loadObjects();
  }, [loadObjects]);

  const filteredObjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return objects;
    return objects.filter(
      (obj) =>
        obj.id.toLowerCase().includes(q) ||
        (obj.name ?? "").toLowerCase().includes(q) ||
        JSON.stringify(obj.data ?? {}).toLowerCase().includes(q)
    );
  }, [objects, search]);

  const selectedObject = useMemo(
    () => objects.find((o) => o.id === selectedId) ?? null,
    [objects, selectedId]
  );

  const handleModalSubmit = async (
    payload: ObjectPayload,
    targetCollection?: string | null
  ) => {
    if (modalState.mode === "create") {
      const res = await api.createObject(payload, targetCollection, simulateStatus);
      recordTelemetry(res);
      if (targetCollection) {
        await loadCollections();
        setSource({ kind: "collection", name: targetCollection });
      } else {
        await loadObjects();
      }
      setSelectedId(res.data.id);
    } else if (modalState.mode === "put" && modalState.target) {
      const res = await api.updateObject(
        modalState.target.id,
        payload,
        activeCollection,
        simulateStatus
      );
      recordTelemetry(res);
      await loadObjects();
      setSelectedId(res.data.id);
    } else if (modalState.mode === "patch" && modalState.target) {
      const res = await api.patchObject(
        modalState.target.id,
        payload,
        activeCollection,
        simulateStatus
      );
      recordTelemetry(res);
      await loadObjects();
      setSelectedId(res.data.id);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      const res = await api.deleteObject(id, activeCollection, simulateStatus);
      recordTelemetry(res);
      await loadObjects();
      if (activeCollection) {
        await loadCollections();
      }
    } catch (err) {
      handleApiError(err);
    }
  };

  const handleCopyJson = () => {
    if (!selectedObject) return;
    navigator.clipboard.writeText(JSON.stringify(selectedObject, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-950 text-slate-100">
      {/* Main Body */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Sidebar */}
        {sidebarOpen && (
          <aside className="flex w-64 shrink-0 flex-col border-r border-slate-800/80 bg-slate-900/70">
            <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 font-bold text-white shadow-sm">
                  R
                </div>
                <div>
                  <h1 className="text-sm font-semibold leading-tight text-white">
                    RESTful Explorer
                  </h1>
                  <p className="text-[11px] text-slate-400">Rust + Tauri v2</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                title="Collapse sidebar"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-3">
              {/* Public Sandbox */}
              <div>
                <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Public Sandbox
                </p>
                <button
                  type="button"
                  onClick={() => setSource({ kind: "public" })}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition ${
                    source.kind === "public"
                      ? "bg-indigo-600/20 font-medium text-indigo-300 ring-1 ring-indigo-500/40"
                      : "text-slate-300 hover:bg-slate-800/70"
                  }`}
                >
                  <Globe className="h-4 w-4 shrink-0" />
                  <span className="truncate">/objects</span>
                </button>
              </div>

              {/* Authenticated Collections */}
              <div>
                <div className="mb-1.5 flex items-center justify-between px-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    My Collections
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setModalState({ open: true, mode: "create", target: null })
                    }
                    title="Create object in a new collection"
                    className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-indigo-400"
                  >
                    <FolderPlus className="h-3.5 w-3.5" />
                  </button>
                </div>

                {collections.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-800 p-3 text-xs text-slate-500">
                    No collections yet under your API key. Click{" "}
                    <strong className="text-slate-300">+ New Object</strong> and
                    enter a collection name to create one.
                  </div>
                ) : (
                  <div className="space-y-1">
                    {collections.map((col) => {
                      const active =
                        source.kind === "collection" &&
                        source.name === col.collectionName;
                      return (
                        <button
                          key={col.collectionName}
                          type="button"
                          onClick={() =>
                            setSource({
                              kind: "collection",
                              name: col.collectionName,
                            })
                          }
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition ${
                            active
                              ? "bg-indigo-600/20 font-medium text-indigo-300 ring-1 ring-indigo-500/40"
                              : "text-slate-300 hover:bg-slate-800/70"
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <Database className="h-4 w-4 shrink-0" />
                            <span className="truncate">{col.collectionName}</span>
                          </span>
                          {col.objectCount != null && (
                            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400">
                              {col.objectCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-slate-800/80 p-3">
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="flex w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs text-slate-300 hover:border-slate-700 hover:bg-slate-800/60"
              >
                <span className="flex items-center gap-2">
                  <KeyRound className="h-3.5 w-3.5 text-indigo-400" />
                  <span>API Key</span>
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  {maskedKey}
                </span>
              </button>
            </div>
          </aside>
        )}

        {/* Main Workspace */}
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {/* Top Toolbar */}
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-slate-900/40 px-4 py-3">
            <div className="flex items-center gap-2.5">
              {!sidebarOpen && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  title="Expand sidebar"
                  className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <PanelLeftOpen className="h-4 w-4" />
                </button>
              )}
              <div>
                <h2 className="text-sm font-semibold text-white">
                  {activeCollection
                    ? `Collection: ${activeCollection}`
                    : "Public Objects Sandbox"}
                </h2>
                <p className="font-mono text-[11px] text-slate-400">
                  {activeCollection
                    ? `/collections/${activeCollection}/objects (x-api-key)`
                    : "/objects"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter objects..."
                  className="w-44 rounded-lg border border-slate-800 bg-slate-950 py-1.5 pl-8 pr-3 text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none sm:w-56"
                />
              </div>

              <select
                value={simulateStatus ?? ""}
                onChange={(e) =>
                  setSimulateStatus(e.target.value ? Number(e.target.value) : null)
                }
                title="Simulate HTTP status code via ?status="
                className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-300 focus:border-indigo-500 focus:outline-none"
              >
                <option value="">Status: Normal</option>
                <option value="401">Simulate 401</option>
                <option value="404">Simulate 404</option>
                <option value="500">Simulate 500</option>
              </select>

              <button
                type="button"
                onClick={loadObjects}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                />
                Refresh
              </button>

              <button
                type="button"
                onClick={() =>
                  setModalState({ open: true, mode: "create", target: null })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
              >
                <Plus className="h-3.5 w-3.5" />
                New Object
              </button>
            </div>
          </header>

          {/* Error Banner */}
          {error && (
            <div className="flex items-center justify-between gap-3 border-b border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>
                  <strong className="uppercase">{error.kind}</strong>
                  {error.status ? ` (${error.status})` : ""}: {error.message}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setError(null)}
                className="text-rose-300 underline hover:text-white"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Master-Detail Split */}
          <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
            {/* Object List */}
            <section className="flex min-h-0 flex-col overflow-y-auto border-b border-slate-800/80 p-4 lg:col-span-7 lg:border-b-0 lg:border-r">
              {loading && objects.length === 0 ? (
                <div className="flex flex-1 items-center justify-center text-sm text-slate-500">
                  Fetching data via Rust reqwest...
                </div>
              ) : filteredObjects.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center text-sm text-slate-500">
                  <p>No objects found.</p>
                  <button
                    type="button"
                    onClick={() =>
                      setModalState({ open: true, mode: "create", target: null })
                    }
                    className="text-xs text-indigo-400 hover:underline"
                  >
                    Create your first object
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {filteredObjects.map((obj) => {
                    const selected = obj.id === selectedId;
                    const entries = obj.data ? Object.entries(obj.data).slice(0, 3) : [];
                    return (
                      <div
                        key={obj.id}
                        onClick={() => setSelectedId(obj.id)}
                        className={`group cursor-pointer rounded-xl border p-3.5 transition ${
                          selected
                            ? "border-indigo-500/60 bg-indigo-500/10 shadow-sm"
                            : "border-slate-800/90 bg-slate-900/50 hover:border-slate-700 hover:bg-slate-900"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="inline-block rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                              ID: {obj.id}
                            </span>
                            <h3 className="mt-1 truncate text-sm font-medium text-white">
                              {obj.name || "(unnamed)"}
                            </h3>
                          </div>
                        </div>

                        {entries.length > 0 ? (
                          <div className="mt-2.5 space-y-1 border-t border-slate-800/70 pt-2">
                            {entries.map(([k, v]) => (
                              <div
                                key={k}
                                className="flex items-center justify-between gap-2 text-xs"
                              >
                                <span className="truncate text-slate-400">{k}</span>
                                <span className="truncate font-mono text-slate-200">
                                  {String(v)}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-2.5 text-[11px] italic text-slate-500">
                            data: null
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Detail & JSON Inspector */}
            <section className="flex min-h-0 flex-col overflow-y-auto bg-slate-900/30 p-4 lg:col-span-5">
              {selectedObject ? (
                <div className="flex flex-1 flex-col space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-3">
                    <div>
                      <span className="font-mono text-xs text-indigo-400">
                        #{selectedObject.id}
                      </span>
                      <h3 className="text-base font-semibold text-white">
                        {selectedObject.name || "(unnamed)"}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setModalState({
                            open: true,
                            mode: "patch",
                            target: selectedObject,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
                      >
                        <Pencil className="h-3 w-3" />
                        PATCH
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setModalState({
                            open: true,
                            mode: "put",
                            target: selectedObject,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
                      >
                        PUT
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(selectedObject.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-300 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  {/* Structured Data Table */}
                  <div>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Parsed Fields
                    </h4>
                    {selectedObject.data &&
                    Object.keys(selectedObject.data).length > 0 ? (
                      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/60">
                        <table className="w-full text-left text-xs">
                          <tbody className="divide-y divide-slate-800/80">
                            {Object.entries(selectedObject.data).map(([k, v]) => (
                              <tr key={k}>
                                <td className="px-3 py-2 font-medium text-slate-400">
                                  {k}
                                </td>
                                <td className="px-3 py-2 font-mono text-slate-100">
                                  {typeof v === "object"
                                    ? JSON.stringify(v)
                                    : String(v)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="rounded-xl border border-slate-800 bg-slate-950/40 p-3 text-xs italic text-slate-500">
                        No nested data fields on this object.
                      </p>
                    )}
                  </div>

                  {/* Raw JSON Response */}
                  <div className="flex min-h-0 flex-1 flex-col">
                    <div className="mb-2 flex items-center justify-between">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        JSON Response
                      </h4>
                      <button
                        type="button"
                        onClick={handleCopyJson}
                        className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                      >
                        {copied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copied ? "Copied" : "Copy"}
                      </button>
                    </div>
                    <pre className="flex-1 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-emerald-300">
                      {JSON.stringify(selectedObject, null, 2)}
                    </pre>
                  </div>
                </div>
              ) : (
                <div className="flex flex-1 items-center justify-center text-xs text-slate-500">
                  Select an object to inspect its fields and JSON response.
                </div>
              )}
            </section>
          </div>
        </main>
      </div>

      {/* Telemetry Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 bg-slate-900/90 px-4 py-2 text-[11px] text-slate-400">
        <div className="flex items-center gap-2.5 truncate">
          <Activity className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
          {lastReq ? (
            <>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono font-semibold text-slate-200">
                {lastReq.method}
              </span>
              <span className="truncate font-mono text-slate-300">
                {lastReq.url}
              </span>
            </>
          ) : (
            <span>Ready</span>
          )}
        </div>

        {lastReq && (
          <div className="flex items-center gap-3">
            <span
              className={`rounded-full px-2 py-0.5 font-mono font-medium ${
                lastReq.ok
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-rose-500/15 text-rose-300"
              }`}
            >
              HTTP {lastReq.status || "ERR"}
            </span>
            {lastReq.elapsedMs !== undefined && (
              <span className="font-mono text-slate-300">
                {lastReq.elapsedMs} ms
              </span>
            )}
          </div>
        )}
      </footer>

      <ObjectModal
        isOpen={modalState.open}
        mode={modalState.mode}
        initialObject={modalState.target}
        collectionName={activeCollection}
        onClose={() => setModalState({ open: false, mode: "create" })}
        onSubmit={handleModalSubmit}
      />

      <SettingsModal
        isOpen={settingsOpen}
        maskedKey={maskedKey}
        onClose={() => setSettingsOpen(false)}
        onSaveKey={async (key) => {
          const masked = await api.setApiKey(key);
          setMaskedKey(masked);
          await loadCollections();
        }}
      />
    </div>
  );
}
