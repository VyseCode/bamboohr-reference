"use client";

import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/Avatar";
import { ChevronIcon, OrgIcon } from "@/components/Icons";
import type { OrgNode } from "@/lib/queries";

function Node({ node, depth }: { node: OrgNode; depth: number }) {
  const [open, setOpen] = useState(depth < 2);
  return (
    <li className="relative">
      <div className="flex items-center gap-3 rounded-xl border border-[#e2e6e1] bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(20,40,28,0.03)]">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          disabled={node.children.length === 0}
          aria-label={node.children.length ? `${open ? "Collapse" : "Expand"} ${node.name}'s team` : `${node.name} has no direct reports`}
          aria-expanded={node.children.length ? open : undefined}
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#8b968e] ${node.children.length ? "hover:bg-[#eef1ed]" : "opacity-30"}`}
        >
          {node.children.length > 0 && <ChevronIcon className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-90" : ""}`} />}
        </button>
        <Avatar name={node.name} hue={node.avatarHue} size="sm" />
        <div className="min-w-0 flex-1">
          <Link href={`/employees/${node.id}`} className="block truncate text-[13px] font-semibold text-[#152a20] hover:text-[#1f6b4f] hover:underline">{node.name}</Link>
          <p className="truncate text-[11px] text-[#7b877e]">{node.jobTitle} · {node.department}</p>
        </div>
        {node.unlinked && <span className="rounded-full bg-[#fff4e2] px-2 py-0.5 text-[10px] font-semibold text-[#8a5a13]">Unlinked</span>}
        {node.children.length > 0 && <span className="rounded-full bg-[#eef1ed] px-2 py-0.5 text-[10px] font-semibold text-[#5d6b62]">{node.children.length}</span>}
      </div>
      {open && node.children.length > 0 && (
        <ul className="ml-6 mt-2 space-y-2 border-l border-[#dde5de] pl-5">
          {node.children.map((child) => <Node key={child.id} node={child} depth={depth + 1} />)}
        </ul>
      )}
    </li>
  );
}

export function OrgTree({ roots }: { roots: OrgNode[] }) {
  if (roots.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-[#e2e6e1] bg-white px-6 py-16 text-center">
        <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#eef4f0] text-[#1f6b4f]"><OrgIcon /></span>
        <p className="text-sm font-semibold text-[#1c2620]">No reporting lines yet</p>
        <p className="mt-1 text-[13px] text-[#6b776f]">Assign managers to employee records to build the org chart.</p>
      </div>
    );
  }
  return (
    <ul className="space-y-2">
      {roots.map((root) => <Node key={root.id} node={root} depth={0} />)}
    </ul>
  );
}
