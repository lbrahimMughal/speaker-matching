"use client";

import { useEffect, useRef, useState } from "react";
import { Upload, FileAudio, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { RecordingDetails } from "@/components/audio/RecordingDetails";
import { EmptyState } from "@/components/shared/States";
import { detectFormat, createObjectUrl, measureAudioFile, peaksForRecording, releaseObjectUrl } from "@/lib/audio";
import { services } from "@/services";
import type { AudioMeasurement, AudioRecording } from "@/types";

export type PanelSelection =
  | { kind: "fixture"; recordingId: string }
  | {
      kind: "upload";
      recording: AudioRecording;
      objectUrl: string;
      peaks: number[];
    }
  | null;

interface RecordingPickerProps {
  role: "reference" | "query";
  title: string;
  description: string;
  fixtures: AudioRecording[];
  selection: PanelSelection;
  onChange: (selection: PanelSelection) => void;
  disabled?: boolean;
  testId?: string;
}

function uploadQuality(decodable: boolean): AudioRecording["quality"] {
  if (!decodable) {
    return {
      usableSpeechSec: 0,
      speechPercent: 0,
      clipping: { detected: false, peakDbfs: null },
      noise: { detected: false, snrDb: null },
      status: "unsupported",
      rejectionReasons: [
        "The container format of this file is not accepted, or the browser could not decode it.",
      ],
      basis: "not_measured",
    };
  }
  return {
    usableSpeechSec: 0,
    speechPercent: 0,
    clipping: { detected: false, peakDbfs: null },
    noise: { detected: false, snrDb: null },
    status: "unknown",
    rejectionReasons: [],
    basis: "not_measured",
  };
}

export function RecordingPicker({
  role,
  title,
  description,
  fixtures,
  selection,
  onChange,
  disabled,
  testId,
}: RecordingPickerProps) {
  const [mode, setMode] = useState<"fixture" | "upload">(selection?.kind ?? "fixture");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (selection?.kind === "upload") {
        releaseObjectUrl(selection.objectUrl);
        void services.recordings.releaseUpload(selection.recording.recordingId);
      }
    };
    // Revoke only on unmount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fixtureId = selection?.kind === "fixture" ? selection.recordingId : "";
  const fixtureRecordings = fixtures;
  const selectedFixture =
    selection?.kind === "fixture"
      ? fixtures.find((item) => item.recordingId === selection.recordingId)
      : undefined;
  const activeRecording =
    selection?.kind === "upload" ? selection.recording : selectedFixture;

  async function handleFixtureChange(value: string) {
    setError(null);
    if (!value) {
      onChange(null);
      return;
    }
    onChange({ kind: "fixture", recordingId: value });
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setBusy(true);
    const { format, formatLabel, supported } = detectFormat(file.name);
    const objectUrl = createObjectUrl(file);
    const recordingId = `upl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    let measurement: AudioMeasurement | null = null;
    let peaks: number[] = [];

    if (supported) {
      try {
        measurement = await measureAudioFile(file);
        peaks = measurement.peaks;
      } catch {
        measurement = null;
        setError(
          "The browser could not decode this file, so it is treated as an unsupported audio format. No analysis was attempted.",
        );
      }
    }

    const decodable = supported && measurement !== null;
    const recording: AudioRecording = {
      recordingId,
      speakerId: null,
      speakerLabel: "Uploaded file (this session)",
      originalFilename: file.name,
      format: decodable ? format : "unknown",
      formatLabel: decodable
        ? formatLabel
        : supported
          ? `${formatLabel} (undecodable in browser)`
          : `${formatLabel} (unsupported)`,
      sampleRate: measurement?.sampleRate ?? 0,
      channels: measurement?.channels ?? 0,
      durationSec: measurement?.durationSec ?? 0,
      fileSizeBytes: file.size,
      source: "upload",
      designation: role,
      createdAt: new Date().toISOString(),
      playable: decodable,
      quality: uploadQuality(decodable),
      notes:
        "Local file loaded for inspection only. Metadata and waveform were produced with browser APIs.",
    };

    if (decodable) {
      recording.quality = {
        ...recording.quality,
        basis: "browser_measurement",
      };
    }

    if (selection?.kind === "upload") {
      releaseObjectUrl(selection.objectUrl);
      void services.recordings.releaseUpload(selection.recording.recordingId);
    }

    await services.recordings.registerUpload(recording);
    onChange({ kind: "upload", recording, objectUrl, peaks });
    setBusy(false);
  }

  function clearSelection() {
    if (selection?.kind === "upload") {
      releaseObjectUrl(selection.objectUrl);
      void services.recordings.releaseUpload(selection.recording.recordingId);
    }
    onChange(null);
    setError(null);
  }

  return (
    <Card data-testid={testId}>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-base">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          {selection ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Clear ${role} selection`}
              onClick={clearSelection}
              disabled={disabled}
            >
              <X className="size-4" />
            </Button>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Tabs value={mode} onValueChange={(value) => setMode(value as "fixture" | "upload")}>
          <TabsList>
            <TabsTrigger value="fixture">Demonstration fixture</TabsTrigger>
            <TabsTrigger value="upload">Upload a file</TabsTrigger>
          </TabsList>

          <TabsContent value="fixture" className="mt-3">
            <div className="space-y-2">
              <Label htmlFor={`fixture-${role}`}>
                {role === "reference" ? "Reference recording" : "Query recording"}
              </Label>
              <Select
                id={`fixture-${role}`}
                value={fixtureId}
                disabled={disabled}
                onChange={(event) => void handleFixtureChange(event.target.value)}
                data-testid={`fixture-select-${role}`}
              >
                <option value="">Select a recording…</option>
                <optgroup label="Reference recordings">
                  {fixtureRecordings
                    .filter((item) => item.designation === "reference")
                    .map((item) => (
                      <option key={item.recordingId} value={item.recordingId}>
                        {item.originalFilename} — {item.speakerLabel || "unassigned"}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Query recordings">
                  {fixtureRecordings
                    .filter((item) => item.designation === "query")
                    .map((item) => (
                      <option key={item.recordingId} value={item.recordingId}>
                        {item.originalFilename} — {item.speakerLabel || "unassigned"}
                      </option>
                    ))}
                </optgroup>
              </Select>
              {selectedFixture ? (
                <p className="text-[11px] text-muted-foreground">
                  {selectedFixture.quality.status === "unsupported"
                    ? "This fixture uses a deliberately unsupported container for the controlled-error scenario."
                    : "Fixture metadata is simulated but internally consistent across the whole application."}
                </p>
              ) : null}
            </div>
          </TabsContent>

          <TabsContent value="upload" className="mt-3">
            <div className="space-y-3">
              <input
                ref={fileRef}
                type="file"
                accept="audio/*,.wav,.mp3,.flac,.ogg,.m4a,.webm,.wma"
                className="sr-only"
                onChange={(event) => void handleFile(event.target.files?.[0])}
                data-testid={`file-input-${role}`}
              />
              <Button
                variant="outline"
                size="sm"
                disabled={disabled || busy}
                onClick={() => fileRef.current?.click()}
              >
                <Upload className="size-4" />
                {busy ? "Decoding…" : "Choose audio file"}
              </Button>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Files are inspected locally with browser APIs (duration, sample rate, channels and
                waveform). Nothing is uploaded, and no speaker-recognition decision is produced for
                an arbitrary file.
              </p>
            </div>
          </TabsContent>
        </Tabs>

        {error ? (
          <Alert variant="warning">
            <FileAudio className="size-4" />
            <AlertTitle>Unsupported audio</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {activeRecording ? (
          <RecordingDetails
            recording={activeRecording}
            objectUrl={selection?.kind === "upload" ? selection.objectUrl : undefined}
            peaks={
              selection?.kind === "upload"
                ? selection.peaks
                : activeRecording
                  ? peaksForRecording(activeRecording)
                  : undefined
            }
            role={role}
          />
        ) : (
          <EmptyState
            icon={<FileAudio className="size-6" />}
            title={`No ${role} recording selected`}
            description="Pick a predefined demonstration fixture or load a local file to inspect its metadata."
          />
        )}
      </CardContent>
    </Card>
  );
}
