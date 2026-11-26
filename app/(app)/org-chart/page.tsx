import { getActor } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getOrgChart } from "@/lib/queries";
import { OrgTree } from "@/components/OrgTree";
import { AlertIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function OrgChartPage() {
  const actor = await getActor();
  if (!actor) return null;
  const allowed = actor.role !== "employee";
  await connectDB();
  const chart = allowed ? await getOrgChart() : { roots: [], total: 0, unlinked: 0 };

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6">
        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#1f6b4f]">Structure</p>
        <h1 className="text-2xl font-semibold tracking-tight text-[#152a20]">Org chart</h1>
        <p className="mt-1 text-sm text-[#6b776f]">Reporting lines derived directly from manager links on each record.</p>
      </div>

      {!allowed ? (
        <div className="rounded-2xl border border-[#e2e6e1] bg-white p-8 text-center text-sm text-[#6b776f]">The org chart is available to managers and administrators.</div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3 text-[13px] text-[#6b776f]">
            <span className="rounded-full bg-[#eef1ed] px-3 py-1 font-medium">{chart.total} people</span>
            {chart.unlinked > 0 && (
              <span className="flex items-center gap-1.5 rounded-full bg-[#fff4e2] px-3 py-1 font-medium text-[#8a5a13]">
                <AlertIcon className="h-3.5 w-3.5" /> {chart.unlinked} records have missing or circular manager links
              </span>
            )}
          </div>
          <OrgTree roots={chart.roots} />
        </>
      )}
    </div>
  );
}
