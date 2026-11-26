"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/Avatar";
import {
  BrandLink, CalendarIcon, ChartIcon, ClipboardIcon, DashboardIcon,
  DocumentIcon, LogoutIcon, MenuIcon, OrgIcon, PeopleIcon, ReviewIcon, CloseIcon,
} from "@/components/Icons";
import type { Role } from "@/lib/constants";

const ALL = [
  { href: "/dashboard", label: "Overview", Icon: DashboardIcon, roles: ["admin", "manager", "employee"] },
  { href: "/directory", label: "Directory", Icon: PeopleIcon, roles: ["admin", "manager", "employee"] },
  { href: "/org-chart", label: "Org chart", Icon: OrgIcon, roles: ["admin", "manager"] },
  { href: "/time-off", label: "Time off", Icon: CalendarIcon, roles: ["admin", "manager", "employee"] },
  { href: "/reviews", label: "Reviews", Icon: ReviewIcon, roles: ["admin", "manager", "employee"] },
  { href: "/documents", label: "Documents", Icon: DocumentIcon, roles: ["admin", "manager", "employee"] },
  { href: "/onboarding", label: "Onboarding", Icon: ClipboardIcon, roles: ["admin", "manager", "employee"] },
  { href: "/reports", label: "Reports", Icon: ChartIcon, roles: ["admin", "manager"] },
] as const;

export function Sidebar({ user }: { user: { name: string; role: Role; avatarHue: number; jobTitle: string } }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const links = ALL.filter((l) => (l.roles as readonly string[]).includes(user.role));

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const nav = (
    <nav aria-label="Main navigation" className="flex flex-1 flex-col gap-1 px-3 py-4">
      {links.map(({ href, label, Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[13px] font-medium transition-colors ${
              active ? "bg-[#e6f0e9] text-[#18563f]" : "text-[#5d6b62] hover:bg-[#eef1ed] hover:text-[#1c2620]"
            }`}
          >
            <Icon className="h-[18px] w-[18px] shrink-0" />
            {label}
          </Link>
        );
      })}
    </nav>
  );

  const identity = (
    <div className="border-t border-[#e6e9e5] p-4">
      <div className="flex items-center gap-2.5">
        <Avatar name={user.name} hue={user.avatarHue} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-[#1c2620]">{user.name}</p>
          <p className="truncate text-[11px] capitalize text-[#7b877e]">{user.role}</p>
        </div>
        <button type="button" onClick={logout} aria-label="Sign out" title="Sign out" className="rounded-lg p-1.5 text-[#7b877e] hover:bg-[#eef1ed] hover:text-[#1c2620]">
          <LogoutIcon className="h-[18px] w-[18px]" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="flex h-14 items-center justify-between border-b border-[#e6e9e5] bg-white px-4 lg:hidden">
        <BrandLink />
        <button type="button" onClick={() => setOpen((v) => !v)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} className="rounded-lg p-2 text-[#415047] hover:bg-[#eef1ed]">
          {open ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 top-14 z-40 flex flex-col bg-white lg:hidden">
          {nav}
          {identity}
        </div>
      )}
      <aside className="hidden w-[236px] shrink-0 flex-col border-r border-[#e6e9e5] bg-white lg:flex">
        <div className="px-5 py-5"><BrandLink /></div>
        {nav}
        {identity}
      </aside>
    </>
  );
}
