import { ServiceError } from "@/types/common";
import { renderIdentificationReport, renderVerificationReport } from "@/lib/reportHtml";
import type { ReportKind, ReportRecord } from "@/types";
import type { ReportService } from "@/services/contracts";
import { loadState, mutateState } from "./store";
import { newId } from "@/lib/random";

function filenameFor(kind: ReportKind, id: string, generatedAt: string): string {
  const stamp = generatedAt.replace(/[:.]/g, "-");
  return `speaker-matching-${kind}-${id}-${stamp}.html`;
}

export const mockReportService: ReportService = {
  async listReports(): Promise<ReportRecord[]> {
    return loadState().reports;
  },

  async buildReport(kind, subjectId): Promise<ReportRecord> {
    const state = loadState();
    const generatedAt = new Date().toISOString();
    if (kind === "verification") {
      const exists = state.verifications.some((item) => item.comparisonId === subjectId);
      if (!exists) {
        throw new ServiceError("NOT_FOUND", `Verification result ${subjectId} was not found.`);
      }
    } else {
      const exists = state.identifications.some((item) => item.identificationId === subjectId);
      if (!exists) {
        throw new ServiceError("NOT_FOUND", `Identification result ${subjectId} was not found.`);
      }
    }
    const record: ReportRecord = {
      reportId: newId("rep", `${kind}${subjectId}${generatedAt}`),
      kind,
      subjectId,
      generatedAt,
      filename: filenameFor(kind, subjectId, generatedAt),
      modelVersion: state.settings.model.version,
      title:
        kind === "verification"
          ? "Speaker Verification Demonstration Report"
          : "Speaker Identification Demonstration Report",
    };
    mutateState((draft) => {
      draft.reports.unshift(record);
      draft.audit.unshift({
        eventId: newId("aud", record.reportId),
        action: "report.generated",
        entity: record.reportId,
        at: generatedAt,
        detail: `${kind} report for ${subjectId}`,
      });
    });
    return record;
  },

  async renderReport(reportId): Promise<string> {
    const state = loadState();
    const record = state.reports.find((item) => item.reportId === reportId);
    if (!record) {
      throw new ServiceError("NOT_FOUND", `Report ${reportId} was not found.`);
    }
    if (record.kind === "verification") {
      const result = state.verifications.find(
        (item) => item.comparisonId === record.subjectId,
      );
      if (!result) {
        throw new ServiceError(
          "NOT_FOUND",
          "The underlying comparison record is no longer available.",
        );
      }
      return renderVerificationReport({
        reportId: record.reportId,
        generatedAt: record.generatedAt,
        result,
        reference:
          state.recordings.find((item) => item.recordingId === result.referenceRecordingId) ?? null,
        query:
          state.recordings.find((item) => item.recordingId === result.queryRecordingId) ?? null,
        settings: state.settings,
      });
    }
    const result = state.identifications.find(
      (item) => item.identificationId === record.subjectId,
    );
    if (!result) {
      throw new ServiceError(
        "NOT_FOUND",
        "The underlying identification record is no longer available.",
      );
    }
    return renderIdentificationReport({
      reportId: record.reportId,
      generatedAt: record.generatedAt,
      result,
      query: state.recordings.find((item) => item.recordingId === result.queryRecordingId) ?? null,
      settings: state.settings,
    });
  },

  async deleteReport(reportId): Promise<void> {
    mutateState((draft) => {
      draft.reports = draft.reports.filter((item) => item.reportId !== reportId);
    });
  },
};
