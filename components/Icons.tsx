import Link from "next/link";
import type { ReactNode } from "react";

type IconProps = { className?: string };

function Svg({ className = "h-5 w-5", children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function DashboardIcon(p: IconProps) { return <Svg {...p}><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></Svg>; }
export function PeopleIcon(p: IconProps) { return <Svg {...p}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 5.2a3.5 3.5 0 0 1 0 6.6" /><path d="M17.5 14.5A5.5 5.5 0 0 1 21.5 20" /></Svg>; }
export function OrgIcon(p: IconProps) { return <Svg {...p}><rect x="9" y="2.5" width="6" height="4" rx="1" /><rect x="2" y="17.5" width="6" height="4" rx="1" /><rect x="16" y="17.5" width="6" height="4" rx="1" /><path d="M12 6.5v5M5 17.5v-2a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2" /></Svg>; }
export function CalendarIcon(p: IconProps) { return <Svg {...p}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 10h18" /><path d="m9 15 2 2 4-4" /></Svg>; }
export function ReviewIcon(p: IconProps) { return <Svg {...p}><path d="M5 3.5h11l4 4V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z" /><path d="M15 3.5v5h5" /><path d="M8 13h8M8 17h5" /></Svg>; }
export function DocumentIcon(p: IconProps) { return <Svg {...p}><path d="M6 2.5h8l4 4V21a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1Z" /><path d="M14 2.5v5h4M8 13h7M8 17h5" /></Svg>; }
export function ClipboardIcon(p: IconProps) { return <Svg {...p}><rect x="5" y="4" width="14" height="18" rx="2" /><path d="M9 4V2.5h6V4" /><path d="m8.5 12 2 2 4-4M8.5 17h6" /></Svg>; }
export function ChartIcon(p: IconProps) { return <Svg {...p}><path d="M4 20h16" /><rect x="5" y="11" width="3" height="7" rx="0.5" /><rect x="10.5" y="7" width="3" height="11" rx="0.5" /><rect x="16" y="4" width="3" height="14" rx="0.5" /></Svg>; }
export function SearchIcon(p: IconProps) { return <Svg {...p}><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></Svg>; }
export function LogoutIcon(p: IconProps) { return <Svg {...p}><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" /><path d="m15 8 4 4-4 4M19 12H9" /></Svg>; }
export function MenuIcon(p: IconProps) { return <Svg {...p}><path d="M4 6h16M4 12h16M4 18h16" /></Svg>; }
export function CheckIcon(p: IconProps) { return <Svg {...p}><path d="m4.5 12.5 5 5L20 6.5" /></Svg>; }
export function CloseIcon(p: IconProps) { return <Svg {...p}><path d="M6 6l12 12M18 6 6 18" /></Svg>; }
export function PlusIcon(p: IconProps) { return <Svg {...p}><path d="M12 4v16M4 12h16" /></Svg>; }
export function ChevronIcon(p: IconProps) { return <Svg {...p}><path d="m9 5 7 7-7 7" /></Svg>; }
export function ClockIcon(p: IconProps) { return <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></Svg>; }
export function ShieldIcon(p: IconProps) { return <Svg {...p}><path d="M12 2.5 4 6v6c0 5 3.4 8.3 8 9.5 4.6-1.2 8-4.5 8-9.5V6l-8-3.5Z" /><path d="m9 12 2 2 4-4" /></Svg>; }
export function DownloadIcon(p: IconProps) { return <Svg {...p}><path d="M12 3v12m0 0 4-4m-4 4-4-4" /><path d="M4 19h16" /></Svg>; }
export function AlertIcon(p: IconProps) { return <Svg {...p}><path d="M12 3 2.5 20h19L12 3Z" /><path d="M12 9v5M12 17h.01" /></Svg>; }
export function MailIcon(p: IconProps) { return <Svg {...p}><rect x="2.5" y="5" width="19" height="14" rx="2" /><path d="m3.5 6.5 8.5 6 8.5-6" /></Svg>; }
export function LockIcon(p: IconProps) { return <Svg {...p}><rect x="4.5" y="10" width="15" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /><path d="M12 14v3" /></Svg>; }
export function ArrowRightIcon(p: IconProps) { return <Svg {...p}><path d="M4 12h16m0 0-6-6m6 6-6 6" /></Svg>; }
export function SparkIcon(p: IconProps) { return <Svg {...p}><path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8" /><circle cx="12" cy="12" r="3" /></Svg>; }

export function BrandMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <span className={`${className} flex items-center justify-center rounded-[10px] bg-[#1f6b4f] text-white`} aria-hidden="true">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3.5 5 21l7-4.2L19 21 12 3.5Z" />
      </svg>
    </span>
  );
}

export function BrandLink({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 text-[#152a20]">
      <BrandMark />
      <span className="text-[15px] font-semibold tracking-tight">Northstar <span className="font-normal text-[#5c6b62]">HRIS</span></span>
    </Link>
  );
}
