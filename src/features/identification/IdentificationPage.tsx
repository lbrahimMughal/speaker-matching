"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, Fingerprint, Loader2, Upload } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/shared/PageHeader";
import { ErrorState, LoadingState, EmptyState } from "@/components/shared/States";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { RecordingDetails } from "@/components/audio/RecordingDetails";
import { ProcessingPanel } from "@/features/comparison/ProcessingPanel";
import { IdentificationResultView } from "./IdentificationResultView";
import { useAnalysisRunner } from "@/hooks/useAnalysisRunner";
import { useIdentificationResult, useMounted, useRecordings, useSettings } from "@/hooks/useQueries";
import { DEMO_SCENARIOS } from "@/mocks";
import { createObjectUrl, detectFormat, measureAudioFile, releaseObjectUrl } from "@/lib/audio";
import { services } from "@/services";
import type { AudioRecording } from "@/types";

export function IdentificationPage() {
  const mounted = useMounted();
  const recordingsQuery = useRecordings(mounted);
  const settingsQuery = useSettings(mounted);
  const runner = useAnalysisRunner();

  const [queryId, setQueryId] = useState("");
  const [upload, setUpload] = useState<{ recording: AudioRecording; objectUrl: string; peaks: number[] } | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [busyUpload, setBusyUpload] = useState(false);
  const [resultId, setResultId] = useState<string | null>(null);

  const resultQuery = useIdentificationResult(resultId ?? "", Boolean(resultId) && mounted);

  const fixtures = (recordingsQuery.data ?? []).filter((item) => item.source === "fixture");
  const queryFixtures = fixtures.filter((item) => item.designation === "query");
  const selectedFixture = fixtures.find((item) => item.recordingId === queryId) ?? null;
  const running = runner.job?.status === "running" || runner.job?.status === "queued";

  function clearUpload() {
    if (!upload) return;
    releaseObjectUrl(upload.objectUrl);
    void services.recordings.releaseUpload(upload.recording.recordingId);
    setUpload(null);
  }

  function selectFixture(id: string) {
    clearUpload();
    setQueryId(id);
    setBlocked(null);
    setResultId(null);
  }

  async function handleUpload(file: File | undefined) {
    if (!file) return;
    setBusyUpload(true);
    setBlocked(null);
    setResultId(null);
    const { format, formatLabel, supported } = detectFormat(file.name);
    const objectUrl = createObjectUrl(file);
    let measurement = null;
    try {
      if (supported) measurement = await measureAudioFile(file);
    } catch {
      measurement = null;
    }
    const decodable = supported && measurement !== null;
    const recording: AudioRecording = {
      recordingId: `upl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
      speakerId: null,
      speakerLabel: "Uploaded file (this session)",
      originalFilename: file.name,
      format: decodable ? format : "unknown",
      formatLabel: decodable ? formatLabel : `${formatLabel} (unsupported)`,
      sampleRate: measurement?.sampleRate ?? 0,
      channels: measurement?.channels ?? 0,
      durationSec: measurement?.durationSec ?? 0,
      fileSizeBytes: file.size,
      source: "upload",
      designation: "query",
      createdAt: new Date().toISOString(),
      playable: decodable,
      quality: {
        usableSpeechSec: 0,
        speechPercent: 0,
        clipping: { detected: false, peakDbfs: null },
        noise: { detected: false, snrDb: null },
        status: decodable ? "unknown" : "unsupported",
        rejectionReasons: decodable
          ? []
          : ["The container format of this file is not accepted, or the browser could not decode it."],
        basis: decodable ? "browser_measurement" : "not_measured",
      },
      notes: "Local file loaded for inspection only.",
    };
    clearUpload();
    setQueryId("");
    await services.recordings.registerUpload(recording);
    setUpload({ recording, objectUrl, peaks: measurement?.peaks ?? [] });
    setBusyUpload(false);
  }

  async function handleRun() {
    setBlocked(null);
    setResultId(null);
    if (upload) {
      setBlocked(
        "Speaker identification is not performed for arbitrary uploaded recordings in Demo Mode, so no candidate ranking or identity decision will be produced. Real identification requires the future inference backend.",
      );
      return;
    }
    if (!selectedFixture) {
      setBlocked("Select a predefined query recording before running identification.");
      return;
    }
    const scenario = DEMO_SCENARIOS.find(
      (item) => item.kind === "identification" && item.queryRecordingId === selectedFixture.recordingId,
    );
    const outcome = await runner.run({
      type: "identification",
      queryRecordingId: selectedFixture.recordingId,
      scenarioId: scenario?.scenarioId,
    });
    if (outcome?.resultId) setResultId(outcome.resultId);
  }

  function handleClosePanel() {
    runner.reset();
  }

  const activeRecording = upload?.recording ?? selectedFixture;

  if (!mounted || recordingsQuery.isLoading || settingsQuery.isLoading) {
    return (
      <AppShell>
        <PageHeader title="Speaker identification" description="1:N candidate ranking." />
        <LoadingState label="Loading enrollment collection…" />
      </AppShell>
    );
  }

  if (recordingsQuery.isError) {
    return (
      <AppShell>
        <PageHeader title="Speaker identification" />
        <ErrorState
          title="Recordings could not be loaded"
          message={recordingsQuery.error instanceof Error ? recordingsQuery.error.message : undefined}
          onRetry={() => recordingsQuery.refetch()}
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Workflow 2 · identification (1:N, open set)"
        title="Speaker identification"
        description="Compare one query against the whole enrolled demonstration collection, rank the candidates and apply the configured no-match rule."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/history">Job history</Link>
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Scenario shortcuts</CardTitle>
          <CardDescription>
            Jump straight to a deterministic query. SC-03 demonstrates an unseen speaker.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => selectFixture("rec_casey_qry_01")}
            data-testid="scenario-SC-03"
          >
            <Badge variant="secondary" className="mr-1">
              SC-03
            </Badge>
            Unseen speaker (reject all)
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => selectFixture("rec_alex_qry_01")}
            data-testid="scenario-identified"
          >
            Enrolled query (Alex Morgan)
          </Button>
          <Button variant="outline" size="sm" onClick={() => selectFixture("rec_jordan_qry_01")}>
            Enrolled query (Jordan Lee)
          </Button>
          <Button variant="outline" size="sm" onClick={() => selectFixture("rec_taylor_qry_01")}>
            Enrolled query (Taylor Reed)
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Query selection</CardTitle>
            <CardDescription>Choose a predefined query or load a local file.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="identification-query">Predefined query recording</Label>
              <Select
                id="identification-query"
                value={queryId}
                disabled={running}
                onChange={(event) => selectFixture(event.target.value)}
                data-testid="identification-query-select"
              >
                <option value="">Select a query recording…</option>
                {queryFixtures.map((item) => (
                  <option key={item.recordingId} value={item.recordingId}>
                    {item.originalFilename} — {item.speakerLabel}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-2">
              <input
                id="identification-upload"
                type="file"
                accept="audio/*,.wav,.mp3,.flac,.ogg,.m4a,.webm,.wma"
                className="sr-only"
                onChange={(event) => void handleUpload(event.target.files?.[0])}
                data-testid="identification-file-input"
              />
              <Button
                variant="outline"
                size="sm"
                asChild
                disabled={running || busyUpload}
              >
                <label htmlFor="identification-upload" className="cursor-pointer">
                  <Upload className="size-4" />
                  {busyUpload ? "Decoding…" : "Load local file instead"}
                </label>
              </Button>
              <p className="text-[11px] text-muted-foreground">
                Local files are inspected with browser APIs only and are never submitted for
                recognition in Demo Mode.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => void handleRun()}
                disabled={running || (!selectedFixture && !upload)}
                data-testid="run-identification"
              >
                {running ? <Loader2 className="size-4 animate-spin" /> : <Fingerprint className="size-4" />}
                {running ? "Identifying…" : "Identify speaker"}
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href="/speakers">View enrollment collection</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Selected query</CardTitle>
            <CardDescription>Quality information is validated before scoring.</CardDescription>
          </CardHeader>
          <CardContent>
            {activeRecording ? (
              <RecordingDetails
                recording={activeRecording}
                objectUrl={upload?.objectUrl}
                peaks={upload?.peaks}
                role="query"
              />
            ) : (
              <EmptyState
                icon={<Fingerprint className="size-6" />}
                title="No query selected"
                description="Pick one of the predefined query recordings to see the ranked candidate list."
              />
            )}
          </CardContent>
        </Card>
      </div>

      {blocked ? (
        <Alert variant="warning" data-testid="identification-blocked">
          <AlertCircle className="size-4" />
          <AlertTitle>Identification not started</AlertTitle>
          <AlertDescription>{blocked}</AlertDescription>
        </Alert>
      ) : null}

      {resultId && resultQuery.data ? (
        <IdentificationResultView
          result={resultQuery.data}
          query={
            (recordingsQuery.data ?? []).find(
              (item) => item.recordingId === resultQuery.data?.queryRecordingId,
            ) ?? null
          }
        />
      ) : null}

      {resultId && resultQuery.isLoading ? <LoadingState label="Loading result…" /> : null}

      <ProcessingPanel
        job={runner.job}
        onCancel={runner.cancel}
        onClose={handleClosePanel}
        hasResult={Boolean(resultId)}
      />
    </AppShell>
  );
}
