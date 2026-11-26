"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertIcon, CalendarIcon, CheckIcon, ClockIcon, CloseIcon, PlusIcon } from "@/components/Icons";
import type { LeaveBalanceDTO, LeaveRequestDTO } from "@/lib/types";
import type { LeaveType } from "@/lib/constants";

type Props = {
  balances: LeaveBalanceDTO[];
  requests: LeaveRequestDTO[];
  actorId: string;
  role: string;
  scope: string;
};

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-[#fff4e2] text-[#8a5a13]",
  approved: "bg-[#e7f3eb] text-[#1f6b4f]",
  rejected: "bg-[#fff0ec] text-[#9c3d1e]",
  cancelled: "bg-[#f0f1ef] text-[#7b877e]",
};

export function TimeOffView({ balances, requests, actorId, role, scope }: Props) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ type: "vacation" as LeaveType, startDate: "", endDate: "", reason: "", idempotencyKey: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/leave/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          ...(form.idempotencyKey.trim() ? { idempotencyKey: form.idempotencyKey.trim() } : {}),
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) { setError(data.error ?? "Could not submit request"); return; }
      setNotice("Request submitted for review.");
      setForm({ type: "vacation", startDate: "", endDate: "", reason: "", idempotencyKey: "" });
      setShowForm(false);
      router.refresh();
    } catch {
      setError("Could not submit the request");
    } finally {
      setBusy(false);
    }
  }

  async function act(id: string, action: "approve" | "reject" | "cancel") {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/leave/requests/${id}/${action === "cancel" ? "cancel" : "review"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: action === "cancel" ? "{}" : JSON.stringify({ decision: action, note: "" }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) { setError(data.error ?? "Action failed"); return; }
      setNotice(`Request ${action === "reject" ? "rejected" : action === "approve" ? "approved" : "cancelled"}.`);
      router.refresh();
    } catch {
      setError("Could not complete that action");
    } finally {
      setBusyId("");
    }
  }

  const field = "w-full rounded-[10px] border border-[#d9ded9] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#1f6b4f] focus:ring-2 focus:ring-[#1f6b4f]/15";

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#1f6b4f]">Time away</p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#152a20]">Time off</h1>
          <p className="mt-1 text-sm text-[#6b776f]">Balances update atomically when a request is approved or cancelled.</p>
        </div>
        <button type="button" onClick={() => setShowForm((v) => !v)} className="flex items-center gap-2 rounded-[10px] bg-[#1f6b4f] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#18563f]">
          {showForm ? <CloseIcon className="h-4 w-4" /> : <PlusIcon className="h-4 w-4" />}
          {showForm ? "Close form" : "New request"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="mb-5 grid gap-4 rounded-2xl border border-[#e2e6e1] bg-white p-5 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-xs font-medium text-[#5d6b62]">Leave type
            <select aria-label="Leave type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as LeaveType })} className={`${field} mt-1`}>
              <option value="vacation">Vacation</option><option value="sick">Sick</option><option value="personal">Personal</option>
            </select>
          </label>
          <label className="text-xs font-medium text-[#5d6b62]">Start date
            <input aria-label="Start date" type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className={`${field} mt-1`} />
          </label>
          <label className="text-xs font-medium text-[#5d6b62]">End date
            <input aria-label="End date" type="date" required value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className={`${field} mt-1`} />
          </label>
          <label className="text-xs font-medium text-[#5d6b62] sm:col-span-2 lg:col-span-1">Reason
            <input aria-label="Reason" required minLength={5} maxLength={1000} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Briefly explain" className={`${field} mt-1`} />
          </label>
          <label className="text-xs font-medium text-[#5d6b62] lg:col-span-1">Idempotency key (optional)
            <input aria-label="Idempotency key" maxLength={120} value={form.idempotencyKey} onChange={(e) => setForm({ ...form, idempotencyKey: e.target.value })} placeholder="e.g. trip-2026" className={`${field} mt-1`} />
          </label>
          <div className="flex items-end sm:col-span-2 lg:col-span-5">
            <button type="submit" disabled={busy} className="rounded-[10px] bg-[#163b2e] px-5 py-2 text-[13px] font-semibold text-white disabled:opacity-60">{busy ? "Submitting…" : "Submit request"}</button>
          </div>
        </form>
      )}

      {error && <p role="alert" className="mb-4 flex items-center gap-2 rounded-[10px] bg-[#fff3ee] px-3 py-2.5 text-[13px] text-[#9c3d1e]"><AlertIcon className="h-4 w-4" />{error}</p>}
      {notice && <p className="mb-4 flex items-center gap-2 rounded-[10px] bg-[#e7f3eb] px-3 py-2.5 text-[13px] font-medium text-[#1f6b4f]"><CheckIcon className="h-4 w-4" />{notice}</p>}

      <div className="grid gap-4 md:grid-cols-3">
        {balances.length === 0 && <p className="rounded-2xl border border-[#e2e6e1] bg-white p-6 text-sm text-[#6b776f]">No balances have been allocated yet.</p>}
        {balances.map((balance) => {
          const pct = balance.allocated ? Math.round((balance.remaining / balance.allocated) * 100) : 0;
          return (
            <div key={balance.id} className="rounded-2xl border border-[#e2e6e1] bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-[13px] font-semibold capitalize text-[#33443a]">{balance.type}</h2>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${balance.remaining === 0 ? "bg-[#fff0ec] text-[#9c3d1e]" : "bg-[#eef4f0] text-[#1f6b4f]"}`}>{pct}% left</span>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-[#152a20]">{balance.remaining}<span className="ml-1 text-sm font-normal text-[#8b968e]">/ {balance.allocated} days</span></p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#edf0ec]"><div className={`h-full rounded-full ${balance.remaining === 0 ? "bg-[#c05a37]" : "bg-[#1f6b4f]"}`} style={{ width: `${pct}%` }} /></div>
              <p className="mt-2 flex items-center gap-1 text-[11px] text-[#8b968e]"><ClockIcon className="h-3.5 w-3.5" />{balance.used} days used</p>
            </div>
          );
        })}
      </div>

      <div className="mt-6 rounded-2xl border border-[#e2e6e1] bg-white">
        <div className="flex items-center gap-2 border-b border-[#edf0ec] px-5 py-4">
          <CalendarIcon className="h-4 w-4 text-[#1f6b4f]" />
          <h2 className="text-[14px] font-semibold text-[#152a20]">Requests · {scope}</h2>
        </div>
        {requests.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-semibold text-[#1c2620]">Nothing here yet</p>
            <p className="mt-1 text-[13px] text-[#6b776f]">Requests will appear here once someone submits time away.</p>
          </div>
        ) : (
          <ul className="divide-y divide-[#edf0ec]">
            {requests.map((req) => {
              const canReview = role !== "employee" && req.status === "pending" && req.userId !== actorId;
              const canCancel = req.userId === actorId && ["pending", "approved"].includes(req.status);
              return (
                <li key={req.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                  <div className="min-w-[150px] flex-1">
                    <Link href={`/time-off/requests/${req.id}`} className="text-[13px] font-semibold text-[#152a20] hover:text-[#1f6b4f] hover:underline">
                      {req.userName} · {req.type}
                    </Link>
                    <p className="text-[11px] text-[#7b877e]">{new Date(req.startDate).toLocaleDateString()} – {new Date(req.endDate).toLocaleDateString()} · {req.days} working days</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${STATUS_STYLE[req.status] ?? ""}`}>{req.status}</span>
                  <div className="flex gap-2">
                    {canReview && (
                      <>
                        <button type="button" disabled={busyId === req.id} onClick={() => act(req.id, "approve")} className="flex items-center gap-1 rounded-[8px] bg-[#1f6b4f] px-2.5 py-1.5 text-[11px] font-semibold text-white disabled:opacity-50"><CheckIcon className="h-3.5 w-3.5" />Approve</button>
                        <button type="button" disabled={busyId === req.id} onClick={() => act(req.id, "reject")} className="flex items-center gap-1 rounded-[8px] border border-[#dfc4ba] px-2.5 py-1.5 text-[11px] font-semibold text-[#9c3d1e] disabled:opacity-50"><CloseIcon className="h-3.5 w-3.5" />Reject</button>
                      </>
                    )}
                    {canCancel && (
                      <button type="button" disabled={busyId === req.id} onClick={() => act(req.id, "cancel")} className="rounded-[8px] border border-[#d9ded9] px-2.5 py-1.5 text-[11px] font-semibold text-[#5d6b62] disabled:opacity-50">Cancel</button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
