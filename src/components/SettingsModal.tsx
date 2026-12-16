import React, { useState } from "react";
import { KeyRound, X, Check, Cpu } from "lucide-react";

interface SettingsModalProps {
  isOpen: boolean;
  maskedKey: string;
  onClose: () => void;
  onSaveKey: (newKey: string) => Promise<void>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  maskedKey,
  onClose,
  onSaveKey,
}) => {
  const [newKey, setNewKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKey.trim()) return;
    setSaving(true);
    try {
      await onSaveKey(newKey.trim());
      setNewKey("");
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-indigo-400" />
            <h2 className="text-base font-semibold text-white">
              API Key &amp; Rust Architecture
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
            <p className="text-xs text-slate-400">Active x-api-key (stored in Rust AppState)</p>
            <p className="mt-1 font-mono text-sm text-emerald-400">{maskedKey}</p>
          </div>

          <form onSubmit={handleSave} className="space-y-2.5">
            <label className="block text-xs font-medium text-slate-300">
              Update x-api-key
            </label>
            <div className="flex gap-2">
              <input
                type="password"
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                placeholder="Paste new restful-api.dev key..."
                className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={saving || !newKey.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {saved ? <Check className="h-3.5 w-3.5" /> : null}
                {saved ? "Saved" : saving ? "Saving..." : "Update"}
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4 text-xs leading-relaxed text-slate-300">
            <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-indigo-300">
              <Cpu className="h-3.5 w-3.5" />
              How this app works under the hood
            </div>
            <ul className="list-disc space-y-1 pl-4 text-slate-400">
              <li>
                <strong>Connection Pooling:</strong> Rust keeps one shared{" "}
                <code className="text-slate-200">reqwest::Client</code> in{" "}
                <code className="text-slate-200">tauri::State</code>.
              </li>
              <li>
                <strong>IPC Bridge:</strong> React calls{" "}
                <code className="text-slate-200">invoke()</code>, which routes to{" "}
                <code className="text-slate-200">#[tauri::command]</code> async handlers.
              </li>
              <li>
                <strong>Type-Safe JSON:</strong> <code className="text-slate-200">serde</code>{" "}
                serializes Rust structs and measures real latency in{" "}
                <code className="text-slate-200">ms</code>.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
