import Link from "next/link";
import { AlertIcon } from "@/components/Icons";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f7f8f6] px-6 text-center">
      <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#eef4f0] text-[#1f6b4f]"><AlertIcon /></span>
      <h1 className="text-2xl font-semibold tracking-tight text-[#152a20]">We could not find that page</h1>
      <p className="mt-2 max-w-sm text-sm text-[#6b776f]">The record may have been removed, or the link may be out of date.</p>
      <Link href="/dashboard" className="mt-6 rounded-[10px] bg-[#1f6b4f] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#18563f]">Back to overview</Link>
    </main>
  );
}
