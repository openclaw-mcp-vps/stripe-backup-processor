import { AlertTriangle, CheckCircle2, CircleSlash, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { BackupProcessorPublic } from "@/lib/types";

interface ProcessorCardProps {
  processor: BackupProcessorPublic;
}

function statusVariant(status: BackupProcessorPublic["status"]) {
  if (status === "ready") {
    return "success" as const;
  }

  if (status === "degraded") {
    return "warning" as const;
  }

  return "danger" as const;
}

function statusIcon(status: BackupProcessorPublic["status"]) {
  if (status === "ready") {
    return <CheckCircle2 className="h-4 w-4" />;
  }

  if (status === "degraded") {
    return <AlertTriangle className="h-4 w-4" />;
  }

  return <CircleSlash className="h-4 w-4" />;
}

export function ProcessorCard({ processor }: ProcessorCardProps) {
  return (
    <Card className="h-full border-slate-800 bg-slate-900/70">
      <CardHeader className="flex-row items-start justify-between space-y-0 pb-3">
        <div>
          <CardTitle className="text-base">{processor.displayName}</CardTitle>
          <p className="mt-1 text-xs uppercase tracking-wide text-slate-500">{processor.processor}</p>
        </div>
        <Badge variant={statusVariant(processor.status)} className="gap-1">
          {statusIcon(processor.status)}
          {processor.status}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-slate-300">
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Priority</span>
          <span className="font-semibold">#{processor.priority}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Fee estimate</span>
          <span className="font-semibold">{processor.feePercent.toFixed(2)}%</span>
        </div>
        <div className="rounded-md border border-slate-800 bg-slate-950/70 p-3 text-xs text-slate-400">
          <div className="mb-1 flex items-center gap-1 text-slate-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Webhook target
          </div>
          <p className="break-all">{processor.webhookUrl}</p>
        </div>
      </CardContent>
    </Card>
  );
}
