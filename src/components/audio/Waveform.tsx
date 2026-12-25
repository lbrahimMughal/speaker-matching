"use client";

import { cn } from "@/lib/utils";

export function Waveform({
  peaks,
  className,
  height = 72,
  progress,
  label = "Waveform",
}: {
  peaks: number[];
  className?: string;
  height?: number;
  progress?: number;
  label?: string;
}) {
  const safePeaks = peaks.length > 0 ? peaks : new Array(64).fill(0.1);
  const width = 600;
  const barWidth = width / safePeaks.length;
  const clampedProgress = progress === undefined ? undefined : Math.max(0, Math.min(1, progress));

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={cn("h-20 w-full rounded-md border border-border bg-muted/40", className)}
      style={{ height }}
    >
      {safePeaks.map((peak, index) => {
        const barHeight = Math.max(2, peak * (height - 8));
        const y = (height - barHeight) / 2;
        const played =
          clampedProgress !== undefined && index / safePeaks.length <= clampedProgress;
        return (
          <rect
            key={index}
            x={index * barWidth + barWidth * 0.15}
            y={y}
            width={barWidth * 0.7}
            height={barHeight}
            rx={Math.min(1.5, barWidth * 0.35)}
            className={played ? "fill-primary" : "fill-muted-foreground/50"}
          />
        );
      })}
      {clampedProgress !== undefined ? (
        <rect
          x={clampedProgress * width}
          y={0}
          width={1.5}
          height={height}
          className="fill-destructive"
        />
      ) : null}
    </svg>
  );
}
