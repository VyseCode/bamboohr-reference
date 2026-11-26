import Link from "next/link";
import { notFound } from "next/navigation";
import { getActor } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { findEmployee } from "@/lib/queries";
import { Avatar } from "@/components/Avatar";
import { ContactEdit } from "@/components/ContactEdit";
import { ArrowRightIcon, ClockIcon, MailIcon, ShieldIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function EmployeePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await getActor();
  if (!actor) notFound();
  await connectDB();
  const employee = await findEmployee(id, actor.role === "admin");
  if (!employee || (employee.status === "terminated" && actor.role !== "admin")) notFound();
  const isSelf = employee.id === actor.id;

  const facts = [
    ["Employee ID", employee.employeeId],
    ["Department", employee.department],
    ["Status", employee.status.replace("_", " ")],
    ["Location", employee.location || "Not provided"],
    ["Phone", employee.phone || "Not provided"],
    ["Reports to", employee.managerName],
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/directory" className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#5d6b62] hover:text-[#1f6b4f]">
        <ArrowRightIcon className="h-3.5 w-3.5 rotate-180" /> Back to directory
      </Link>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="rounded-2xl border border-[#e2e6e1] bg-white p-6">
          <div className="flex flex-wrap items-start gap-4">
            <Avatar name={employee.name} hue={employee.avatarHue} size="lg" />
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-semibold tracking-tight text-[#152a20]">{employee.name}</h1>
              <p className="mt-1 text-sm text-[#5d6b62]">{employee.jobTitle}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-full bg-[#eef4f0] px-2.5 py-1 text-[11px] font-semibold capitalize text-[#1f6b4f]">{employee.role}</span>
                <span className="rounded-full bg-[#eef1ed] px-2.5 py-1 text-[11px] font-medium text-[#5d6b62]">{employee.department}</span>
                {employee.directReports > 0 && (
                  <span className="rounded-full bg-[#f5f2ea] px-2.5 py-1 text-[11px] font-medium text-[#7a5a20]">
                    {employee.directReports} direct report{employee.directReports === 1 ? "" : "s"}
                  </span>
                )}
              </div>
            </div>
          </div>

          <dl className="mt-7 grid gap-x-6 gap-y-5 sm:grid-cols-2">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#94a098]">{label}</dt>
                <dd className="mt-1 text-[13px] font-medium text-[#1c2620]">{value}</dd>
              </div>
            ))}
          </dl>

          {isSelf && <ContactEdit phone={employee.phone} location={employee.location} />}
        </div>

        <div className="space-y-4">
          <section className="rounded-2xl border border-[#e2e6e1] bg-white p-5">
            <h2 className="flex items-center gap-2 text-[13px] font-semibold text-[#1c2620]"><ClockIcon className="h-4 w-4 text-[#1f6b4f]" /> Tenure</h2>
            <p className="mt-3 text-3xl font-semibold tracking-tight text-[#152a20]">{employee.tenureDays}<span className="ml-1 text-sm font-normal text-[#7b877e]">days</span></p>
            <p className="mt-1 text-xs text-[#7b877e]">Since {new Date(employee.startDate).toLocaleDateString("en-US", { month: "long", year: "numeric" })}</p>
          </section>

          <section className="rounded-2xl border border-[#e2e6e1] bg-white p-5">
            <h2 className="flex items-center gap-2 text-[13px] font-semibold text-[#1c2620]"><MailIcon className="h-4 w-4 text-[#1f6b4f]" /> Contact</h2>
            <p className="mt-3 break-all text-[13px] text-[#33443a]">{employee.email}</p>
            {employee.managerId && (
              <Link href={`/employees/${employee.managerId}`} className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-[#1f6b4f] hover:underline">
                View manager <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            )}
          </section>

          {actor.role === "admin" ? (
            <section className="rounded-2xl border border-[#cddfd2] bg-[#f2f8f4] p-5">
              <h2 className="flex items-center gap-2 text-[13px] font-semibold text-[#18563f]"><ShieldIcon className="h-4 w-4" /> Admin only</h2>
              <p className="mt-3 text-2xl font-semibold tracking-tight text-[#152a20]">${(employee.salary ?? 0).toLocaleString("en-US")}</p>
              <p className="mt-1 text-xs text-[#5d6b62]">Annual salary · hidden from non-admins</p>
            </section>
          ) : (
            <section className="rounded-2xl border border-[#e2e6e1] bg-[#fafbf9] p-5 text-[13px] text-[#6b776f]">
              Compensation details are restricted to administrators.
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
