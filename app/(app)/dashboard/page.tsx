import Link from "next/link";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { LeaveRequest } from "@/models/LeaveRequest";
import { PerformanceReview } from "@/models/PerformanceReview";
import { Document } from "@/models/Document";
import { ArrowRightIcon, CalendarIcon, DocumentIcon, PeopleIcon, ReviewIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await connectDB();
  const [employees, pending, openReviews, documents] = await Promise.all([
    User.countDocuments({ status: { $ne: "terminated" } }),
    LeaveRequest.countDocuments({ status: "pending" }),
    PerformanceReview.countDocuments({ status: { $ne: "completed" } }),
    Document.countDocuments({}),
  ]);

  const stats = [
    { label: "People on the roster", value: employees, href: "/directory", Icon: PeopleIcon, note: "Active and on leave" },
    { label: "Leave requests awaiting review", value: pending, href: "/time-off", Icon: CalendarIcon, note: "Across all teams" },
    { label: "Reviews in progress", value: openReviews, href: "/reviews", Icon: ReviewIcon, note: "Current cycle" },
    { label: "Private documents", value: documents, href: "/documents", Icon: DocumentIcon, note: "Signed access only" },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-7">
        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#1f6b4f]">Workspace</p>
        <h1 className="text-2xl font-semibold tracking-tight text-[#152a20]">Good to see you.</h1>
        <p className="mt-1 text-sm text-[#6b776f]">A clear view of the things that need your attention today.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, href, Icon, note }) => (
          <Link key={label} href={href} className="group rounded-2xl border border-[#e2e6e1] bg-white p-5 shadow-[0_1px_2px_rgba(20,40,28,0.03)] transition hover:border-[#bcd3c4] hover:shadow-[0_4px_16px_rgba(20,40,28,0.06)]">
            <div className="mb-5 flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#edf4ef] text-[#1f6b4f]"><Icon className="h-[18px] w-[18px]" /></span>
              <ArrowRightIcon className="h-4 w-4 text-[#b6c0b8] transition group-hover:translate-x-0.5 group-hover:text-[#1f6b4f]" />
            </div>
            <p className="text-3xl font-semibold tracking-tight text-[#152a20]">{value}</p>
            <p className="mt-1 text-[13px] font-medium text-[#33443a]">{label}</p>
            <p className="mt-0.5 text-[11px] text-[#8b968e]">{note}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-[#e2e6e1] bg-white p-6">
        <h2 className="text-base font-semibold text-[#152a20]">Getting started</h2>
        <p className="mt-1 text-[13px] text-[#6b776f]">Everything in this workspace is backed by real records, permissions and state machines.</p>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {[
            ["Review time off", "Check balances, spot overlaps and approve requests from your team.", "/time-off"],
            ["Browse the directory", "Filter by team and status, or search by name and job title.", "/directory"],
            ["Run a report", "Headcount by department and leave usage across the organisation.", "/reports"],
          ].map(([title, body, href]) => (
            <Link key={title} href={href} className="rounded-xl border border-[#e6e9e5] bg-[#fafbf9] p-4 transition hover:border-[#bcd3c4]">
              <p className="text-[13px] font-semibold text-[#1c2620]">{title}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#6b776f]">{body}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
