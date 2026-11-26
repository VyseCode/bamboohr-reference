import Link from "next/link";
import { getActor } from "@/lib/auth";
import { getHeadcount, getLeaveUsage, getOverview } from "@/lib/reports";
import { AlertIcon, CalendarIcon, ChartIcon, DocumentIcon, PeopleIcon, ReviewIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const actor = await getActor();
  if (!actor) return null;
  const allowed = actor.role !== "employee";
  const [overview, headcount, leaveUsage] = allowed
    ? await Promise.all([getOverview(), getHeadcount(), getLeaveUsage()])
    : [null, [], []];
  const maxHead = Math.max(1, ...headcount.map((row) => row.total));
  const maxLeave = Math.max(1, ...leaveUsage.map((row) => row.daysUsed));

  if (!allowed) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-[#e2e6e1] bg-white p-8 text-center">
        <span className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#fff4e2] text-[#8a5a13]"><AlertIcon /></span>
        <h1 className="text-xl font-semibold text-[#152a20]">Reports are restricted</h1>
        <p className="mt-2 text-sm text-[#6b776f]">Headcount and leave usage reports are available to managers and administrators.</p>
        <Link href="/dashboard" className="mt-5 inline-block rounded-[10px] bg-[#1f6b4f] px-4 py-2 text-sm font-semibold text-white">Back to overview</Link>
      </div>
    );
  }

  const stats = [
    { label: "Total employees", value: overview!.totalEmployees, Icon: PeopleIcon },
    { label: "Active", value: overview!.activeEmployees, Icon: ChartIcon },
    { label: "Pending leave", value: overview!.pendingRequests, Icon: CalendarIcon },
    { label: "Open reviews", value: overview!.openReviews, Icon: ReviewIcon },
    { label: "Documents", value: overview!.documents, Icon: DocumentIcon },
    { label: "Onboarding complete", value: `${overview!.onboardingCompletion}%`, Icon: ChartIcon },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6">
        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#1f6b4f]">Insight</p>
        <h1 className="text-2xl font-semibold tracking-tight text-[#152a20]">Reports</h1>
        <p className="mt-1 text-sm text-[#6b776f]">Live figures derived from the same records the workspace uses.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map(({ label, value, Icon }) => (
          <div key={label} className="rounded-2xl border border-[#e2e6e1] bg-white p-4">
            <Icon className="h-4 w-4 text-[#1f6b4f]" />
            <p className="mt-3 text-2xl font-semibold tracking-tight text-[#152a20]">{value}</p>
            <p className="mt-0.5 text-[11px] text-[#7b877e]">{label}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#e2e6e1] bg-white p-6">
          <h2 className="text-[15px] font-semibold text-[#152a20]">Headcount by department</h2>
          <p className="mt-1 text-xs text-[#7b877e]">Active, on leave and terminated records</p>
          <div className="mt-5 space-y-4">
            {headcount.map((row) => (
              <div key={row.department}>
                <div className="mb-1.5 flex items-center justify-between text-[12px]">
                  <span className="font-medium text-[#33443a]">{row.department}</span>
                  <span className="text-[#7b877e]">{row.total} people · {row.active} active</span>
                </div>
                <div className="flex h-2.5 overflow-hidden rounded-full bg-[#eef1ed]">
                  <div className="bg-[#1f6b4f]" style={{ width: `${(row.active / maxHead) * 100}%` }} />
                  <div className="bg-[#d9a441]" style={{ width: `${(row.onLeave / maxHead) * 100}%` }} />
                  <div className="bg-[#b9c0ba]" style={{ width: `${(row.terminated / maxHead) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-4 border-t border-[#edf0ec] pt-4 text-[11px] text-[#6b776f]">
            <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-sm bg-[#1f6b4f]" /> Active</span>
            <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-sm bg-[#d9a441]" /> On leave</span>
            <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-sm bg-[#b9c0ba]" /> Terminated</span>
          </div>
        </section>

        <section className="rounded-2xl border border-[#e2e6e1] bg-white p-6">
          <h2 className="text-[15px] font-semibold text-[#152a20]">Leave usage</h2>
          <p className="mt-1 text-xs text-[#7b877e]">Approved working days by leave type</p>
          <div className="mt-5 space-y-5">
            {leaveUsage.map((row) => (
              <div key={row.type}>
                <div className="mb-1.5 flex items-center justify-between text-[12px]">
                  <span className="font-medium capitalize text-[#33443a]">{row.type}</span>
                  <span className="text-[#7b877e]">{row.daysUsed} days · {row.approvedRequests} approved</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-[#eef1ed]">
                  <div className="h-full rounded-full bg-[#1f6b4f]" style={{ width: `${(row.daysUsed / maxLeave) * 100}%` }} />
                </div>
                <p className="mt-1 text-[11px] text-[#94a098]">{row.employees} employees · {row.pendingRequests} pending requests</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="mt-5 overflow-hidden rounded-2xl border border-[#e2e6e1] bg-white">
        <div className="border-b border-[#edf0ec] px-6 py-4">
          <h2 className="text-[15px] font-semibold text-[#152a20]">Department breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[13px]">
            <thead className="bg-[#fafbf9] text-[11px] uppercase tracking-[0.08em] text-[#94a098]">
              <tr><th className="px-6 py-3 font-semibold">Department</th><th className="px-6 py-3 font-semibold">Active</th><th className="px-6 py-3 font-semibold">On leave</th><th className="px-6 py-3 font-semibold">Terminated</th><th className="px-6 py-3 font-semibold">Total</th></tr>
            </thead>
            <tbody className="divide-y divide-[#edf0ec]">
              {headcount.map((row) => (
                <tr key={row.department} className="text-[#33443a]">
                  <td className="px-6 py-3 font-medium">{row.department}</td>
                  <td className="px-6 py-3">{row.active}</td>
                  <td className="px-6 py-3">{row.onLeave}</td>
                  <td className="px-6 py-3">{row.terminated}</td>
                  <td className="px-6 py-3 font-semibold text-[#152a20]">{row.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
