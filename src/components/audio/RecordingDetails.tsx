"use client";

import { AudioPlayer } from "./AudioPlayer";
import { QualityPanel } from "./QualityPanel";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { formatBytes, formatDateTime, formatDuration } from "@/lib/format";
import { peaksForRecording } from "@/lib/audio";
import type { AudioRecording } from "@/types";

export function RecordingDetails({
  recording,
  objectUrl,
  peaks,
  role,
}: {
  recording: AudioRecording;
  objectUrl?: string;
  peaks?: number[];
  role: "reference" | "query";
}) {
  const resolvedPeaks = peaks ?? peaksForRecording(recording);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{recording.originalFilename}</p>
          <p className="text-xs text-muted-foreground">{recording.recordingId}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <StatusBadge value={role} className="uppercase" />
          <StatusBadge value={recording.quality.status} />
        </div>
      </div>

      <AudioPlayer
        objectUrl={objectUrl}
        peaks={resolvedPeaks}
        simulatedCaption={
          recording.source === "fixture"
            ? `${recording.recordingId} is a simulated recording fixture: no audio bytes are bundled with the prototype.`
            : undefined
        }
      />

      <div className="grid grid-cols-2 gap-x-4 text-xs">
        <div className="space-y-1.5">
          <p className="font-semibold uppercase tracking-wide text-muted-foreground">Technical</p>
          <div className="rounded-md border border-border p-2.5">
            <dl className="space-y-1">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Duration</dt>
                <dd className="tabular-nums">{formatDuration(recording.durationSec)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Sample rate</dt>
                <dd className="tabular-nums">{recording.sampleRate} Hz</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Channels</dt>
                <dd className="tabular-nums">{recording.channels}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Format</dt>
                <dd>{recording.formatLabel}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">File size</dt>
                <dd className="tabular-nums">{formatBytes(recording.fileSizeBytes)}</dd>
              </div>
            </dl>
          </div>
        </div>
        <div className="space-y-1.5">
          <p className="font-semibold uppercase tracking-wide text-muted-foreground">Provenance</p>
          <div className="rounded-md border border-border p-2.5">
            <dl className="space-y-1">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Speaker</dt>
                <dd className="truncate text-right">{recording.speakerLabel || "Unassigned"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Source</dt>
                <dd className="capitalize">{recording.source}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Designation</dt>
                <dd className="capitalize">{recording.designation}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Captured</dt>
                <dd>{formatDateTime(recording.createdAt)}</dd>
              </div>
              {recording.scenarioId ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Scenario</dt>
                  <dd>{recording.scenarioId}</dd>
                </div>
              ) : null}
            </dl>
          </div>
        </div>
      </div>

      <QualityPanel quality={recording.quality} />

      {recording.notes ? (
        <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          {recording.notes}
        </p>
      ) : null}
    </div>
  );
}
