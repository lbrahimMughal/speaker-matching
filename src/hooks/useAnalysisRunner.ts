"use client";

import { useCallback, useRef, useState } from "react";
import { services } from "@/services";
import {
  createJob,
  runIdentificationPipeline,
  runVerificationPipeline,
  CancelToken,
} from "@/services/pipeline";
import type { AnalysisJob, AnalysisJobType } from "@/types";

export interface RunAnalysisInput {
  type: AnalysisJobType;
  referenceRecordingId?: string;
  queryRecordingId: string;
  scenarioId?: string;
}

export interface AnalysisRunner {
  job: AnalysisJob | null;
  isRunning: boolean;
  run: (input: RunAnalysisInput) => Promise<{ job: AnalysisJob; resultId: string | null } | null>;
  cancel: () => void;
  reset: () => void;
}

export function useAnalysisRunner(): AnalysisRunner {
  const [job, setJob] = useState<AnalysisJob | null>(null);
  const tokenRef = useRef<CancelToken | null>(null);
  const runningRef = useRef(false);

  const run = useCallback(async (input: RunAnalysisInput) => {
    if (runningRef.current) return null;
    const created = createJob(input.type, input, input.scenarioId);
    const token = new CancelToken();
    tokenRef.current = token;
    runningRef.current = true;
    setJob({ ...created, stages: created.stages.map((stage) => ({ ...stage })) });

    try {
      const settings = await services.settings.getSettings();
      const onTick = (next: AnalysisJob) =>
        setJob({ ...next, stages: next.stages.map((stage) => ({ ...stage })) });
      const options = {
        job: created,
        stageDelayMs: settings.processing.stageDelayMs,
        onTick,
        isCancelled: () => token.isCancelled(),
      };
      const result =
        input.type === "verification"
          ? await runVerificationPipeline(options)
          : await runIdentificationPipeline(options);
      return result;
    } finally {
      runningRef.current = false;
    }
  }, []);

  const cancel = useCallback(() => {
    tokenRef.current?.cancel();
    setJob((current) => (current ? { ...current, status: "cancelled" } : current));
  }, []);

  const reset = useCallback(() => {
    tokenRef.current?.cancel();
    runningRef.current = false;
    setJob(null);
  }, []);

  return { job, isRunning: job?.status === "running" || job?.status === "queued", run, cancel, reset };
}
