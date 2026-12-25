"use client";

import { useQuery } from "@tanstack/react-query";
import { services } from "@/services";
import { queryKeys } from "./useQueries";
import type { AudioQuality } from "@/types";

export interface DashboardStats {
  enrolledSpeakers: number;
  totalRecordings: number;
  referenceRecordings: number;
  queryRecordings: number;
  completedComparisons: number;
  matches: number;
  nonMatches: number;
  inconclusive: number;
  failed: number;
  identifications: number;
  qualityDistribution: { status: string; count: number }[];
  enrollmentSummary: { speakerId: string; displayName: string; references: number; sessions: number; consent: string }[];
  recent: {
    entryId: string;
    title: string;
    type: string;
    timestamp: string;
    decision: string;
    similarity: number | null;
    status: string;
  }[];
}

export function qualityCounts(qualities: AudioQuality[]): { status: string; count: number }[] {
  const map = new Map<string, number>();
  qualities.forEach((quality) => {
    map.set(quality.status, (map.get(quality.status) ?? 0) + 1);
  });
  const order = ["excellent", "good", "fair", "poor", "insufficient_speech", "unsupported", "unknown"];
  return order
    .filter((status) => map.has(status))
    .map((status) => ({ status, count: map.get(status) as number }));
}

export function computeDashboardStats(input: {
  speakers: {
    speakerId: string;
    displayName: string;
    referenceRecordingIds: string[];
    sessions: unknown[];
    consent: { status: string };
  }[];
  recordings: { quality: AudioQuality; designation: string }[];
  history: {
    entryId: string;
    title: string;
    type: string;
    status: string;
    decision: string;
    timestamp: string;
    similarity: number | null;
  }[];
}): DashboardStats {
  const verificationHistory = input.history.filter((entry) => entry.type === "verification");
  const count = (decisions: string[]) =>
    verificationHistory.filter((entry) => decisions.includes(entry.decision)).length;

  return {
    enrolledSpeakers: input.speakers.filter((speaker) => speaker.consent.status === "granted").length,
    totalRecordings: input.recordings.length,
    referenceRecordings: input.recordings.filter((rec) => rec.designation === "reference").length,
    queryRecordings: input.recordings.filter((rec) => rec.designation === "query").length,
    completedComparisons: input.history.filter((entry) => entry.status === "succeeded").length,
    matches: count(["match"]),
    nonMatches: count(["non_match"]),
    inconclusive: count(["inconclusive"]),
    failed: input.history.filter((entry) => entry.status === "failed").length,
    identifications: input.history.filter((entry) => entry.type === "identification").length,
    qualityDistribution: qualityCounts(input.recordings.map((rec) => rec.quality)),
    enrollmentSummary: input.speakers.map((speaker) => ({
      speakerId: speaker.speakerId,
      displayName: speaker.displayName,
      references: speaker.referenceRecordingIds.length,
      sessions: speaker.sessions.length,
      consent: speaker.consent.status,
    })),
    recent: input.history
      .slice()
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 8)
      .map((entry) => ({
        entryId: entry.entryId,
        title: entry.title,
        type: entry.type,
        timestamp: entry.timestamp,
        decision: entry.decision,
        similarity: entry.similarity,
        status: entry.status,
      })),
  };
}

export function useDashboard(enabled = true) {
  return useQuery({
    queryKey: queryKeys.dashboard,
    enabled,
    queryFn: async () => {
      const [speakers, recordings, history] = await Promise.all([
        services.enrollment.listSpeakers(),
        services.recordings.listRecordings(),
        services.history.listHistory({}),
      ]);
      return computeDashboardStats({ speakers, recordings, history });
    },
  });
}
