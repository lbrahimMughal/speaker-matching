"use client";

import { useMemo, useState } from "react";
import { FileText, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/shared/PageHeader";
import { ErrorState, LoadingState, EmptyState } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useHistoryQuery,
  useMounted,
  useReportMutations,
  useReports,
} from "@/hooks/useQueries";
import { services } from "@/services";
import { downloadBlob } from "@/lib/download";
import { formatDateTime } from "@/lib/format";
import type { ReportKind } from "@/types";

export function ReportsPage() {
  const mounted = useMounted();
  const reportsQuery = useReports(mounted);
  const historyQuery = useHistoryQuery({}, mounted);
  const mutations = useReportMutations();

  const [kind, setKind] = useState<ReportKind>("verification");
  const [subjectId, setSubjectId] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const subjects = useMemo(() => {
    return (historyQuery.data ?? [])
      .filter((entry) => entry.type === kind && entry.status === "succeeded")
      .map((entry) => ({ id: entry.resultId, label: `${entry.title} · ${entry.resultId}` }));
  }, [historyQuery.data, kind]);

  async function downloadReport(reportId: string, filename: string) {
    setBusyId(reportId);
    setError(null);
    try {
      const html = await services.reports.renderReport(reportId);
      downloadBlob(html, filename);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Report download failed.");
    } finally {
      setBusyId(null);
    }
  }

  if (!mounted || reportsQuery.isLoading || historyQuery.isLoading) {
    return (
      <AppShell>
        <PageHeader title="Reports" description="Generated demonstration reports." />
        <LoadingState label="Loading reports…" />
      </AppShell>
    );
  }

  if (reportsQuery.isError) {
    return (
      <AppShell>
        <PageHeader title="Reports" />
        <ErrorState
          title="Reports could not be loaded"
          message={reportsQuery.error instanceof Error ? reportsQuery.error.message : undefined}
          onRetry={() => reportsQuery.refetch()}
        />
      </AppShell>
    );
  }

  const reports = reportsQuery.data ?? [];

  return (
    <AppShell>
      <PageHeader
        eyebrow="Reporting"
        title="Reports"
        description="Generate self-contained HTML reports for completed verifications and identifications. Reports carry a simulated-data notice."
      />

      <Card>
        <CardHeader>
          <CardTitle>Generate a report</CardTitle>
          <CardDescription>Select a completed result to build a new report.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div className="w-52 space-y-1.5">
            <Label htmlFor="report-kind">Report type</Label>
            <Select
              id="report-kind"
              value={kind}
              onChange={(event) => {
                setKind(event.target.value as ReportKind);
                setSubjectId("");
              }}
              data-testid="report-kind-select"
            >
              <option value="verification">Verification</option>
              <option value="identification">Identification</option>
            </Select>
          </div>
          <div className="min-w-72 flex-1 space-y-1.5">
            <Label htmlFor="report-subject">Result</Label>
            <Select
              id="report-subject"
              value={subjectId}
              onChange={(event) => setSubjectId(event.target.value)}
              data-testid="report-subject-select"
            >
              <option value="">Select a completed result…</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.label}
                </option>
              ))}
            </Select>
          </div>
          <Button
            onClick={() => {
              setError(null);
              void mutations.create
                .mutateAsync({ kind, subjectId })
                .catch((caught: unknown) =>
                  setError(caught instanceof Error ? caught.message : "Generation failed."),
                );
            }}
            disabled={!subjectId || mutations.create.isPending}
            data-testid="generate-report"
          >
            <Plus className="size-4" />
            {mutations.create.isPending ? "Generating…" : "Generate"}
          </Button>
        </CardContent>
      </Card>

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      {reports.length === 0 ? (
        <EmptyState
          icon={<FileText className="size-6" />}
          title="No reports yet"
          description="Complete a verification or identification, then generate a report above."
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Report</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Model</TableHead>
                  <TableHead>Generated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reports.map((report) => (
                  <TableRow key={report.reportId} data-testid={`report-row-${report.reportId}`}>
                    <TableCell>
                      <p className="font-medium">{report.title}</p>
                      <p className="text-[11px] text-muted-foreground">{report.filename}</p>
                    </TableCell>
                    <TableCell>
                      <StatusBadge value={report.kind} />
                    </TableCell>
                    <TableCell className="font-mono text-xs">{report.subjectId}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {report.modelVersion}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(report.generatedAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void downloadReport(report.reportId, report.filename)}
                          disabled={busyId === report.reportId}
                          data-testid={`download-${report.reportId}`}
                        >
                          {busyId === report.reportId ? "Preparing…" : "Download"}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            void mutations.remove
                              .mutateAsync(report.reportId)
                              .catch(() => undefined);
                          }}
                          data-testid={`delete-${report.reportId}`}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </AppShell>
  );
}
