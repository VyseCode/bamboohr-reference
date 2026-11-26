"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SearchIcon } from "@/components/Icons";

export function Topbar({ name, role }: { name: string; role: string }) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-[#e6e9e5] bg-[#f7f8f6] px-5 py-3.5 sm:px-8">
      <form
        className="relative min-w-0 flex-1 sm:max-w-sm"
        onSubmit={(event) => {
          event.preventDefault();
          router.push(query.trim() ? `/directory?q=${encodeURIComponent(query.trim())}` : "/directory");
        }}
      >
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94a098]" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Search the directory"
          placeholder="Search people by name, role or team…"
          className="w-full rounded-[10px] border border-[#dde2dc] bg-white py-2 pl-9 pr-3 text-[13px] outline-none placeholder:text-[#a0aaa2] focus:border-[#1f6b4f] focus:ring-2 focus:ring-[#1f6b4f]/15"
        />
      </form>
      <div className="ml-auto flex items-center gap-3">
        <span className="hidden rounded-full bg-[#eef1ed] px-3 py-1 text-[11px] font-medium capitalize text-[#5d6b62] sm:inline">{role}</span>
        <span className="text-[13px] font-medium text-[#415047]">{name}</span>
      </div>
    </header>
  );
}
