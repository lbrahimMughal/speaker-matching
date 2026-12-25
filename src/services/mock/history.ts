import { ServiceError } from "@/types/common";
import type { HistoryFilter, HistoryService } from "@/services/contracts";
import type { HistoryEntry } from "@/types";
import { loadState, resetState } from "./store";

function matches(entry: HistoryEntry, filter: HistoryFilter): boolean {
  if (filter.type && filter.type !== "all" && entry.type !== filter.type) return false;
  if (filter.decision && filter.decision !== "all" && entry.decision !== filter.decision) return false;
  if (filter.status && filter.status !== "all" && entry.status !== filter.status) return false;
  if (filter.query && filter.query.trim()) {
    const needle = filter.query.trim().toLowerCase();
    const haystack = [
      entry.title,
      entry.queryRecordingId,
      entry.referenceRecordingId ?? "",
      entry.resultId,
      entry.scenarioId ?? "",
      entry.decision,
    ]
      .join(" ")
      .toLowerCase();
    if (!haystack.includes(needle)) return false;
  }
  return true;
}

function compare(a: HistoryEntry, b: HistoryEntry, sort: HistoryFilter["sort"]): number {
  switch (sort) {
    case "timestamp_asc":
      return a.timestamp.localeCompare(b.timestamp);
    case "similarity_desc":
      return (b.similarity ?? -1) - (a.similarity ?? -1);
    case "similarity_asc":
      return (a.similarity ?? 2) - (b.similarity ?? 2);
    case "timestamp_desc":
    default:
      return b.timestamp.localeCompare(a.timestamp);
  }
}

export const mockHistoryService: HistoryService = {
  async listHistory(filter: HistoryFilter = {}) {
    return loadState()
      .history.filter((entry) => matches(entry, filter))
      .sort((a, b) => compare(a, b, filter.sort ?? "timestamp_desc"));
  },

  async getHistoryEntry(entryId) {
    const found = loadState().history.find((item) => item.entryId === entryId);
    if (!found) {
      throw new ServiceError("NOT_FOUND", `History entry ${entryId} was not found.`);
    }
    return found;
  },

  async resetDemoData() {
    resetState();
  },

  async listAudit() {
    return loadState().audit;
  },
};
