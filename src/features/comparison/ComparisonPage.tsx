"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, GitCompareArrows, Layers, Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/shared/PageHeader";
import { LoadingState, ErrorState } from "@/components/shared/States";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { RecordingPicker, type PanelSelection } from "./RecordingPicker";
import { ProcessingPanel } from "./ProcessingPanel";
import { useAnalysisRunner } from "@/hooks/useAnalysisRunner";
import { useMounted } from "@/hooks/useMounted";
import { useRecordings, useSettings } from "@/hooks/useQueries";
import { DEMO_SCENARIOS } from "@/mocks";

export function ComparisonPage() {
  const router = useRouter();
  const mounted = useMounted();
  const recordingsQuery = useRecordings(mounted);
  const settingsQuery = useSettings(mounted);
  const runner = useAnalysisRunner();

  const [reference, setReference] = useState<PanelSelection>(null);
  const [query, setQuery] = useState<PanelSelection>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [resultHref, setResultHref] = useState<string | null>(null);

  const fixtures = (recordingsQuery.data ?? []).filter((item) => item.source === "fixture");
  const running = runner.job?.status === "running" || runner.job?.status === "queued";

  function loadScenario(scenarioId: string) {
    const scenario = DEMO_SCENARIOS.find((item) => item.scenarioId === scenarioId);
    if (!scenario || !scenario.referenceRecordingId) return;
    setBlocked(null);
    setReference({ kind: "fixture", recordingId: scenario.referenceRecordingId });
    setQuery({ kind: "fixture", recordingId: scenario.queryRecordingId });
  }

  function uploadNotice(selections: PanelSelection[]): string | null {
    const uploads = selections.filter(
      (item): item is Extract<PanelSelection, { kind: "upload" }> => item?.kind === "upload",
    );
    if (uploads.length === 0) return null;
    const unsupported = uploads.filter((item) => item.recording.quality.status === "unsupported");
    const formatNote =
      unsupported.length > 0
        ? ` ${unsupported.map((item) => item.recording.originalFilename).join(", ")} could not be decoded or uses an unsupported container, so it is rejected before any analysis.`
        : "";
    return (
      "Speaker recognition is not performed for arbitrary uploaded recordings in Demo Mode, so no similarity score or identity decision will be produced. " +
      "Metadata inspection and local playback remain available. Real matching requires the future inference backend." +
      formatNote
    );
  }

  async function handleCompare() {
    setBlocked(null);
    setResultHref(null);
    if (!reference || !query) {
      setBlocked("Select both a reference recording and a query recording before comparing.");
      return;
    }
    const notice = uploadNotice([reference, query]);
    if (notice) {
      setBlocked(notice);
      return;
    }
    if (reference.kind !== "fixture" || query.kind !== "fixture") return;

    const scenario = DEMO_SCENARIOS.find(
      (item) =>
        item.referenceRecordingId === reference.recordingId &&
        item.queryRecordingId === query.recordingId,
    );
    const outcome = await runner.run({
      type: "verification",
      referenceRecordingId: reference.recordingId,
      queryRecordingId: query.recordingId,
      scenarioId: scenario?.scenarioId,
    });
    if (outcome?.resultId) setResultHref(`/comparison/${outcome.resultId}`);
  }

  function handleClosePanel() {
    const href = resultHref;
    runner.reset();
    setResultHref(null);
    if (href) router.push(href);
  }

  if (!mounted || recordingsQuery.isLoading || settingsQuery.isLoading) {
    return (
      <AppShell>
        <PageHeader title="Speaker verification" description="Comparing two recordings." />
        <LoadingState label="Loading recordings…" />
      </AppShell>
    );
  }

  if (recordingsQuery.isError) {
    return (
      <AppShell>
        <PageHeader title="Speaker verification" />
        <ErrorState
          title="Recordings could not be loaded"
          message={
            recordingsQuery.error instanceof Error ? recordingsQuery.error.message : undefined
          }
          onRetry={() => recordingsQuery.refetch()}
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Workflow 1 · verification (1:1)"
        title="Speaker verification"
        description="Select a reference recording and a query recording, then run the simulated analysis pipeline to decide whether they are consistent with the same speaker."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/history">
              <Layers className="size-4" />
              Job history
            </Link>
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Demonstration scenarios</CardTitle>
          <CardDescription>
            Load a predefined pair to guarantee a deterministic, reproducible outcome.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {DEMO_SCENARIOS.filter((item) => item.kind !== "identification").map((scenario) => (
            <Button
              key={scenario.scenarioId}
              variant="outline"
              size="sm"
              onClick={() => loadScenario(scenario.scenarioId)}
              data-testid={`scenario-${scenario.scenarioId}`}
            >
              <Badge variant="secondary" className="mr-1">
                {scenario.scenarioId}
              </Badge>
              {scenario.title}
            </Button>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <RecordingPicker
          role="reference"
          title="Reference recording"
          description="The enrolled, trusted side of the comparison."
          fixtures={fixtures}
          selection={reference}
          onChange={setReference}
          disabled={running}
          testId="panel-reference"
        />
        <RecordingPicker
          role="query"
          title="Query recording"
          description="The unknown side of the comparison. Clearly distinguished from the reference."
          fixtures={fixtures}
          selection={query}
          onChange={setQuery}
          disabled={running}
          testId="panel-query"
        />
      </div>

      {blocked ? (
        <Alert variant="warning" data-testid="blocked-notice">
          <AlertCircle className="size-4" />
          <AlertTitle>Comparison not started</AlertTitle>
          <AlertDescription>{blocked}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3">
        <div className="space-y-0.5">
          <p className="text-sm font-medium">Compare speakers</p>
          <p className="text-xs text-muted-foreground">
            Runs ten simulated stages, then stores the demonstration result in the local history.
            Thresholds come from{" "}
            <Link href="/settings" className="underline underline-offset-2">
              settings
            </Link>
            .
          </p>
        </div>
        <div className="flex items-center gap-2">
          {runner.job && !running ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                runner.reset();
                setResultHref(null);
              }}
            >
              Dismiss
            </Button>
          ) : null}
          <Button
            onClick={() => void handleCompare()}
            disabled={running || !reference || !query}
            data-testid="compare-button"
          >
            {running ? <Loader2 className="size-4 animate-spin" /> : <GitCompareArrows className="size-4" />}
            {running ? "Comparing…" : "Compare speakers"}
          </Button>
        </div>
      </div>

      <ProcessingPanel
        job={runner.job}
        onCancel={runner.cancel}
        onClose={handleClosePanel}
        hasResult={Boolean(resultHref)}
      />
    </AppShell>
  );
}
