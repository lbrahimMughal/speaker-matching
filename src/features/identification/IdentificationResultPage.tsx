"use client";

import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/shared/PageHeader";
import { ErrorState, LoadingState } from "@/components/shared/States";
import { Button } from "@/components/ui/button";
import { IdentificationResultView } from "./IdentificationResultView";
import { useIdentificationResult, useMounted, useRecordings } from "@/hooks/useQueries";

export function IdentificationResultPage({ id }: { id: string }) {
  const mounted = useMounted();
  const resultQuery = useIdentificationResult(id, mounted);
  const recordingsQuery = useRecordings(mounted);

  if (!mounted || resultQuery.isLoading || recordingsQuery.isLoading) {
    return (
      <AppShell>
        <PageHeader title="Identification result" />
        <LoadingState label="Loading identification result…" />
      </AppShell>
    );
  }

  if (resultQuery.isError || !resultQuery.data) {
    return (
      <AppShell>
        <PageHeader title="Identification result" />
        <ErrorState
          title="This identification result is not available"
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
            <Link href="/identification">New identification</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const result = resultQuery.data;
  const query =
    (recordingsQuery.data ?? []).find((item) => item.recordingId === result.queryRecordingId) ??
    null;

  return (
    <AppShell>
      <PageHeader
        eyebrow={`Identification ${result.identificationId}`}
        title="Identification result"
        description="Ranked candidates and the applied no-match rule."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/identification">New identification</Link>
          </Button>
        }
      />
      <IdentificationResultView result={result} query={query} />
    </AppShell>
  );
}
