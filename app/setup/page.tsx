import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ProcessorSetupForm } from "@/components/ProcessorSetupForm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ACCESS_COOKIE_NAME, hasPaidAccess } from "@/lib/access-control";
import { listBackupProcessors } from "@/lib/backup-processors";

export default async function SetupPage() {
  const cookieStore = await cookies();
  const accessEmail = cookieStore.get(ACCESS_COOKIE_NAME)?.value;

  if (!accessEmail || !(await hasPaidAccess(accessEmail))) {
    redirect("/");
  }

  const processors = await listBackupProcessors();

  return (
    <main className="mx-auto max-w-6xl space-y-7 px-6 py-10">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-slate-500">protected setup</p>
          <h1 className="mt-2 text-3xl font-semibold text-white">Backup Processor Configuration</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            Pre-wire processor credentials, webhook routes, and priority rules now so Stripe incidents do not interrupt checkout.
          </p>
        </div>
        <Link href="/dashboard" className="inline-flex h-10 items-center rounded-md bg-slate-800 px-4 text-sm font-medium">
          Back to Dashboard
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Webhook endpoint checklist</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-300">
          <p>1. Stripe health webhook: `POST /api/stripe/webhook` with `checkout.session.completed`, `account.updated`, and `charge.failed`.</p>
          <p>2. Square webhook: point to your payments ingestion endpoint and validate signature before forwarding into your order system.</p>
          <p>3. PayPal webhook: enable payment sale completion and denial events so routing confidence remains accurate.</p>
        </CardContent>
      </Card>

      <ProcessorSetupForm initialProcessors={processors} />
    </main>
  );
}
