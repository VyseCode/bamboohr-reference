"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertIcon, CheckIcon, PlusIcon, CloseIcon } from "@/components/Icons";
import type { GoalDTO, ReviewDTO } from "@/lib/types";

type Props = { review: ReviewDTO; canSelf: boolean; canManager: boolean };

export function ReviewDetailView({ review, canSelf, canManager }: Props) {
  const router = useRouter();
  const [self, setSelf] = useState({
    strengths: review.selfAssessment.strengths,
    improvements: review.selfAssessment.improvements,
    rating: review.selfAssessment.rating || 3,
    goals: review.goals as GoalDTO[],
  });
  const [manager, setManager] = useState({ achievements: review.managerAssessment.achievements, development: review.managerAssessment.development, rating: review.managerAssessment.rating || 3 });
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function submitSelf(event: React.FormEvent) {
    event.preventDefault();
    setBusy("self");
    setError("");
    try {
      const response = await fetch(`/api/reviews/${review.id}/self`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          strengths: self.strengths,
          improvements: self.improvements,
          rating: self.rating,
          goals: self.goals.map((goal) => ({ id: goal.id, title: goal.title, target: goal.target, status: goal.status })),
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) { setError(data.error ?? "Could not submit"); return; }
      router.refresh();
    } catch { setError("Could not submit your assessment"); }
    finally { setBusy(""); }
  }

  async function submitManager(event: React.FormEvent) {
    event.preventDefault();
    setBusy("manager");
    setError("");
    try {
      const response = await fetch(`/api/reviews/${review.id}/manager`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(manager),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) { setError(data.error ?? "Could not complete review"); return; }
      router.refresh();
    } catch { setError("Could not complete the review"); }
    finally { setBusy(""); }
  }

  const field = "w-full rounded-[10px] border border-[#d9ded9] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#1f6b4f] focus:ring-2 focus:ring-[#1f6b4f]/15";
  const label = "mb-1 block text-xs font-medium text-[#5d6b62]";
  const statusStyle = review.status === "completed" ? "bg-[#e7f3eb] text-[#1f6b4f]" : review.status === "self_submitted" ? "bg-[#fff4e2] text-[#8a5a13]" : "bg-[#f0f1ef] text-[#7b877e]";

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="rounded-2xl border border-[#e2e6e1] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#152a20]">{review.employeeName}</h1>
            <p className="mt-1 text-sm text-[#6b776f]">{review.period} · Reviewer {review.reviewerName}</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize ${statusStyle}`}>{review.status.replace("_", " ")}</span>
        </div>
        {review.overallRating > 0 && <p className="mt-5 text-[13px] text-[#33443a]">Overall rating <strong className="text-[#152a20]">{review.overallRating} / 5</strong></p>}
      </div>

      {error && <p role="alert" className="flex items-center gap-2 rounded-[10px] bg-[#fff3ee] px-3 py-2.5 text-[13px] text-[#9c3d1e]"><AlertIcon className="h-4 w-4" />{error}</p>}

      <section className="rounded-2xl border border-[#e2e6e1] bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-[#152a20]">Self assessment</h2>
          <span className="text-[11px] text-[#8b968e]">{review.selfAssessment.submittedAt ? `Submitted ${new Date(review.selfAssessment.submittedAt).toLocaleDateString()}` : "Not yet submitted"}</span>
        </div>
        {canSelf ? (
          <form onSubmit={submitSelf} className="space-y-4">
            <div>
              <label htmlFor="strengths" className={label}>Strengths</label>
              <textarea id="strengths" required minLength={10} maxLength={3000} rows={4} value={self.strengths} onChange={(e) => setSelf({ ...self, strengths: e.target.value })} className={field} placeholder="What went well this period?" />
            </div>
            <div>
              <label htmlFor="improvements" className={label}>Areas to improve</label>
              <textarea id="improvements" required minLength={10} maxLength={3000} rows={4} value={self.improvements} onChange={(e) => setSelf({ ...self, improvements: e.target.value })} className={field} placeholder="What would make the next period stronger?" />
            </div>
            <div className="w-40">
              <label htmlFor="self-rating" className={label}>Self rating</label>
              <select id="self-rating" value={self.rating} onChange={(e) => setSelf({ ...self, rating: Number(e.target.value) })} className={field}>
                {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} / 5</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <p className={label}>Goals (up to 10)</p>
              {self.goals.map((goal, index) => (
                <div key={`${goal.id}-${index}`} className="flex flex-wrap gap-2 rounded-[10px] border border-[#e6e9e5] p-2">
                  <input aria-label={`Goal ${index + 1} title`} value={goal.title} maxLength={140} onChange={(e) => setSelf({ ...self, goals: self.goals.map((g, i) => i === index ? { ...g, title: e.target.value } : g) })} className={`${field} min-w-[180px] flex-1`} />
                  <input aria-label={`Goal ${index + 1} target`} value={goal.target} maxLength={300} placeholder="Target" onChange={(e) => setSelf({ ...self, goals: self.goals.map((g, i) => i === index ? { ...g, target: e.target.value } : g) })} className={`${field} min-w-[140px] flex-1`} />
                  <select aria-label={`Goal ${index + 1} status`} value={goal.status} onChange={(e) => setSelf({ ...self, goals: self.goals.map((g, i) => i === index ? { ...g, status: e.target.value as GoalDTO["status"] } : g) })} className={field}>
                    <option value="on_track">On track</option><option value="at_risk">At risk</option><option value="achieved">Achieved</option>
                  </select>
                  <button type="button" aria-label={`Remove goal ${index + 1}`} onClick={() => setSelf({ ...self, goals: self.goals.filter((_, i) => i !== index) })} className="rounded-lg p-2 text-[#9c3d1e] hover:bg-[#fff3ee]"><CloseIcon className="h-4 w-4" /></button>
                </div>
              ))}
              {self.goals.length < 10 && (
                <button type="button" onClick={() => setSelf({ ...self, goals: [...self.goals, { id: `new-${Date.now()}`, title: "", target: "", status: "on_track" }] })} className="flex items-center gap-1 text-[13px] font-semibold text-[#1f6b4f] hover:underline"><PlusIcon className="h-4 w-4" /> Add goal</button>
              )}
            </div>
            <button type="submit" disabled={Boolean(busy)} className="rounded-[10px] bg-[#1f6b4f] px-5 py-2 text-[13px] font-semibold text-white disabled:opacity-60">{busy === "self" ? "Submitting…" : "Submit self assessment"}</button>
          </form>
        ) : (
          <div className="space-y-3 text-[13px] leading-relaxed text-[#33443a]">
            {review.selfAssessment.strengths ? (
              <>
                <p><span className="font-semibold text-[#1c2620]">Strengths.</span> {review.selfAssessment.strengths}</p>
                <p><span className="font-semibold text-[#1c2620]">Improvements.</span> {review.selfAssessment.improvements}</p>
                <p>Self rating: {review.selfAssessment.rating || "—"} / 5</p>
                {review.goals.length > 0 && (
                  <ul className="mt-3 space-y-1.5 rounded-xl bg-[#f7f9f6] p-4">
                    {review.goals.map((goal) => <li key={goal.id} className="flex flex-wrap gap-2 text-xs"><span className="font-semibold capitalize text-[#1f6b4f]">{goal.status.replace("_", " ")}</span><span>{goal.title}</span>{goal.target && <span className="text-[#7b877e]">— {goal.target}</span>}</li>)}
                  </ul>
                )}
              </>
            ) : <p className="text-[#7b877e]">The self assessment has not been submitted yet.</p>}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-[#e2e6e1] bg-white p-6">
        <h2 className="mb-4 text-[15px] font-semibold text-[#152a20]">Manager assessment</h2>
        {canManager ? (
          <form onSubmit={submitManager} className="space-y-4">
            <div>
              <label htmlFor="achievements" className={label}>Achievements</label>
              <textarea id="achievements" required minLength={10} maxLength={3000} rows={4} value={manager.achievements} onChange={(e) => setManager({ ...manager, achievements: e.target.value })} className={field} placeholder="What did they deliver?" />
            </div>
            <div>
              <label htmlFor="development" className={label}>Development focus</label>
              <textarea id="development" required minLength={10} maxLength={3000} rows={4} value={manager.development} onChange={(e) => setManager({ ...manager, development: e.target.value })} className={field} placeholder="What should they focus on next?" />
            </div>
            <div className="w-40">
              <label htmlFor="manager-rating" className={label}>Manager rating</label>
              <select id="manager-rating" value={manager.rating} onChange={(e) => setManager({ ...manager, rating: Number(e.target.value) })} className={field}>
                {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} / 5</option>)}
              </select>
            </div>
            <button type="submit" disabled={Boolean(busy)} className="flex items-center gap-2 rounded-[10px] bg-[#163b2e] px-5 py-2 text-[13px] font-semibold text-white disabled:opacity-60"><CheckIcon className="h-4 w-4" />{busy === "manager" ? "Saving…" : "Complete review"}</button>
          </form>
        ) : (
          <div className="space-y-3 text-[13px] leading-relaxed text-[#33443a]">
            {review.managerAssessment.achievements ? (
              <>
                <p><span className="font-semibold text-[#1c2620]">Achievements.</span> {review.managerAssessment.achievements}</p>
                <p><span className="font-semibold text-[#1c2620]">Development.</span> {review.managerAssessment.development}</p>
                <p>Manager rating: {review.managerAssessment.rating || "—"} / 5</p>
              </>
            ) : <p className="text-[#7b877e]">The manager assessment is pending.</p>}
          </div>
        )}
      </section>
    </div>
  );
}
