"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertIcon, CheckIcon, CloseIcon } from "@/components/Icons";

export function RequestActions({ id, canReview, canCancel }: { id: string; canReview: boolean; canCancel: boolean }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function act(action: "approve" | "reject" | "cancel") {
    setBusy(action);
    setError("");
    try {
      const response = await fetch(`/api/leave/requests/${id}/${action === "cancel" ? "cancel" : "review"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action === "cancel" ? {} : { decision: action, note }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) { setError(data.error ?? "Action failed"); return; }
      setNote("");
      router.refresh();
    } catch {
      setError("Could not complete that action");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="rounded-2xl border border-[#e2e6e1] bg-white p-5">
      <h2 className="text-[14px] font-semibold text-[#152a20]">Decision</h2>
      {canReview ? (
        <>
          <label htmlFor="note" className="mt-3 block text-xs font-medium text-[#5d6b62]">Note (optional)</label>
          <textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={1000} className="mt-1 w-full rounded-[10px] border border-[#d9ded9] px-3 py-2 text-[13px] outline-none focus:border-[#1f6b4f] focus:ring-2 focus:ring-[#1f6b4f]/15" placeholder="Add context for the employee…" />
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={Boolean(busy)} onClick={() => act("approve")} className="flex items-center gap-1.5 rounded-[10px] bg-[#1f6b4f] px-4 py-2 text-[13px] font-semibold text-white disabled:opacity-60"><CheckIcon className="h-4 w-4" />Approve</button>
            <button type="button" disabled={Boolean(busy)} onClick={() => act("reject")} className="flex items-center gap-1.5 rounded-[10px] border border-[#dfc4ba] px-4 py-2 text-[13px] font-semibold text-[#9c3d1e] disabled:opacity-60"><CloseIcon className="h-4 w-4" />Reject</button>
          </div>
        </>
      ) : canCancel ? (
        <button type="button" disabled={Boolean(busy)} onClick={() => act("cancel")} className="mt-3 rounded-[10px] border border-[#d9ded9] px-4 py-2 text-[13px] font-semibold text-[#5d6b62] disabled:opacity-60">Cancel this request</button>
      ) : (
        <p className="mt-2 text-[13px] text-[#6b776f]">No further actions are available for this request.</p>
      )}
      {error && <p role="alert" className="mt-3 flex items-center gap-2 text-[13px] text-[#9c3d1e]"><AlertIcon className="h-4 w-4" />{error}</p>}
    </div>
  );
}
