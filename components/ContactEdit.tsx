"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon } from "@/components/Icons";

export function ContactEdit({ phone, location }: { phone: string; location: string }) {
  const router = useRouter();
  const [value, setValue] = useState({ phone, location });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/employees/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(value),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) { setError(data.error ?? "Could not save"); return; }
      setMessage("Contact details saved");
      router.refresh();
    } catch {
      setError("Could not save your details");
    } finally {
      setBusy(false);
    }
  }

  const field = "w-full rounded-[10px] border border-[#d9ded9] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#1f6b4f] focus:ring-2 focus:ring-[#1f6b4f]/15";
  return (
    <form onSubmit={submit} className="mt-5 space-y-3 border-t border-[#edf0ec] pt-5">
      <h3 className="text-[13px] font-semibold text-[#1c2620]">Your contact details</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs text-[#6b776f]">Phone
          <input aria-label="Phone" value={value.phone} onChange={(e) => setValue({ ...value, phone: e.target.value })} maxLength={40} className={`${field} mt-1`} />
        </label>
        <label className="text-xs text-[#6b776f]">Location
          <input aria-label="Location" value={value.location} onChange={(e) => setValue({ ...value, location: e.target.value })} maxLength={80} className={`${field} mt-1`} />
        </label>
      </div>
      {error && <p role="alert" className="text-xs text-[#a33]">{error}</p>}
      {message && <p className="flex items-center gap-1 text-xs font-medium text-[#1f6b4f]"><CheckIcon className="h-3.5 w-3.5" />{message}</p>}
      <button type="submit" disabled={busy} className="rounded-[10px] bg-[#1f6b4f] px-4 py-2 text-[13px] font-semibold text-white disabled:opacity-60">{busy ? "Saving…" : "Save details"}</button>
    </form>
  );
}
