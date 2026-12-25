"use client";

import {
  Ban,
  CheckCircle2,
  Circle,
  Loader2,
  MinusCircle,
  XCircle,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import type { AnalysisJob, PipelineStage } from "@/types";

function StageIcon({ status }: { status: PipelineStage["status"] }) {
  const className = "size-4 shrink-0";
  switch (status) {
    case "running":
      return <Loader2 className={cn(className, "animate-spin text-info")} />;
    case "done":
      return <CheckCircle2 className={cn(className, "text-success")} />;
    case "failed":
      return <XCircle className={cn(className, "text-destructive")} />;
    case "skipped":
      return <MinusCircle className={cn(className, "text-muted-foreground")} />;
    default:
      return <Circle className={cn(className, "text-muted-foreground/50")} />;
  }
}

export function ProcessingPanel({
  job,
  onCancel,
  onClose,
  hasResult,
}: {
  job: AnalysisJob | null;
  onCancel: () => void;
  onClose: () => void;
  hasResult?: boolean;
}) {
  if (!job) return null;
  const active = job.status === "running" || job.status === "queued";
  const cancelled = job.status === "cancelled";
  const failed = job.status === "failed";

  return (
    <Dialog
      open
      onClose={onClose}
      closable={!active}
      title={job.type === "verification" ? "Running speaker verification" : "Running speaker identification"}
      description="All stages below are simulated. No neural network inference is executed."
      className="max-w-xl"
      footer={
        active ? (
          <Button variant="outline" onClick={onCancel} data-testid="cancel-job">
            <Ban className="size-4" />
            Cancel job
          </Button>
        ) : (
          <>
            {cancelled ? (
              <p className="mr-auto text-xs text-muted-foreground">
                Cancelled jobs can never complete afterwards.
              </p>
            ) : null}
            <Button onClick={onClose} data-testid="close-job">
              {hasResult ? "View results" : "Close"}
            </Button>
          </>
        )
      }
    >
      <div className="space-y-4" data-testid="processing-panel">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium capitalize">{job.status}</span>
            <span className="tabular-nums text-muted-foreground">{job.progress}%</span>
          </div>
          <Progress value={job.progress} />
        </div>

        <ol className="space-y-1.5">
          {job.stages.map((stage, index) => (
            <li
              key={stage.key}
              data-testid={`stage-${stage.key}`}
              className={cn(
                "flex items-start gap-3 rounded-md border px-3 py-2",
                stage.status === "running"
                  ? "border-info/40 bg-info/10"
                  : stage.status === "failed"
                    ? "border-destructive/40 bg-destructive/10"
                    : "border-border",
              )}
            >
              <span className="mt-0.5 flex items-center gap-2">
                <span className="w-4 text-[11px] tabular-nums text-muted-foreground">{index + 1}</span>
                <StageIcon status={stage.status} />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-medium">{stage.label}</span>
                <span className="block text-[11px] leading-relaxed text-muted-foreground">
                  {stage.detail}
                </span>
              </span>
            </li>
          ))}
        </ol>

        {job.error ? (
          <Alert variant={failed ? "destructive" : "warning"}>
            <XCircle className="size-4" />
            <AlertTitle>Controlled failure · {job.error.code}</AlertTitle>
            <AlertDescription>{job.error.message}</AlertDescription>
          </Alert>
        ) : null}

        {cancelled ? (
          <Alert variant="warning">
            <Ban className="size-4" />
            <AlertTitle>Job cancelled</AlertTitle>
            <AlertDescription>
              The pipeline stopped before persisting any result. A cancelled job cannot complete
              afterwards.
            </AlertDescription>
          </Alert>
        ) : null}
      </div>
    </Dialog>
  );
}
