"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertIcon, CheckIcon, DocumentIcon, DownloadIcon, PlusIcon, CloseIcon } from "@/components/Icons";
import type { DocumentDTO } from "@/lib/types";

type Option = { id: string; name: string };
type Props = { documents: DocumentDTO[]; employees: Option[]; category: string; role: string; actorId: string };

const CATEGORIES = ["contract", "policy", "performance", "identification", "other"];

export function DocumentsView({ documents, employees, category, role, actorId }: Props) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ownerId: employees[0]?.id ?? actorId, name: "", mimeType: "application/pdf", size: 128000, category: "contract", description: "" });
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [accessLinks, setAccessLinks] = useState<Record<string, { url: string; expiresAt: string }>>({});

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy("upload");
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) { setError(data.error ?? "Could not add document"); return; }
      setNotice("Document record added through the storage adapter.");
      setForm({ ...form, name: "", description: "" });
      setShowForm(false);
      router.refresh();
    } catch { setError("Could not add the document"); }
    finally { setBusy(""); }
  }

  async function grantAccess(id: string) {
    setBusy(id);
    setError("");
    try {
      const response = await fetch(`/api/documents/${id}/access`, { method: "POST" });
      const data = (await response.json()) as { access?: { url: string; expiresAt: string }; error?: string };
      if (!response.ok || !data.access) { setError(data.error ?? "Could not grant access"); return; }
      setAccessLinks((current) => ({ ...current, [id]: { url: data.access!.url, expiresAt: data.access!.expiresAt } }));
    } catch { setError("Could not create a signed link"); }
    finally { setBusy(""); }
  }

  async function remove(id: string) {
    setBusy(id);
    setError("");
    try {
      const response = await fetch(`/api/documents/${id}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) { setError(data.error ?? "Could not remove document"); return; }
      router.refresh();
    } catch { setError("Could not remove the document"); }
    finally { setBusy(""); }
  }

  const field = "w-full rounded-[10px] border border-[#d9ded9] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#1f6b4f] focus:ring-2 focus:ring-[#1f6b4f]/15";

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#1f6b4f]">Records</p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#152a20]">Documents</h1>
          <p className="mt-1 text-sm text-[#6b776f]">Private records behind short-lived signed links. No object bytes are stored.</p>
        </div>
        <button type="button" onClick={() => setShowForm((v) => !v)} className="flex items-center gap-2 rounded-[10px] bg-[#1f6b4f] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#18563f]">
          {showForm ? <CloseIcon className="h-4 w-4" /> : <PlusIcon className="h-4 w-4" />}
          {showForm ? "Close form" : "Add document"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="mb-5 grid gap-4 rounded-2xl border border-[#e2e6e1] bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">
          {role !== "employee" && (
            <label className="text-xs font-medium text-[#5d6b62]">Owner
              <select aria-label="Document owner" value={form.ownerId} onChange={(e) => setForm({ ...form, ownerId: e.target.value })} className={`${field} mt-1`}>
                {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
              </select>
            </label>
          )}
          <label className="text-xs font-medium text-[#5d6b62]">Name
            <input aria-label="Document name" required minLength={2} maxLength={160} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Signed offer letter" className={`${field} mt-1`} />
          </label>
          <label className="text-xs font-medium text-[#5d6b62]">Category
            <select aria-label="Document category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={`${field} mt-1`}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="text-xs font-medium text-[#5d6b62]">MIME type
            <input aria-label="MIME type" required value={form.mimeType} onChange={(e) => setForm({ ...form, mimeType: e.target.value })} className={`${field} mt-1`} />
          </label>
          <label className="text-xs font-medium text-[#5d6b62]">Size (bytes)
            <input aria-label="Document size" type="number" min={0} max={100000000} value={form.size} onChange={(e) => setForm({ ...form, size: Number(e.target.value) })} className={`${field} mt-1`} />
          </label>
          <label className="text-xs font-medium text-[#5d6b62] sm:col-span-2 lg:col-span-3">Description
            <input aria-label="Document description" maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={`${field} mt-1`} />
          </label>
          <div className="sm:col-span-2 lg:col-span-3">
            <button type="submit" disabled={Boolean(busy)} className="rounded-[10px] bg-[#163b2e] px-5 py-2 text-[13px] font-semibold text-white disabled:opacity-60">{busy === "upload" ? "Adding…" : "Add document"}</button>
          </div>
        </form>
      )}

      {error && <p role="alert" className="mb-4 flex items-center gap-2 rounded-[10px] bg-[#fff3ee] px-3 py-2.5 text-[13px] text-[#9c3d1e]"><AlertIcon className="h-4 w-4" />{error}</p>}
      {notice && <p className="mb-4 flex items-center gap-2 rounded-[10px] bg-[#e7f3eb] px-3 py-2.5 text-[13px] font-medium text-[#1f6b4f]"><CheckIcon className="h-4 w-4" />{notice}</p>}

      <div className="mb-4 flex flex-wrap gap-2">
        {["", ...CATEGORIES].map((c) => (
          <Link key={c || "all"} href={c ? `/documents?category=${c}` : "/documents"} className={`rounded-full px-3 py-1.5 text-[12px] font-medium ${category === c ? "bg-[#1f6b4f] text-white" : "border border-[#d9ded9] bg-white text-[#5d6b62] hover:bg-[#eef1ed]"}`}>
            {c ? c.replace("_", " ") : "All files"}
          </Link>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#e2e6e1] bg-white">
        {documents.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#eef4f0] text-[#1f6b4f]"><DocumentIcon /></span>
            <p className="text-sm font-semibold text-[#1c2620]">No documents in this view</p>
            <p className="mt-1 max-w-sm text-[13px] text-[#6b776f]">Upload a record to create a private, signed-access entry for the employee.</p>
          </div>
        ) : (
          <ul className="divide-y divide-[#edf0ec]">
            {documents.map((doc) => {
              const link = accessLinks[doc.id];
              return (
                <li key={doc.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#eef4f0] text-[#1f6b4f]"><DocumentIcon className="h-[18px] w-[18px]" /></span>
                    <div className="min-w-[160px] flex-1">
                      <p className="text-[13px] font-semibold text-[#152a20]">{doc.name}</p>
                      <p className="text-[11px] text-[#7b877e]">{doc.ownerName} · {doc.category} · {(doc.size / 1024).toFixed(0)} KB</p>
                    </div>
                    <button type="button" disabled={Boolean(busy)} onClick={() => grantAccess(doc.id)} className="flex items-center gap-1.5 rounded-[8px] border border-[#cbd8cf] px-3 py-1.5 text-[12px] font-semibold text-[#1f6b4f] hover:bg-[#eef4f0] disabled:opacity-50"><DownloadIcon className="h-3.5 w-3.5" /> Signed link</button>
                    {(doc.ownerId === actorId || role === "admin") && (
                      <button type="button" disabled={Boolean(busy)} onClick={() => remove(doc.id)} aria-label={`Remove ${doc.name}`} className="rounded-[8px] p-2 text-[#9c3d1e] hover:bg-[#fff3ee] disabled:opacity-50"><CloseIcon className="h-4 w-4" /></button>
                    )}
                  </div>
                  {link && (
                    <div className="mt-3 rounded-[10px] bg-[#f6f8f5] p-3 text-[11px] text-[#5d6b62]">
                      <p className="break-all">
                        <a href={link.url} target="_blank" rel="noreferrer" className="font-medium text-[#1f6b4f] underline">{link.url}</a>
                      </p>
                      <p>Expires {new Date(link.expiresAt).toLocaleString()}</p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
