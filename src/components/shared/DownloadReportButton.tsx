"use client";

import { useState } from "react";
import { Download, FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { services } from "@/services";
import { downloadBlob } from "@/lib/download";
import type { ReportKind } from "@/types";

export function DownloadReportButton({
  kind,
  subjectId,
  label = "Download report",
  variant = "default",
  size = "sm",
  onGenerated,
}: {
  kind: ReportKind;
  subjectId: string;
  label?: string;
  variant?: "default" | "outline" | "secondary";
  size?: "sm" | "default" | "lg";
  onGenerated?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDownload() {
    setBusy(true);
    setError(null);
    try {
      const record = await services.reports.buildReport(kind, subjectId);
      const html = await services.reports.renderReport(record.reportId);
      downloadBlob(html, record.filename);
      onGenerated?.();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Report generation failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col gap-1">
      <Button onClick={() => void handleDownload()} disabled={busy} variant={variant} size={size} data-testid="download-report">
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
        {busy ? "Generating…" : label}
      </Button>
      {error ? (
        <span className="inline-flex items-center gap-1 text-[11px] text-destructive">
          <FileText className="size-3" /> {error}
        </span>
      ) : null}
    </span>
  );
}
