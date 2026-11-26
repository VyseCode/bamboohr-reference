"use client";

import { useEffect } from "react";
import { AlertIcon } from "@/components/Icons";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Error details are surfaced in the UI; no external reporting service is configured.
    void error.digest;
  }, [error]);

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-[#e2e6e1] bg-white p-8 text-center">
      <span className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#fff3ee] text-[#9c3d1e]"><AlertIcon /></span>
      <h2 className="text-lg font-semibold text-[#152a20]">Something went wrong</h2>
      <p className="mt-2 text-sm text-[#6b776f]">This view could not be loaded. Try again, or head back to the overview.</p>
      <button type="button" onClick={reset} className="mt-5 rounded-[10px] bg-[#1f6b4f] px-4 py-2 text-sm font-semibold text-white">Try again</button>
    </div>
  );
}
