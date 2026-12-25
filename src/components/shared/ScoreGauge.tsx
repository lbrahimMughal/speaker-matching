"use client";

import { cn } from "@/lib/utils";
import { formatScore } from "@/lib/format";

export function ScoreGauge({
  score,
  threshold,
  label = "Simulated cosine similarity",
  tone = "auto",
}: {
  score: number | null;
  threshold?: number;
  label?: string;
  tone?: "auto" | "success" | "destructive" | "warning";
}) {
  if (score === null) {
    return (
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
        <div className="flex h-14 items-center justify-center rounded-md border border-dashed border-border text-xs text-muted-foreground">
          No similarity score was produced for this job.
        </div>
      </div>
    );
  }

  const resolvedTone =
    tone === "auto"
      ? threshold !== undefined
        ? score >= threshold
          ? "success"
          : "destructive"
        : "warning"
      : tone;
  const percent = Math.max(0, Math.min(1, score)) * 100;
  const thresholdPercent =
    threshold === undefined ? null : Math.max(0, Math.min(1, threshold)) * 100;
  const toneClass =
    resolvedTone === "success"
      ? "bg-success"
      : resolvedTone === "destructive"
        ? "bg-destructive"
        : "bg-warning";

  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {label}
          </p>
          <p className={cn("text-4xl font-semibold tabular-nums tracking-tight", toneClass)}>
            {formatScore(score)}
          </p>
        </div>
        {threshold !== undefined ? (
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Demonstration threshold</p>
            <p className="text-lg font-medium tabular-nums">{formatScore(threshold)}</p>
          </div>
        ) : null}
      </div>

      <div className="relative">
        <div className="relative h-4 w-full overflow-hidden rounded-full bg-muted">
          <div className={cn("absolute inset-y-0 left-0", toneClass)} style={{ width: `${percent}%` }} />
        </div>
        {thresholdPercent !== null ? (
          <div
            className="absolute -top-1 h-6 w-px bg-foreground"
            style={{ left: `${thresholdPercent}%` }}
            aria-hidden
          />
        ) : null}
        <div
          className="absolute -top-1.5 size-3 rounded-full border-2 border-background bg-foreground shadow"
          style={{ left: `calc(${percent}% - 6px)` }}
          aria-hidden
        />
      </div>

      <div className="flex justify-between text-[11px] tabular-nums text-muted-foreground">
        <span>0.000</span>
        <span>0.500</span>
        <span>1.000</span>
      </div>

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        This value is a <strong>simulated cosine similarity</strong> on a 0–1 scale. It is not the
        probability that the two recordings belong to the same person, and the threshold shown is a
        demonstration value that has not been calibrated with real samples.
      </p>
    </div>
  );
}
