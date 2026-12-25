"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, History as HistoryIcon, RotateCcw, Search } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/shared/PageHeader";
import { ErrorState, LoadingState, EmptyState } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useAudit,
  useHistoryMutations,
  useHistoryQuery,
  useMounted,
} from "@/hooks/useQueries";
import type { HistoryFilter } from "@/services/contracts";
import { formatDateTime, formatNumber } from "@/lib/format";

export function HistoryPage() {
  const mounted = useMounted();
  const [filters, setFilters] = useState<HistoryFilter>({
    query: "",
    type: "all",
    decision: "all",
    status: "all",
    sort: "timestamp_desc",
  });
  const [resetOpen, setResetOpen] = useState(false);
  const historyQuery = useHistoryQuery(filters, mounted);
  const auditQuery = useAudit(mounted);
  const resetMutation = useHistoryMutations();

  function patch(next: Partial<HistoryFilter>) {
    setFilters((prev) => ({ ...prev, ...next }));
  }

  function clearFilters() {
    setFilters({ query: "", type: "all", decision: "all", status: "all", sort: "timestamp_desc" });
  }

  if (!mounted || historyQuery.isLoading) {
    return (
      <AppShell>
        <PageHeader title="History" description="Previous comparisons and identifications." />
        <LoadingState label="Loading history…" />
      </AppShell>
    );
  }

  if (historyQuery.isError) {
    return (
      <AppShell>
        <PageHeader title="History" />
        <ErrorState
          title="History could not be loaded"
          message={historyQuery.error instanceof Error ? historyQuery.error.message : undefined}
          onRetry={() => historyQuery.refetch()}
        />
      </AppShell>
    );
  }

  const entries = historyQuery.data ?? [];
  const auditEvents = (auditQuery.data ?? []).slice(0, 8);

  return (
    <AppShell>
      <PageHeader
        eyebrow="Reporting"
        title="History"
        description="Search, filter and inspect every completed analysis stored in this browser."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setResetOpen(true);
            }}
            data-testid="open-reset-demo"
          >
            <RotateCcw className="size-4" />
            Reset demo data
          </Button>
        }
      />

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 py-4">
          <div className="relative min-w-56 flex-1">
            <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input
              value={filters.query ?? ""}
              onChange={(event) => patch({ query: event.target.value })}
              placeholder="Search title, recording id or scenario…"
              className="pl-8"
              aria-label="Search history"
              data-testid="history-search"
            />
          </div>
          <Select
            value={filters.type ?? "all"}
            onChange={(event) => patch({ type: event.target.value as HistoryFilter["type"] })}
            aria-label="Filter by type"
            className="w-40"
          >
            <option value="all">All types</option>
            <option value="verification">Verification</option>
            <option value="identification">Identification</option>
          </Select>
          <Select
            value={filters.decision ?? "all"}
            onChange={(event) => patch({ decision: event.target.value })}
            aria-label="Filter by decision"
            className="w-52"
          >
            <option value="all">All decisions</option>
            <option value="match">Match</option>
            <option value="non_match">Non-match</option>
            <option value="inconclusive">Inconclusive</option>
            <option value="identified">Identified</option>
            <option value="no_acceptable_match">No acceptable match</option>
            <option value="error">Error</option>
            <option value="cancelled">Cancelled</option>
          </Select>
          <Select
            value={filters.status ?? "all"}
            onChange={(event) => patch({ status: event.target.value })}
            aria-label="Filter by status"
            className="w-40"
          >
            <option value="all">All statuses</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
            <option value="cancelled">Cancelled</option>
            <option value="running">Running</option>
          </Select>
          <Select
            value={filters.sort ?? "timestamp_desc"}
            onChange={(event) => patch({ sort: event.target.value as HistoryFilter["sort"] })}
            aria-label="Sort history"
            className="w-52"
          >
            <option value="timestamp_desc">Newest first</option>
            <option value="timestamp_asc">Oldest first</option>
            <option value="similarity_desc">Similarity high to low</option>
            <option value="similarity_asc">Similarity low to high</option>
          </Select>
          <Button variant="ghost" size="sm" onClick={clearFilters} data-testid="reset-filters">
            Clear filters
          </Button>
        </CardContent>
      </Card>

      {entries.length === 0 ? (
        <EmptyState
          icon={<HistoryIcon className="size-6" />}
          title="No history entries match"
          description="Run a verification or identification, or clear the current filters."
          action={
            <Button variant="outline" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Decision</TableHead>
                  <TableHead className="text-right">Similarity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Result</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry) => {
                  const href =
                    entry.type === "verification"
                      ? `/comparison/${entry.resultId}`
                      : `/identification/${entry.resultId}`;
                  return (
                    <TableRow key={entry.entryId} data-testid={`history-row-${entry.entryId}`}>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {formatDateTime(entry.timestamp)}
                      </TableCell>
                      <TableCell className="capitalize">{entry.type}</TableCell>
                      <TableCell>
                        <p className="font-medium">{entry.title}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {entry.resultId}
                          {entry.scenarioId ? ` · ${entry.scenarioId}` : ""}
                        </p>
                      </TableCell>
                      <TableCell>
                        <StatusBadge value={entry.decision} />
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {entry.similarity == null ? "—" : formatNumber(entry.similarity, 3)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge value={entry.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild variant="ghost" size="sm">
                          <Link href={href} data-testid={`history-link-${entry.entryId}`}>
                            Open
                            <ArrowRight className="size-4" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Audit trail</CardTitle>
          <CardDescription>
            Non-biometric demonstration events such as consent changes, deletions and report
            generation.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {auditEvents.length === 0 ? (
            <p className="text-xs text-muted-foreground">No audit events recorded yet.</p>
          ) : (
            <ul className="space-y-2">
              {auditEvents.map((event) => (
                <li key={event.eventId} className="flex flex-wrap items-baseline gap-2 text-xs">
                  <span className="font-mono text-muted-foreground">{formatDateTime(event.at)}</span>
                  <span className="font-medium">{event.action}</span>
                  <span className="text-muted-foreground">{event.detail}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset demonstration data"
        description="Restores the seeded speakers, recordings, history, reports and settings."
        footer={
          <>
            <Button variant="ghost" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                void resetMutation.reset
                  .mutateAsync()
                  .then(() => setResetOpen(false))
                  .catch(() => undefined);
              }}
              disabled={resetMutation.reset.isPending}
              data-testid="confirm-reset-demo"
            >
              {resetMutation.reset.isPending ? "Resetting…" : "Reset everything"}
            </Button>
          </>
        }
      >
        <p className="text-sm">
          This clears locally stored demonstration state, including comparisons, identifications,
          generated reports, custom speakers and any session-only uploads. The seeded scenario data
          is restored on the next reload.
        </p>
      </Dialog>
    </AppShell>
  );
}
