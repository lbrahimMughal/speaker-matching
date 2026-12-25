"use client";

import Link from "next/link";
import {
  ArrowRight,
  AudioLines,
  Fingerprint,
  History,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/shared/PageHeader";
import { LoadingState, ErrorState } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DecisionBarChart,
  EnrollmentBarChart,
  QualityDistributionChart,
} from "@/components/charts/charts";
import { useDashboard } from "@/hooks/useDashboard";
import { useMounted } from "@/hooks/useMounted";
import { formatDateTime, formatScore } from "@/lib/format";

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl font-semibold tabular-nums">{value}</CardTitle>
      </CardHeader>
      {hint ? <CardContent className="pt-0 text-[11px] text-muted-foreground">{hint}</CardContent> : null}
    </Card>
  );
}

export function Dashboard() {
  const mounted = useMounted();
  const { data, isLoading, isError, error, refetch } = useDashboard(mounted);

  return (
    <AppShell>
      <PageHeader
        eyebrow="Overview"
        title="Audio analysis dashboard"
        description="Every figure below is computed from the current demonstration records — speakers, recordings and analysis history included."
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href="/history">
                <History className="size-4" />
                Analysis history
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/comparison">
                <AudioLines className="size-4" />
                New comparison
              </Link>
            </Button>
          </>
        }
      />

      {!mounted || isLoading ? <LoadingState label="Loading dashboard statistics…" /> : null}
      {isError ? (
        <ErrorState
          title="Dashboard statistics could not be loaded"
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => refetch()}
        />
      ) : null}

      {data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <StatCard label="Enrolled speakers" value={data.enrolledSpeakers} hint="Consent granted" />
            <StatCard label="Demonstration recordings" value={data.totalRecordings} hint={`${data.referenceRecordings} reference · ${data.queryRecordings} query`} />
            <StatCard label="Completed comparisons" value={data.completedComparisons} hint="Succeeded jobs" />
            <StatCard label="Simulated matches" value={data.matches} hint="Verification" />
            <StatCard label="Simulated non-matches" value={data.nonMatches} hint="Verification" />
            <StatCard label="Inconclusive" value={data.inconclusive} hint={`${data.failed} failed jobs`} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Recording quality distribution</CardTitle>
                <CardDescription>
                  Quality status across all demonstration and session recordings.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <QualityDistributionChart data={data.qualityDistribution} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Verification outcomes</CardTitle>
                <CardDescription>
                  Decisions recorded in the analysis history for two-file comparisons.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <DecisionBarChart
                  data={[
                    { label: "Match", count: data.matches, color: "#15803d" },
                    { label: "Non-match", count: data.nonMatches, color: "#dc2626" },
                    { label: "Inconclusive", count: data.inconclusive, color: "#b45309" },
                    { label: "Failed", count: data.failed, color: "#71717a" },
                  ]}
                />
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Speaker enrollment summary</CardTitle>
                <CardDescription>Reference recordings and sessions per speaker.</CardDescription>
              </CardHeader>
              <CardContent>
                <EnrollmentBarChart
                  data={data.enrollmentSummary.map((speaker) => ({
                    name: speaker.displayName,
                    references: speaker.references,
                    sessions: speaker.sessions,
                  }))}
                />
                <div className="mt-4 space-y-2">
                  {data.enrollmentSummary.map((speaker) => (
                    <Link
                      key={speaker.speakerId}
                      href={`/speakers/${speaker.speakerId}`}
                      className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm transition-colors hover:bg-accent"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Users className="size-3.5 text-muted-foreground" />
                        {speaker.displayName}
                      </span>
                      <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                        {speaker.references} reference recordings
                        <StatusBadge value={speaker.consent} />
                        <ArrowRight className="size-3" />
                      </span>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent analysis activity</CardTitle>
                <CardDescription>Latest jobs across verification and identification.</CardDescription>
              </CardHeader>
              <CardContent>
                {data.recent.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    No analysis jobs yet. Run a comparison to populate this table.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Job</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Score</TableHead>
                        <TableHead>Decision</TableHead>
                        <TableHead className="text-right">When</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.recent.map((entry) => (
                        <TableRow key={entry.entryId}>
                          <TableCell className="font-medium">{entry.title}</TableCell>
                          <TableCell className="capitalize">{entry.type}</TableCell>
                          <TableCell className="tabular-nums">
                            {entry.similarity === null ? "—" : formatScore(entry.similarity)}
                          </TableCell>
                          <TableCell>
                            <StatusBadge value={entry.decision} />
                          </TableCell>
                          <TableCell className="text-right text-xs text-muted-foreground">
                            {formatDateTime(entry.timestamp)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="inline-flex items-center gap-2">
                  <AudioLines className="size-4" /> Speaker verification
                </CardTitle>
                <CardDescription>
                  Compare two recordings and apply the demonstration threshold.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild variant="outline" size="sm" className="w-full">
                  <Link href="/comparison">Open comparison</Link>
                </Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="inline-flex items-center gap-2">
                  <Fingerprint className="size-4" /> Speaker identification
                </CardTitle>
                <CardDescription>
                  Rank enrolled candidates and apply the no-match rule.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild variant="outline" size="sm" className="w-full">
                  <Link href="/identification">Open identification</Link>
                </Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="inline-flex items-center gap-2">
                  <Users className="size-4" /> Enrollment management
                </CardTitle>
                <CardDescription>
                  Create profiles, record consent and manage reference recordings.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild variant="outline" size="sm" className="w-full">
                  <Link href="/speakers">Manage speakers</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
