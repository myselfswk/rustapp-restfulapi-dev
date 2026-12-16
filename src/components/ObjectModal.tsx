import React, { useState, useEffect } from "react";
import { X, Plus, Trash2, Code2, ListFilter } from "lucide-react";
import type { ApiObject, ObjectPayload } from "../types";

interface ObjectModalProps {
  isOpen: boolean;
  mode: "create" | "put" | "patch";
  initialObject?: ApiObject | null;
  collectionName?: string | null;
  onClose: () => void;
  onSubmit: (payload: ObjectPayload, targetCollection?: string | null) => Promise<void>;
}

interface KeyValueRow {
  key: string;
  value: string;
}

function parseSmartValue(raw: string): unknown {
  const trimmed = raw.trim();
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (trimmed === "null") return null;
  if (trimmed !== "" && !Number.isNaN(Number(trimmed))) {
    return Number(trimmed);
  }
  return raw;
}

export const ObjectModal: React.FC<ObjectModalProps> = ({
  isOpen,
  mode,
  initialObject,
  collectionName,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState("");
  const [targetCollection, setTargetCollection] = useState("");
  const [tab, setTab] = useState<"form" | "json">("form");
  const [rows, setRows] = useState<KeyValueRow[]>([{ key: "color", value: "Midnight" }]);
  const [rawJson, setRawJson] = useState("{}");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setTargetCollection(collectionName ?? "");

    if (initialObject && mode !== "create") {
      setName(initialObject.name ?? "");
      const dataObj = initialObject.data ?? {};
      const entries = Object.entries(dataObj).map(([k, v]) => ({
        key: k,
        value: typeof v === "string" ? v : JSON.stringify(v),
      }));
      setRows(entries.length > 0 ? entries : [{ key: "", value: "" }]);
      setRawJson(
        JSON.stringify(
          { name: initialObject.name ?? "", data: initialObject.data ?? {} },
          null,
          2
        )
      );
    } else {
      setName("");
      setRows([
        { key: "price", value: "499.99" },
        { key: "color", value: "Indigo" },
      ]);
      setRawJson(
        JSON.stringify(
          {
            name: "Sample Device",
            data: { price: 499.99, color: "Indigo" },
          },
          null,
          2
        )
      );
    }
  }, [isOpen, mode, initialObject, collectionName]);

  if (!isOpen) return null;

  const title =
    mode === "create"
      ? "Create New Object (POST)"
      : mode === "put"
      ? `Replace Object #${initialObject?.id} (PUT)`
      : `Partial Update #${initialObject?.id} (PATCH)`;

  const handleAddRow = () => setRows([...rows, { key: "", value: "" }]);

  const handleRemoveRow = (idx: number) => {
    setRows(rows.filter((_, i) => i !== idx));
  };

  const handleRowChange = (idx: number, field: "key" | "value", val: string) => {
    setRows(rows.map((r, i) => (i === idx ? { ...r, [field]: val } : r)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    let payload: ObjectPayload;

    if (tab === "json") {
      try {
        const parsed = JSON.parse(rawJson);
        if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
          setError("JSON payload must be an object.");
          return;
        }
        payload = parsed as ObjectPayload;
      } catch (err) {
        setError(`Invalid JSON: ${(err as Error).message}`);
        return;
      }
    } else {
      if (mode !== "patch" && !name.trim()) {
        setError("Object name is required.");
        return;
      }
      const dataObj: Record<string, unknown> = {};
      for (const row of rows) {
        const k = row.key.trim();
        if (k) {
          dataObj[k] = parseSmartValue(row.value);
        }
      }
      payload = {
        ...(name.trim() ? { name: name.trim() } : {}),
        data: Object.keys(dataObj).length > 0 ? dataObj : null,
      };
    }

    setSubmitting(true);
    try {
      const col = targetCollection.trim() || null;
      await onSubmit(payload, col);
      onClose();
    } catch (err) {
      const msg =
        typeof err === "object" && err !== null && "message" in err
          ? String((err as { message: unknown }).message)
          : String(err);
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <h2 className="text-base font-semibold text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {mode === "create" && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Target Collection (optional — leave empty for public{" "}
                <code className="text-indigo-400">/objects</code>)
              </label>
              <input
                type="text"
                value={targetCollection}
                onChange={(e) => setTargetCollection(e.target.value)}
                placeholder="e.g. devices (auto-created with x-api-key)"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}

          <div className="flex gap-2 rounded-lg bg-slate-950 p-1">
            <button
              type="button"
              onClick={() => setTab("form")}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition ${
                tab === "form"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <ListFilter className="h-3.5 w-3.5" />
              Structured Form
            </button>
            <button
              type="button"
              onClick={() => setTab("json")}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition ${
                tab === "json"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              Raw JSON
            </button>
          </div>

          {tab === "form" ? (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Apple MacBook Pro 16"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-400">
                    Data Properties (numbers &amp; booleans auto-typed)
                  </label>
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add field
                  </button>
                </div>

                <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
                  {rows.map((row, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={row.key}
                        onChange={(e) => handleRowChange(idx, "key", e.target.value)}
                        placeholder="key (e.g. price)"
                        className="w-2/5 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={row.value}
                        onChange={(e) => handleRowChange(idx, "value", e.target.value)}
                        placeholder="value (e.g. 1849.99)"
                        className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(idx)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">
                JSON Body
              </label>
              <textarea
                rows={8}
                value={rawJson}
                onChange={(e) => setRawJson(e.target.value)}
                spellCheck={false}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-emerald-300 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {submitting ? "Sending..." : "Send Request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
