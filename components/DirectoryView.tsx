"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Avatar } from "@/components/Avatar";
import { ChevronIcon, PeopleIcon, SearchIcon } from "@/components/Icons";
import type { EmployeeDTO, Paginated } from "@/lib/types";
import type { Department, EmployeeStatus } from "@/lib/constants";

const DEPARTMENTS: Department[] = ["Engineering", "Design", "Product", "Sales", "Marketing", "People Ops", "Finance"];
const STATUSES: EmployeeStatus[] = ["active", "on_leave", "terminated"];

type Props = {
  initial: Paginated<EmployeeDTO>;
  query: { q: string; department: string; status: string; sort: string; page: number };
  isAdmin: boolean;
};

export function DirectoryView({ initial, query, isAdmin }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(query.q);

  function go(next: Partial<Props["query"]>) {
    const merged = { ...query, ...next };
    const params = new URLSearchParams();
    if (merged.q) params.set("q", merged.q);
    if (merged.department) params.set("department", merged.department);
    if (merged.status) params.set("status", merged.status);
    if (merged.sort !== "name") params.set("sort", merged.sort);
    if (merged.page > 1) params.set("page", String(merged.page));
    const suffix = params.toString();
    startTransition(() => router.push(`/directory${suffix ? `?${suffix}` : ""}`));
  }

  const field = "rounded-[10px] border border-[#d9ded9] bg-white px-3 py-2 text-[13px] text-[#1c2620] outline-none focus:border-[#1f6b4f] focus:ring-2 focus:ring-[#1f6b4f]/15";

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#1f6b4f]">People</p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#152a20]">Employee directory</h1>
          <p className="mt-1 text-sm text-[#6b776f]">{initial.total} people match the current view.</p>
        </div>
        {isAdmin && (
          <Link href="/register" className="rounded-[10px] border border-[#cbd8cf] px-3.5 py-2 text-[13px] font-semibold text-[#1f6b4f] hover:bg-[#eef4f0]">
            Invite via sign-up
          </Link>
        )}
      </div>

      <form
        onSubmit={(event) => { event.preventDefault(); go({ q: q.trim(), page: 1 }); }}
        className="mb-4 flex flex-wrap items-center gap-2.5 rounded-2xl border border-[#e2e6e1] bg-white p-3.5"
      >
        <div className="relative min-w-[220px] flex-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94a098]" />
          <input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            aria-label="Search employees"
            placeholder="Search name, job title or team…"
            className={`${field} w-full pl-9`}
          />
        </div>
        <select aria-label="Filter by department" value={query.department} onChange={(e) => go({ department: e.target.value, page: 1 })} className={field}>
          <option value="">All departments</option>
          {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
        </select>
        <select aria-label="Filter by status" value={query.status} onChange={(e) => go({ status: e.target.value, page: 1 })} className={field}>
          <option value="">Any status</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
        </select>
        <select aria-label="Sort order" value={query.sort} onChange={(e) => go({ sort: e.target.value, page: 1 })} className={field}>
          <option value="name">Name A–Z</option>
          <option value="recent">Recently added</option>
          <option value="tenure">Longest tenure</option>
        </select>
        <button type="submit" className="rounded-[10px] bg-[#1f6b4f] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#18563f]">Search</button>
      </form>

      <div className={`rounded-2xl border border-[#e2e6e1] bg-white transition ${pending ? "opacity-60" : ""}`}>
        {initial.items.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#eef4f0] text-[#1f6b4f]"><PeopleIcon /></span>
            <p className="text-sm font-semibold text-[#1c2620]">No one matched that search</p>
            <p className="mt-1 max-w-sm text-[13px] text-[#6b776f]">Try a different name, clear a filter, or check the spelling of the team you are looking for.</p>
            <button type="button" onClick={() => go({ q: "", department: "", status: "", sort: "name", page: 1 })} className="mt-4 text-[13px] font-semibold text-[#1f6b4f] hover:underline">Clear all filters</button>
          </div>
        ) : (
          <ul className="divide-y divide-[#edf0ec]">
            {initial.items.map((person) => (
              <li key={person.id}>
                <Link href={`/employees/${person.id}`} className="flex flex-wrap items-center gap-4 px-5 py-4 transition hover:bg-[#fafcf9]">
                  <Avatar name={person.name} hue={person.avatarHue} size="md" />
                  <div className="min-w-[180px] flex-1">
                    <p className="text-[14px] font-semibold text-[#152a20]">{person.name}</p>
                    <p className="text-xs text-[#6b776f]">{person.jobTitle}</p>
                  </div>
                  <span className="rounded-full bg-[#eef1ed] px-2.5 py-1 text-[11px] font-medium text-[#5d6b62]">{person.department}</span>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${person.status === "active" ? "bg-[#e7f3eb] text-[#1f6b4f]" : person.status === "on_leave" ? "bg-[#fff4e2] text-[#8a5a13]" : "bg-[#f0f1ef] text-[#7b877e]"}`}>
                    {person.status.replace("_", " ")}
                  </span>
                  <span className="hidden w-20 text-right text-[11px] text-[#8b968e] md:block">{person.tenureDays}d tenure</span>
                  <ChevronIcon className="h-4 w-4 text-[#b6c0b8]" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {initial.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-[13px] text-[#6b776f]">
          <span>Page {initial.page} of {initial.totalPages}</span>
          <div className="flex gap-2">
            <button type="button" disabled={initial.page <= 1} onClick={() => go({ page: initial.page - 1 })} className="rounded-[10px] border border-[#d9ded9] bg-white px-3 py-1.5 font-medium disabled:opacity-40">Previous</button>
            <button type="button" disabled={!initial.hasMore} onClick={() => go({ page: initial.page + 1 })} className="rounded-[10px] border border-[#d9ded9] bg-white px-3 py-1.5 font-medium disabled:opacity-40">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
