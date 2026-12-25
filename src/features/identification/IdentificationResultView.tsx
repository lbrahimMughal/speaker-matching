"use client";

import Link from "next/link";
import { ArrowRight, Check, ShieldAlert, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { DownloadReportButton } from "@/components/shared/DownloadReportButton";
import { RecordingDetails } from "@/components/audio/RecordingDetails";
import { formatDateTime, formatScore } from "@/lib/format";
import type { AudioRecording, IdentificationResult } from "@/types";

export function IdentificationResultView({
  result,
  query,
  showQueryDetails = true,
}: {
  result: IdentificationResult;
  query: AudioRecording | null;
  showQueryDetails?: boolean;
}) {
  const accepted = result.decision === "identified";

  return (
    <div className="space-y-4" data-testid="identification-result">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge value={result.decision} />
        <StatusBadge value={result.status} />
        {result.scenarioId ? (
          <StatusBadge value={result.scenarioId} className="bg-muted text-foreground" />
        ) : null}
        <span className="text-xs text-muted-foreground">
          {formatDateTime(result.timestamp)} · {result.model} · {result.modelVersion}
        </span>
        <span className="text-xs text-muted-foreground">{result.collectionVersion}</span>
      </div>

      <Alert variant={accepted ? "success" : result.decision === "inconclusive" ? "warning" : "destructive"}>
        {accepted ? <Check className="size-4" /> : <ShieldAlert className="size-4" />}
        <AlertTitle>
          {accepted
            ? "Simulated identification accepted"
            : result.decision === "no_acceptable_match"
              ? "No Acceptable Match"
              : "Inconclusive — no identity accepted"}
        </AlertTitle>
        <AlertDescription>{result.explanation}</AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>Ranked candidates</CardTitle>
          <CardDescription>
            Candidates sorted by simulated similarity. The top candidate is accepted only at or
            above the acceptance threshold of {formatScore(result.acceptanceThreshold)}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {result.candidates.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No candidates were produced for this job.
            </p>
          ) : (
            <ol className="space-y-3">
              {result.candidates.map((candidate) => (
                <li
                  key={candidate.speakerId}
                  data-testid={`candidate-${candidate.rank}`}
                  className="rounded-lg border border-border p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex size-6 items-center justify-center rounded-full bg-muted text-xs font-semibold tabular-nums">
                        {candidate.rank}
                      </span>
                      <div>
                        <p className="text-sm font-medium">{candidate.displayName}</p>
                        <p className="text-[11px] text-muted-foreground">{candidate.speakerId}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-semibold tabular-nums">
                        {formatScore(candidate.similarity)}
                      </span>
                      <StatusBadge value={candidate.accepted ? "identified" : "no_acceptable_match"} />
                    </div>
                  </div>

                  <div className="relative mt-3 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className={candidate.accepted ? "h-full bg-success" : "h-full bg-muted-foreground/60"}
                      style={{ width: `${candidate.similarity * 100}%` }}
                    />
                    <div
                      className="absolute inset-y-0 w-px bg-foreground"
                      style={{ left: `${result.acceptanceThreshold * 100}%` }}
                      aria-hidden
                    />
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span>
                      {candidate.referenceRecordingIds.length} reference recording
                      {candidate.referenceRecordingIds.length === 1 ? "" : "s"} ·{" "}
                      {candidate.similarity >= result.acceptanceThreshold
                        ? "at or above acceptance threshold"
                        : "below acceptance threshold"}
                    </span>
                    {candidate.topReferenceRecordingId ? (
                      <span className="font-mono">{candidate.topReferenceRecordingId}</span>
                    ) : null}
                  </div>

                  <div className="mt-2">
                    <Button asChild variant="link" size="sm" className="h-auto p-0 text-xs">
                      <Link href={`/speakers/${candidate.speakerId}`}>
                        View speaker profile
                        <ArrowRight className="size-3" />
                      </Link>
                    </Button>
                  </div>
                </li>
              ))}
            </ol>
          )}

          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <X className="size-3" />
            The highest-ranked speaker is never forced. An inconclusive query never produces an
            accepted identity.
          </p>
        </CardContent>
      </Card>

      {showQueryDetails && query ? (
        <Card>
          <CardHeader>
            <CardTitle>Query recording</CardTitle>
            <CardDescription>The unknown voice submitted for identification.</CardDescription>
          </CardHeader>
          <CardContent>
            <RecordingDetails recording={query} role="query" />
          </CardContent>
        </Card>
      ) : null}

      <div className="flex justify-end">
        <DownloadReportButton kind="identification" subjectId={result.identificationId} />
      </div>
    </div>
  );
}
