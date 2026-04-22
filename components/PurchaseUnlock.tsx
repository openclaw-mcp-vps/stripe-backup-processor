"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, LockKeyhole, ShieldCheck } from "lucide-react";

const unlockSchema = z.object({
  email: z.string().email("Use the email from your Stripe receipt")
});

type UnlockFormValues = z.infer<typeof unlockSchema>;

export function PurchaseUnlock() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const form = useForm<UnlockFormValues>({
    resolver: zodResolver(unlockSchema),
    defaultValues: {
      email: ""
    }
  });

  async function onSubmit(values: UnlockFormValues) {
    setError(null);
    setSuccess(null);

    const response = await fetch("/api/access/unlock", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(values)
    });

    const data = (await response.json()) as { message?: string; error?: string };

    if (!response.ok) {
      setError(data.error ?? "Unable to unlock dashboard access.");
      return;
    }

    setSuccess(data.message ?? "Access granted.");
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <section className="rounded-2xl border border-[#263040] bg-[#111827]/70 p-6 shadow-[0_0_0_1px_rgba(255,255,255,0.02)] backdrop-blur">
      <div className="mb-4 flex items-center gap-2 text-sm text-[#9fb0c3]">
        <LockKeyhole className="h-4 w-4" />
        Already purchased? Unlock your dashboard
      </div>
      <form className="space-y-3" onSubmit={form.handleSubmit(onSubmit)}>
        <label className="block text-sm text-[#9fb0c3]" htmlFor="email">
          Purchase email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="founder@company.com"
          className="w-full rounded-xl border border-[#334155] bg-[#0d1117] px-4 py-2.5 text-[#e6edf3] outline-none ring-[#00c2a8] transition focus:ring-2"
          {...form.register("email")}
        />
        {form.formState.errors.email ? (
          <p className="text-sm text-[#ff6b6b]">{form.formState.errors.email.message}</p>
        ) : null}
        {error ? <p className="text-sm text-[#ff6b6b]">{error}</p> : null}
        {success ? (
          <p className="flex items-center gap-2 text-sm text-[#7ee787]">
            <ShieldCheck className="h-4 w-4" />
            {success}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={form.formState.isSubmitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#00c2a8] px-4 py-2.5 font-semibold text-[#052d27] transition hover:bg-[#18d6bd] disabled:opacity-60"
        >
          {form.formState.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Unlock Dashboard
        </button>
      </form>
      <p className="mt-3 text-xs text-[#7f8ea3]">
        Access is granted automatically after Stripe webhook confirmation. Use the same email from your checkout receipt.
      </p>
    </section>
  );
}
