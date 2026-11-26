"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertIcon, LockIcon, MailIcon } from "@/components/Icons";

type Props = { mode: "login" | "register" };

export function AuthForm({ mode }: Props) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isRegister = mode === "register";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const common = {
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
    };
    const payload = isRegister
      ? {
          ...common,
          name: String(form.get("name") ?? ""),
          jobTitle: String(form.get("jobTitle") ?? "Team Member"),
          department: String(form.get("department") ?? "Engineering"),
          startDate: String(form.get("startDate") ?? ""),
        }
      : common;

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Something went wrong");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const field =
    "w-full rounded-[10px] border border-[#d9ded9] bg-white px-3.5 py-2.5 text-sm text-[#1c2620] outline-none transition placeholder:text-[#9aa69d] focus:border-[#1f6b4f] focus:ring-2 focus:ring-[#1f6b4f]/15";
  const label = "mb-1.5 block text-[13px] font-medium text-[#33443a]";

  return (
    <main className="flex min-h-screen">
      <section className="hidden w-[42%] flex-col justify-between bg-[#163b2e] px-12 py-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#e9f3ec] text-[#163b2e]">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round"><path d="M12 3.5 5 21l7-4.2L19 21 12 3.5Z" /></svg>
          </span>
          <span className="text-lg font-semibold tracking-tight">Northstar HRIS</span>
        </div>
        <div className="max-w-md">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#8fc0a5]">People operations</p>
          <h2 className="text-4xl leading-tight font-semibold tracking-tight">Everything your team needs, in one considered workspace.</h2>
          <p className="mt-5 text-[15px] leading-relaxed text-[#bcd2c4]">Records, time off, performance, documents and onboarding — connected and quietly powerful.</p>
          <div className="mt-10 grid grid-cols-3 gap-4 border-t border-white/15 pt-6 text-sm text-[#bcd2c4]">
            <div><strong className="block text-xl font-semibold text-white">48</strong>People</div>
            <div><strong className="block text-xl font-semibold text-white">7</strong>Teams</div>
            <div><strong className="block text-xl font-semibold text-white">100%</strong>In-house</div>
          </div>
        </div>
        <p className="text-xs text-[#8fc0a5]">Reference implementation · simulated integrations</p>
      </section>

      <section className="flex flex-1 items-center justify-center bg-[#f7f8f6] px-5 py-12">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#1f6b4f] text-white">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round"><path d="M12 3.5 5 21l7-4.2L19 21 12 3.5Z" /></svg>
            </span>
            <span className="font-semibold text-[#152a20]">Northstar HRIS</span>
          </div>

          <h1 className="text-[28px] font-semibold tracking-tight text-[#152a20]">
            {isRegister ? "Create your account" : "Welcome back"}
          </h1>
          <p className="mt-1.5 text-sm text-[#6b776f]">
            {isRegister ? "Join your organisation's directory." : "Sign in to your people workspace."}
          </p>

          <form onSubmit={submit} className="mt-7 space-y-4 rounded-2xl border border-[#e2e6e1] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,28,0.04)]">
            {isRegister && (
              <>
                <div>
                  <label htmlFor="name" className={label}>Full name</label>
                  <input id="name" name="name" required minLength={2} maxLength={80} autoComplete="name" placeholder="Jordan Ellis" className={field} />
                </div>
                <div>
                  <label htmlFor="jobTitle" className={label}>Job title</label>
                  <input id="jobTitle" name="jobTitle" required minLength={2} maxLength={100} placeholder="Product Designer" className={field} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="department" className={label}>Department</label>
                    <select id="department" name="department" defaultValue="Engineering" className={field}>
                      {["Engineering", "Design", "Product", "Sales", "Marketing", "People Ops", "Finance"].map((d) => <option key={d}>{d}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="startDate" className={label}>Start date</label>
                    <input id="startDate" name="startDate" type="date" required defaultValue="2026-01-05" className={field} />
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor="email" className={label}>Work email</label>
              <div className="relative">
                <MailIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8c988f]" />
                <input id="email" name="email" type="email" required autoComplete="email" placeholder="you@company.com" className={`${field} pl-9`} />
              </div>
            </div>

            <div>
              <label htmlFor="password" className={label}>Password</label>
              <div className="relative">
                <LockIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8c988f]" />
                <input id="password" name="password" type="password" required minLength={isRegister ? 8 : 1} autoComplete={isRegister ? "new-password" : "current-password"} placeholder={isRegister ? "At least 8 characters" : "Your password"} className={`${field} pl-9`} />
              </div>
            </div>

            {error && (
              <p role="alert" className="flex items-start gap-2 rounded-[10px] bg-[#fff3ee] px-3 py-2.5 text-[13px] text-[#9c3d1e]">
                <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" /> {error}
              </p>
            )}

            <button type="submit" disabled={busy} className="w-full rounded-[10px] bg-[#1f6b4f] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#18563f] disabled:cursor-not-allowed disabled:opacity-60">
              {busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[#6b776f]">
            {isRegister ? "Already have an account? " : "New to Northstar? "}
            <Link href={isRegister ? "/login" : "/register"} className="font-semibold text-[#1f6b4f] hover:underline">
              {isRegister ? "Sign in" : "Create an account"}
            </Link>
          </p>

          {!isRegister && (
            <div className="mt-7 rounded-xl border border-[#e2e6e1] bg-white/70 p-4 text-xs leading-relaxed text-[#6b776f]">
              <p className="mb-2 font-semibold text-[#33443a]">Demo accounts · password <code className="rounded bg-[#eef1ed] px-1">password123</code></p>
              <p>Admin — dana.whitfield@northstar.example</p>
              <p>Manager — priya.raghunathan@northstar.example</p>
              <p>Employee — wei.chen@northstar.example</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
