"use client";

import { AlertTriangle, Check, CircleSlash, Gauge, Waves } from "lucide-react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { formatDuration } from "@/lib/format";
import type { AudioQuality } from "@/types";
import { cn } from "@/lib/utils";

const BASIS_LABEL: Record<AudioQuality["basis"], string> = {
  fixture_metadata: "Fixture metadata (simulated)",
  browser_measurement: "Measured in browser",
  not_measured: "Not measured in Demo Mode",
};

function Row({ label, value, tone }: { label: string; value: string; tone?: "ok" | "bad" | "warn" }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/60 py-1.5 last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span
        className={cn(
          "text-xs font-medium tabular-nums",
          tone === "bad" && "text-destructive",
          tone === "warn" && "text-warning",
          tone === "ok" && "text-success",
        )}
      >
        {value}
      </span>
    </div>
  );
}

export function QualityPanel({ quality, className }: { quality: AudioQuality; className?: string }) {
  const blocking =
    quality.status === "insufficient_speech" ||
    quality.status === "poor" ||
    quality.status === "unsupported";

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Audio quality
        </p>
        <StatusBadge value={quality.status} />
      </div>

      <div>
        <Row
          label="Usable speech duration"
          value={formatDuration(quality.usableSpeechSec)}
          tone={quality.status === "insufficient_speech" ? "bad" : undefined}
        />
        <Row
          label="Speech coverage"
          value={`${Math.round(quality.speechPercent * 100)}%`}
          tone={quality.speechPercent < 0.4 ? "warn" : undefined}
        />
        <Row
          label="Clipping"
          value={
            quality.clipping.detected
              ? `detected${quality.clipping.peakDbfs !== null ? ` (${quality.clipping.peakDbfs.toFixed(1)} dBFS)` : ""}`
              : quality.clipping.peakDbfs !== null
                ? `not detected (${quality.clipping.peakDbfs.toFixed(1)} dBFS)`
                : "not assessed"
          }
          tone={quality.clipping.detected ? "bad" : undefined}
        />
        <Row
          label="Noise"
          value={
            quality.noise.detected
              ? `detected${quality.noise.snrDb !== null ? ` (SNR ${quality.noise.snrDb.toFixed(1)} dB)` : ""}`
              : quality.noise.snrDb !== null
                ? `not detected (SNR ${quality.noise.snrDb.toFixed(1)} dB)`
                : "not assessed"
          }
          tone={quality.noise.detected ? "bad" : undefined}
        />
        <Row label="Quality basis" value={BASIS_LABEL[quality.basis]} />
      </div>

      {quality.status === "unknown" ? (
        <div className="flex items-start gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          <CircleSlash className="mt-0.5 size-3.5 shrink-0" />
          <span>
            Noise, clipping and speech coverage are not measured for this recording in Demo Mode, so
            no quality claim is made.
          </span>
        </div>
      ) : null}

      {blocking && quality.rejectionReasons.length > 0 ? (
        <div className="space-y-1 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-destructive">
            <AlertTriangle className="size-3.5" />
            Rejection reasons
          </p>
          <ul className="list-inside list-disc space-y-0.5 text-xs text-foreground">
            {quality.rejectionReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {!blocking && quality.status !== "unknown" ? (
        <p className="flex items-center gap-1.5 text-xs text-success">
          <Check className="size-3.5" />
          Passes the demonstration quality gate.
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Gauge className="size-3" /> quality gate: {blocking || quality.status === "unknown" ? "blocked" : "passed"}
        </span>
        <span className="inline-flex items-center gap-1">
          <Waves className="size-3" /> basis: {BASIS_LABEL[quality.basis].toLowerCase()}
        </span>
      </div>
    </div>
  );
}
