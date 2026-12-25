"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { services } from "@/services";
import type {
  HistoryFilter,
  ReportKind,
  SettingsPatch,
  SpeakerProfileInput,
  SpeakerProfilePatch,
} from "@/services/contracts";
import type { AppSettings, ReportRecord, SpeakerProfile } from "@/types";

export { useMounted } from "./useMounted";

export const queryKeys = {
  speakers: ["speakers"] as const,
  speaker: (id: string) => ["speakers", id] as const,
  recordings: ["recordings"] as const,
  recording: (id: string) => ["recordings", id] as const,
  settings: ["settings"] as const,
  history: (filter: HistoryFilter) => ["history", filter] as const,
  reports: ["reports"] as const,
  audit: ["audit"] as const,
  verification: (id: string) => ["verification", id] as const,
  identification: (id: string) => ["identification", id] as const,
  dashboard: ["dashboard"] as const,
};

export function useSpeakers(enabled = true): UseQueryResult<SpeakerProfile[]> {
  return useQuery({
    queryKey: queryKeys.speakers,
    queryFn: () => services.enrollment.listSpeakers(),
    enabled,
  });
}

export function useSpeaker(id: string, enabled = true): UseQueryResult<SpeakerProfile> {
  return useQuery({
    queryKey: queryKeys.speaker(id),
    queryFn: () => services.enrollment.getSpeaker(id),
    enabled: enabled && Boolean(id),
  });
}

export function useRecordings(enabled = true) {
  return useQuery({
    queryKey: queryKeys.recordings,
    queryFn: () => services.recordings.listRecordings(),
    enabled,
  });
}

export function useSettings(enabled = true): UseQueryResult<AppSettings> {
  return useQuery({
    queryKey: queryKeys.settings,
    queryFn: () => services.settings.getSettings(),
    enabled,
  });
}

export function useHistoryQuery(filter: HistoryFilter, enabled = true) {
  return useQuery({
    queryKey: queryKeys.history(filter),
    queryFn: () => services.history.listHistory(filter),
    enabled,
  });
}

export function useReports(enabled = true): UseQueryResult<ReportRecord[]> {
  return useQuery({
    queryKey: queryKeys.reports,
    queryFn: () => services.reports.listReports(),
    enabled,
  });
}

export function useVerificationResult(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.verification(id),
    queryFn: () => services.matching.getVerificationResult(id),
    enabled: enabled && Boolean(id),
    retry: false,
  });
}

export function useIdentificationResult(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.identification(id),
    queryFn: () => services.matching.getIdentificationResult(id),
    enabled: enabled && Boolean(id),
    retry: false,
  });
}

export function useAudit(enabled = true) {
  return useQuery({
    queryKey: queryKeys.audit,
    queryFn: () => services.history.listAudit(),
    enabled,
  });
}

function useInvalidate(keys: readonly (readonly unknown[])[]) {
  const queryClient = useQueryClient();
  return () => {
    keys.forEach((key) => queryClient.invalidateQueries({ queryKey: key as unknown[] }));
  };
}

export function useSpeakerMutations() {
  const invalidate = useInvalidate([queryKeys.speakers, queryKeys.recordings, queryKeys.dashboard]);
  const create = useMutation({
    mutationFn: (input: SpeakerProfileInput) => services.enrollment.createSpeaker(input),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: SpeakerProfilePatch }) =>
      services.enrollment.updateSpeaker(id, patch),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => services.enrollment.deleteSpeaker(id),
    onSuccess: invalidate,
  });
  const grantConsent = useMutation({
    mutationFn: ({ id, reference }: { id: string; reference: string }) =>
      services.enrollment.grantConsent(id, reference),
    onSuccess: invalidate,
  });
  const revokeConsent = useMutation({
    mutationFn: (id: string) => services.enrollment.revokeConsent(id),
    onSuccess: invalidate,
  });
  const addRecording = useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: Parameters<typeof services.enrollment.addReferenceRecording>[1];
    }) => services.enrollment.addReferenceRecording(id, input),
    onSuccess: invalidate,
  });
  const removeRecording = useMutation({
    mutationFn: ({ id, recordingId }: { id: string; recordingId: string }) =>
      services.enrollment.removeReferenceRecording(id, recordingId),
    onSuccess: invalidate,
  });
  const openSession = useMutation({
    mutationFn: ({ id, label }: { id: string; label: string }) =>
      services.enrollment.openSession(id, label),
    onSuccess: invalidate,
  });
  return {
    create,
    update,
    remove,
    grantConsent,
    revokeConsent,
    addRecording,
    removeRecording,
    openSession,
  };
}

export function useSettingsMutations() {
  const invalidate = useInvalidate([queryKeys.settings, queryKeys.dashboard]);
  const update = useMutation({
    mutationFn: (patch: SettingsPatch) => services.settings.updateSettings(patch),
    onSuccess: invalidate,
  });
  const reset = useMutation({
    mutationFn: () => services.settings.resetSettings(),
    onSuccess: invalidate,
  });
  return { update, reset };
}

export function useHistoryMutations() {
  const invalidate = useInvalidate([
    queryKeys.history({}),
    queryKeys.dashboard,
    queryKeys.speakers,
    queryKeys.recordings,
    queryKeys.settings,
    queryKeys.reports,
  ]);
  const reset = useMutation({
    mutationFn: () => services.history.resetDemoData(),
    onSuccess: invalidate,
  });
  return { reset };
}

export function useReportMutations() {
  const invalidate = useInvalidate([queryKeys.reports, queryKeys.history({})]);
  const create = useMutation({
    mutationFn: ({ kind, subjectId }: { kind: ReportKind; subjectId: string }) =>
      services.reports.buildReport(kind, subjectId),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (reportId: string) => services.reports.deleteReport(reportId),
    onSuccess: invalidate,
  });
  return { create, remove };
}
