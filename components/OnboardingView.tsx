"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertIcon, CheckIcon, ClipboardIcon, PlusIcon } from "@/components/Icons";
import type { TaskDTO } from "@/lib/types";
import type { TaskStatus } from "@/lib/constants";

type Option = { id: string; name: string };
type Props = { tasks: TaskDTO[]; employees: Option[]; role: string; actorId: string };

export function OnboardingView({ tasks, employees, role, actorId }: Props) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ employeeId: employees[0]?.id ?? actorId, title: "", description: "", category: "General", dueDate: "2026-12-31" });
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy("create");
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/onboarding/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) { setError(data.error ?? "Could not add task"); return; }
      setNotice("Task assigned.");
      setForm({ ...form, title: "", description: "" });
      setShowForm(false);
      router.refresh();
    } catch { setError("Could not add the task"); }
    finally { setBusy(""); }
  }

  async function setStatus(task: TaskDTO, status: TaskStatus) {
    setBusy(task.id);
    setError("");
    try {
      const response = await fetch(`/api/onboarding/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) { setError(data.error ?? "Could not update task"); return; }
      router.refresh();
    } catch { setError("Could not update the task"); }
    finally { setBusy(""); }
  }

  const groups = new Map<string, { name: string; tasks: TaskDTO[] }>();
  for (const task of tasks) {
    const group = groups.get(task.employeeId) ?? { name: task.employeeName, tasks: [] };
    group.tasks.push(task);
    groups.set(task.employeeId, group);
  }

  const field = "w-full rounded-[10px] border border-[#d9ded9] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#1f6b4f] focus:ring-2 focus:ring-[#1f6b4f]/15";

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#1f6b4f]">New hires</p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#152a20]">Onboarding</h1>
          <p className="mt-1 text-sm text-[#6b776f]">Checklists are per employee, with a real completion state for every step.</p>
        </div>
        {role !== "employee" && (
          <button type="button" onClick={() => setShowForm((v) => !v)} className="flex items-center gap-2 rounded-[10px] bg-[#1f6b4f] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#18563f]">
            {showForm ? "Close form" : <><PlusIcon className="h-4 w-4" /> Assign task</>}
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={submit} className="mb-5 grid gap-4 rounded-2xl border border-[#e2e6e1] bg-white p-5 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-xs font-medium text-[#5d6b62]">Employee
            <select aria-label="Onboarding employee" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} className={`${field} mt-1`}>
              {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
            </select>
          </label>
          <label className="text-xs font-medium text-[#5d6b62] sm:col-span-2">Task
            <input aria-label="Task title" required minLength={3} maxLength={140} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Set up payroll direct deposit" className={`${field} mt-1`} />
          </label>
          <label className="text-xs font-medium text-[#5d6b62]">Category
            <input aria-label="Task category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={`${field} mt-1`} />
          </label>
          <label className="text-xs font-medium text-[#5d6b62]">Due date
            <input aria-label="Task due date" type="date" required value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className={`${field} mt-1`} />
          </label>
          <label className="text-xs font-medium text-[#5d6b62] sm:col-span-2 lg:col-span-5">Description
            <input aria-label="Task description" maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={`${field} mt-1`} />
          </label>
          <div className="sm:col-span-2 lg:col-span-5">
            <button type="submit" disabled={Boolean(busy)} className="rounded-[10px] bg-[#163b2e] px-5 py-2 text-[13px] font-semibold text-white disabled:opacity-60">{busy === "create" ? "Adding…" : "Assign task"}</button>
          </div>
        </form>
      )}

      {error && <p role="alert" className="mb-4 flex items-center gap-2 rounded-[10px] bg-[#fff3ee] px-3 py-2.5 text-[13px] text-[#9c3d1e]"><AlertIcon className="h-4 w-4" />{error}</p>}
      {notice && <p className="mb-4 flex items-center gap-2 rounded-[10px] bg-[#e7f3eb] px-3 py-2.5 text-[13px] font-medium text-[#1f6b4f]"><CheckIcon className="h-4 w-4" />{notice}</p>}

      {groups.size === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-[#e2e6e1] bg-white px-6 py-16 text-center">
          <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#eef4f0] text-[#1f6b4f]"><ClipboardIcon /></span>
          <p className="text-sm font-semibold text-[#1c2620]">No onboarding tasks yet</p>
          <p className="mt-1 max-w-sm text-[13px] text-[#6b776f]">Assign a checklist to give a new hire a clear path through their first weeks.</p>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {[...groups.entries()].map(([employeeId, group]) => {
            const done = group.tasks.filter((task) => task.status === "done").length;
            const pct = Math.round((done / group.tasks.length) * 100);
            return (
              <section key={employeeId} className="rounded-2xl border border-[#e2e6e1] bg-white p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[14px] font-semibold text-[#152a20]">{group.name}</h2>
                    <p className="text-[11px] text-[#7b877e]">{done} of {group.tasks.length} steps complete</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${pct === 100 ? "bg-[#e7f3eb] text-[#1f6b4f]" : "bg-[#eef1ed] text-[#5d6b62]"}`}>{pct}%</span>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#edf0ec]"><div className="h-full rounded-full bg-[#1f6b4f]" style={{ width: `${pct}%` }} /></div>
                <ul className="mt-4 divide-y divide-[#edf0ec]">
                  {group.tasks.map((task) => (
                    <li key={task.id} className="flex flex-wrap items-center gap-3 py-3">
                      <button
                        type="button"
                        disabled={Boolean(busy) || (task.employeeId !== actorId && role === "employee")}
                        onClick={() => setStatus(task, task.status === "done" ? "todo" : "done")}
                        aria-label={`${task.status === "done" ? "Reopen" : "Complete"} ${task.title}`}
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${task.status === "done" ? "border-[#1f6b4f] bg-[#1f6b4f] text-white" : "border-[#c9d2ca] text-transparent hover:border-[#1f6b4f]"}`}
                      >
                        <CheckIcon className="h-3 w-3" />
                      </button>
                      <div className="min-w-[140px] flex-1">
                        <p className={`text-[13px] font-medium ${task.status === "done" ? "text-[#8b968e] line-through" : "text-[#1c2620]"}`}>{task.title}</p>
                        <p className="text-[11px] text-[#8b968e]">{task.category} · due {new Date(task.dueDate).toLocaleDateString()}</p>
                      </div>
                      {task.status === "in_progress" && <span className="rounded-full bg-[#fff4e2] px-2 py-0.5 text-[10px] font-semibold text-[#8a5a13]">In progress</span>}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
