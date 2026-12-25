"use client";

import { useMemo, useState } from "react";
import { AudioLines, Search } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/shared/PageHeader";
import { ErrorState, LoadingState, EmptyState } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Card, CardContent } from "@/components/ui/card";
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
import { RecordingDetails } from "@/components/audio/RecordingDetails";
import { useMounted, useRecordings } from "@/hooks/useQueries";
import { formatBytes, formatDateTime, formatDuration } from "@/lib/format";
import type { AudioRecording } from "@/types";

export function RecordingsPage() {
  const mounted = useMounted();
  const recordingsQuery = useRecordings(mounted);
  const [search, setSearch] = useState("");
  const [designation, setDesignation] = useState("all");
  const [quality, setQuality] = useState("all");
  const [selected, setSelected] = useState<AudioRecording | null>(null);

  const rows = useMemo(() => {
    const all = recordingsQuery.data ?? [];
    return all.filter((recording) => {
      if (designation !== "all" && recording.designation !== designation) return false;
      if (quality !== "all" && recording.quality.status !== quality) return false;
      if (search.trim()) {
        const haystack = [
          recording.originalFilename,
          recording.recordingId,
          recording.speakerLabel,
          recording.scenarioId ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(search.trim().toLowerCase())) return false;
      }
      return true;
    });
  }, [recordingsQuery.data, designation, quality, search]);

  if (!mounted || recordingsQuery.isLoading) {
    return (
      <AppShell>
        <PageHeader title="Recordings" description="Recording inventory." />
        <LoadingState label="Loading recordings…" />
      </AppShell>
    );
  }

  if (recordingsQuery.isError) {
    return (
      <AppShell>
        <PageHeader title="Recordings" />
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
        eyebrow="Inventory"
        title="Recordings"
        description="Every demonstration fixture and session recording registered in this browser session."
      />

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 py-4">
          <div className="relative min-w-52 flex-1">
            <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search filename, speaker or scenario…"
              className="pl-8"
              aria-label="Search recordings"
              data-testid="recording-search"
            />
          </div>
          <Select
            value={designation}
            onChange={(event) => setDesignation(event.target.value)}
            aria-label="Filter by designation"
            className="w-44"
          >
            <option value="all">All designations</option>
            <option value="reference">Reference</option>
            <option value="query">Query</option>
          </Select>
          <Select
            value={quality}
            onChange={(event) => setQuality(event.target.value)}
            aria-label="Filter by quality"
            className="w-48"
          >
            <option value="all">All quality states</option>
            <option value="excellent">Excellent</option>
            <option value="good">Good</option>
            <option value="fair">Fair</option>
            <option value="poor">Poor</option>
            <option value="insufficient_speech">Insufficient speech</option>
            <option value="unsupported">Unsupported</option>
            <option value="unknown">Not measured</option>
          </Select>
        </CardContent>
      </Card>

      {rows.length === 0 ? (
        <EmptyState
          icon={<AudioLines className="size-6" />}
          title="No recordings match the current filters"
          description="Adjust the search text or filters to see recordings again."
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Filename</TableHead>
                  <TableHead>Speaker</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Format</TableHead>
                  <TableHead>Quality</TableHead>
                  <TableHead>Captured</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((recording) => (
                  <TableRow
                    key={recording.recordingId}
                    className="cursor-pointer"
                    onClick={() => setSelected(recording)}
                    data-testid={`recording-row-${recording.recordingId}`}
                  >
                    <TableCell>
                      <p className="font-medium">{recording.originalFilename}</p>
                      <p className="text-[11px] text-muted-foreground">{recording.recordingId}</p>
                    </TableCell>
                    <TableCell className="text-xs">{recording.speakerLabel || "—"}</TableCell>
                    <TableCell className="capitalize">{recording.designation}</TableCell>
                    <TableCell className="tabular-nums">
                      {formatDuration(recording.durationSec)}
                    </TableCell>
                    <TableCell className="text-xs">
                      {recording.formatLabel}
                      <p className="text-[11px] text-muted-foreground">
                        {recording.sampleRate} Hz · {recording.channels} ch
                      </p>
                    </TableCell>
                    <TableCell>
                      <StatusBadge value={recording.quality.status} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(recording.createdAt)}
                      <p className="text-[11px]">{formatBytes(recording.fileSizeBytes)}</p>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.originalFilename}
        description="Recording metadata, waveform and quality information."
        className="max-w-3xl"
      >
        {selected ? <RecordingDetails recording={selected} role={selected.designation === "reference" ? "reference" : "query"} /> : null}
      </Dialog>
    </AppShell>
  );
}
