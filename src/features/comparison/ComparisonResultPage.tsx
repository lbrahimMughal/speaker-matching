"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock, Cpu } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/shared/PageHeader";
import { ErrorState, LoadingState } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ScoreGauge } from "@/components/shared/ScoreGauge";
import { DownloadReportButton } from "@/components/shared/DownloadReportButton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from "@/components/ui/table";
import { RecordingDetails } from "@/components/audio/RecordingDetails";
import { useMounted } from "@/hooks/useMounted";
import { useRecordings, useVerificationResult } from "@/hooks/useQueries";
import { formatDateTime } from "@/lib/format";

export function ComparisonResultPage({ id }: { id: string }) {
  const mounted = useMounted();
  const router = useRouter();
  const resultQuery = useVerificationResult(id, mounted);
  const recordingsQuery = useRecordings(mounted);

  if (!mounted || resultQuery.isLoading || recordingsQuery.isLoading) {
    return (
      <AppShell>
        <PageHeader title="Comparison result" />
        <LoadingState label="Loading comparison result…" />
      </AppShell>
    );
  }

  if (resultQuery.isError || !resultQuery.data) {
    return (
      <AppShell>
        <PageHeader title="Comparison result" />
        <ErrorState
          title="This comparison result is not available"
          message={
            resultQuery.error instanceof Error
              ? resultQuery.error.message
              : "The record may have been removed by a demonstration reset or a speaker deletion."
          }
          onRetry={() => resultQuery.refetch()}
        />
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/history">Back to history</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/comparison">New comparison</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const result = resultQuery.data;
  const recordings = recordingsQuery.data ?? [];
  const reference = recordings.find((item) => item.recordingId === result.referenceRecordingId) ?? null;
  const query = recordings.find((item) => item.recordingId === result.queryRecordingId) ?? null;

  return (
    <AppShell>
      <PageHeader
        eyebrow={`Comparison ${result.comparisonId}`}
        title="Verification result"
        description="Simulated two-file speaker verification outcome."
        actions={
          <>
            <Button variant="ghost" size="sm" onClick={() => router.push("/comparison")}>
              <ArrowLeft className="size-4" />
              New comparison
            </Button>
            <DownloadReportButton kind="verification" subjectId={result.comparisonId} />
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge value={result.decision} />
        <StatusBadge value={result.status} />
        {result.scenarioId ? <StatusBadge value={result.scenarioId} className="bg-muted text-foreground" /> : null}
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Clock className="size-3.5" />
          {formatDateTime(result.timestamp)}
        </span>
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Cpu className="size-3.5" />
          {result.model} · {result.modelVersion}
        </span>
      </div>

      <Alert variant={result.status === "failed" ? "destructive" : "info"}>
        <AlertTitle>
          {result.status === "failed" ? "Controlled failure" : "Supporting explanation"}
        </AlertTitle>
        <AlertDescription>{result.explanation}</AlertDescription>
      </Alert>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Outcome</CardTitle>
            <CardDescription>Score, threshold and decision rule.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <ScoreGauge
              score={result.similarity}
              threshold={result.threshold}
              tone={result.decision === "match" ? "success" : result.decision === "non_match" ? "destructive" : "warning"}
            />
            <Table>
              <TableBody>
                <TableRow>
                  <TableHead className="border-0">Decision</TableHead>
                  <TableCell className="text-right">
                    <StatusBadge value={result.decision} />
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableHead className="border-0">Demonstration threshold</TableHead>
                  <TableCell className="text-right tabular-nums">
                    {result.threshold.toFixed(3)}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableHead className="border-0">Quality gate</TableHead>
                  <TableCell className="text-right">
                    <StatusBadge value={result.qualityGatePassed ? "passed" : "failed"} />
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableHead className="border-0">Model version</TableHead>
                  <TableCell className="text-right font-mono text-xs">
                    {result.modelVersion}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableHead className="border-0">Processing status</TableHead>
                  <TableCell className="text-right">
                    <StatusBadge value={result.status} />
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Cosine similarity multiplied by 100 is not the probability that two recordings belong
              to the same person. The threshold is a demonstration value; operational thresholds
              must be calibrated on independent same-speaker and different-speaker samples.
            </p>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Reference recording</CardTitle>
              <CardDescription>Trusted side of the comparison.</CardDescription>
            </CardHeader>
            <CardContent>
              {reference ? (
                <RecordingDetails recording={reference} role="reference" />
              ) : (
                <p className="text-xs text-muted-foreground">
                  The reference recording is no longer available in this session.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Query recording</CardTitle>
              <CardDescription>Unknown side of the comparison.</CardDescription>
            </CardHeader>
            <CardContent>
              {query ? (
                <RecordingDetails recording={query} role="query" />
              ) : (
                <p className="text-xs text-muted-foreground">
                  The query recording is no longer available in this session.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quality information</CardTitle>
          <CardDescription>Side-by-side quality metadata used by the quality gate.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-md border border-border p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Reference · {result.quality.reference.status}
            </p>
            <QualityTable quality={result.quality.reference} />
          </div>
          <div className="rounded-md border border-border p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Query · {result.quality.query.status}
            </p>
            <QualityTable quality={result.quality.query} />
          </div>
        </CardContent>
      </Card>
    </AppShell>
  );
}

function QualityTable({
  quality,
}: {
  quality: {
    usableSpeechSec: number;
    speechPercent: number;
    clipping: { detected: boolean; peakDbfs: number | null };
    noise: { detected: boolean; snrDb: number | null };
    basis: string;
  };
}) {
  return (
    <Table>
      <TableBody>
        <TableRow>
          <TableHead className="border-0">Usable speech</TableHead>
          <TableCell className="text-right tabular-nums">
            {quality.usableSpeechSec.toFixed(1)} s
          </TableCell>
        </TableRow>
        <TableRow>
          <TableHead className="border-0">Speech coverage</TableHead>
          <TableCell className="text-right tabular-nums">
            {Math.round(quality.speechPercent * 100)}%
          </TableCell>
        </TableRow>
        <TableRow>
          <TableHead className="border-0">Clipping</TableHead>
          <TableCell className="text-right tabular-nums">
            {quality.clipping.detected ? "detected" : "not detected"}
            {quality.clipping.peakDbfs !== null ? ` · ${quality.clipping.peakDbfs.toFixed(1)} dBFS` : ""}
          </TableCell>
        </TableRow>
        <TableRow>
          <TableHead className="border-0">Noise</TableHead>
          <TableCell className="text-right tabular-nums">
            {quality.noise.detected ? "detected" : "not detected"}
            {quality.noise.snrDb !== null ? ` · SNR ${quality.noise.snrDb.toFixed(1)} dB` : ""}
          </TableCell>
        </TableRow>
        <TableRow>
          <TableHead className="border-0">Basis</TableHead>
          <TableCell className="text-right text-xs">{quality.basis.replace(/_/g, " ")}</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}
