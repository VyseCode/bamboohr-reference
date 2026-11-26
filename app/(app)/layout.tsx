import { redirect } from "next/navigation";
import { getActor } from "@/lib/auth";
import { Sidebar } from "@/components/Sidebar";
import { Topbar } from "@/components/Topbar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const actor = await getActor();
  if (!actor) redirect("/login");

  return (
    <div className="flex min-h-screen">
      <Sidebar user={{ name: actor.name, role: actor.role, avatarHue: actor.avatarHue, jobTitle: actor.jobTitle }} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar name={actor.name} role={actor.role} />
        <main className="flex-1 px-5 py-7 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
