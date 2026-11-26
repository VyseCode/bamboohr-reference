"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertIcon, CheckIcon, PlusIcon, ReviewIcon } from "@/components/Icons";
import type { ReviewDTO } from "@/lib/types";

type Option = { id: string; name: string };
type Props = {
  reviews: ReviewDTO[];
  employees: Option[];
  role: string;
  actorId: string;
};

const STATUS_STYLE: Record<string, string> = {
  draft: "bg-[#f0f1ef] text-[#7b877e]",
  self_submitted: "bg-[#fff4e2] text-[#8a5a13]",
  completed: "bg-[#e7f3eb] text-[#1f6b4f]",
};

export function ReviewsView({ reviews, employees, role, actorId }: Props) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ employeeId: employees[0]?.id ?? "", period: "2026-H2", goals: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const goals = form.goals.split("\n").map((line) => line.trim()).filter(Boolean).slice(0, 10).map((title) => ({ title, target: "" }));
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId: form.employeeId, period: form.period, goals }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) { setError(data.error ?? "Could not create review"); return; }
      setNotice("Review draft created.");
      setShowForm(false);
      router.refresh();
    } catch {
      setError("Could not create the review");
    } finally {
      setBusy(false);
    }
  }

  const field = "w-full rounded-[10px] border border-[#d9ded9] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#1f6b4f] focus:ring-2 focus:ring-[#1f6b4f]/15";

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#1f6b4f]">Growth</p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#152a20]">Performance reviews</h1>
          <p className="mt-1 text-sm text-[#6b776f]">Self assessment first, manager review second — with a clear status for each step.</p>
        </div>
        {role !== "employee" && (
          <button type="button" onClick={() => setShowForm((v) => !v)} className="flex items-center gap-2 rounded-[10px] bg-[#1f6b4f] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#18563f]">
            {showForm ? "Close form" : <><PlusIcon className="h-4 w-4" /> New review</>}
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={submit} className="mb-5 grid gap-4 rounded-2xl border border-[#e2e6e1] bg-white p-5 sm:grid-cols-3">
          <label className="text-xs font-medium text-[#5d6b62]">Employee
            <select aria-label="Review employee" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} className={`${field} mt-1`}>
              {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
            </select>
          </label>
          <label className="text-xs font-medium text-[#5d6b62]">Period
            <input aria-label="Review period" required value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} placeholder="2026-H2" className={`${field} mt-1`} />
          </label>
          <label className="text-xs font-medium text-[#5d6b62]">Goals (one per line)
            <textarea aria-label="Goals" rows={2} value={form.goals} onChange={(e) => setForm({ ...form, goals: e.target.value })} className={`${field} mt-1`} placeholder="Ship the reporting dashboard" />
          </label>
          <div className="sm:col-span-3">
            <button type="submit" disabled={busy || !form.employeeId} className="rounded-[10px] bg-[#163b2e] px-5 py-2 text-[13px] font-semibold text-white disabled:opacity-60">{busy ? "Creating…" : "Create draft"}</button>
          </div>
        </form>
      )}

      {error && <p role="alert" className="mb-4 flex items-center gap-2 rounded-[10px] bg-[#fff3ee] px-3 py-2.5 text-[13px] text-[#9c3d1e]"><AlertIcon className="h-4 w-4" />{error}</p>}
      {notice && <p className="mb-4 flex items-center gap-2 rounded-[10px] bg-[#e7f3eb] px-3 py-2.5 text-[13px] font-medium text-[#1f6b4f]"><CheckIcon className="h-4 w-4" />{notice}</p>}

      <div className="overflow-hidden rounded-2xl border border-[#e2e6e1] bg-white">
        {reviews.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#eef4f0] text-[#1f6b4f]"><ReviewIcon /></span>
            <p className="text-sm font-semibold text-[#1c2620]">No reviews in this view</p>
            <p className="mt-1 max-w-sm text-[13px] text-[#6b776f]">Reviews start as drafts and move through self assessment and manager review.</p>
          </div>
        ) : (
          <ul className="divide-y divide-[#edf0ec]">
            {reviews.map((review) => (
              <li key={review.id}>
                <Link href={`/reviews/${review.id}`} className="flex flex-wrap items-center gap-4 px-5 py-4 transition hover:bg-[#fafcf9]">
                  <div className="min-w-[180px] flex-1">
                    <p className="text-[14px] font-semibold text-[#152a20]">{review.employeeName}</p>
                    <p className="text-xs text-[#6b776f]">Reviewed by {review.reviewerName}</p>
                  </div>
                  <span className="rounded-full bg-[#eef1ed] px-2.5 py-1 text-[11px] font-medium text-[#5d6b62]">{review.period}</span>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${STATUS_STYLE[review.status] ?? ""}`}>{review.status.replace("_", " ")}</span>
                  <span className="w-24 text-right text-[12px] text-[#7b877e]">{review.overallRating ? `${review.overallRating} / 5` : "—"}</span>
                  {review.employeeId === actorId && review.status === "draft" && <span className="rounded-full bg-[#fff4e2] px-2 py-0.5 text-[10px] font-semibold text-[#8a5a13]">Your turn</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
