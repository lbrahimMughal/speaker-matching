import { IDENTIFICATION_STAGES, PIPELINE_STAGES } from "@/config/demo";
import { ServiceError } from "@/types/common";
import type { AnalysisJob, PipelineStage } from "@/types";
import { services } from "./index";
import { updateJob } from "./mock/store";

function cloneStages(stages: { key: string; label: string; detail: string }[]): PipelineStage[] {
  return stages.map((stage) => ({
    key: stage.key,
    label: stage.label,
    detail: stage.detail,
    status: "pending",
    durationMs: 0,
  }));
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export interface PipelineJobInput {
  referenceRecordingId?: string;
  queryRecordingId: string;
}

export function createJob(
  type: AnalysisJob["type"],
  input: PipelineJobInput,
  scenarioId?: string,
): AnalysisJob {
  return {
    jobId: `job_${type}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    type,
    status: "queued",
    stages: cloneStages(type === "verification" ? PIPELINE_STAGES : IDENTIFICATION_STAGES),
    progress: 0,
    startedAt: new Date().toISOString(),
    finishedAt: null,
    error: null,
    resultId: null,
    input,
    scenarioId,
  };
}

export class CancelToken {
  private cancelled = false;

  cancel(): void {
    this.cancelled = true;
  }

  isCancelled(): boolean {
    return this.cancelled;
  }
}

export class PipelineCancelled extends Error {
  constructor() {
    super("The analysis job was cancelled.");
    this.name = "PipelineCancelled";
  }
}

function commit(job: AnalysisJob, onTick: (job: AnalysisJob) => void): void {
  updateJob(job);
  onTick({
    ...job,
    stages: job.stages.map((stage) => ({ ...stage })),
  });
}

interface RunOutcome {
  validationFailed: boolean;
}

async function runStages(
  job: AnalysisJob,
  stageDelayMs: number,
  onTick: (job: AnalysisJob) => void,
  isCancelled: () => boolean,
): Promise<RunOutcome | null> {
  job.status = "running";
  commit(job, onTick);

  for (let index = 0; index < job.stages.length; index += 1) {
    if (isCancelled()) return null;
    const stage = job.stages[index];
    stage.status = "running";
    commit(job, onTick);
    const started = Date.now();

    if (stage.key === "validate" || stage.key === "select") {
      const report = await services.preprocessing.validateInputs({
        referenceRecordingId: job.input.referenceRecordingId,
        queryRecordingId: job.input.queryRecordingId,
      });
      stage.durationMs = Date.now() - started;
      if (!report.valid) {
        stage.status = "failed";
        stage.detail = report.message;
        for (let rest = index + 1; rest < job.stages.length; rest += 1) {
          job.stages[rest].status = "skipped";
        }
        job.error = { code: report.code ?? "VALIDATION", message: report.message };
        job.progress = Math.round(((index + 1) / job.stages.length) * 100);
        commit(job, onTick);
        return { validationFailed: true };
      }
    } else {
      await delay(stageDelayMs);
    }

    if (isCancelled()) return null;
    stage.status = "done";
    stage.durationMs = Date.now() - started;
    job.progress = Math.round(((index + 1) / job.stages.length) * 100);
    commit(job, onTick);
  }

  if (isCancelled()) return null;
  return { validationFailed: false };
}

function finishCancelled(job: AnalysisJob, onTick: (job: AnalysisJob) => void): AnalysisJob {
  job.status = "cancelled";
  job.resultId = null;
  job.finishedAt = new Date().toISOString();
  commit(job, onTick);
  return job;
}

export async function runVerificationPipeline(options: {
  job: AnalysisJob;
  stageDelayMs: number;
  onTick: (job: AnalysisJob) => void;
  isCancelled: () => boolean;
}): Promise<{ job: AnalysisJob; resultId: string | null }> {
  const { job, onTick, isCancelled } = options;
  const outcome = await runStages(job, options.stageDelayMs, onTick, isCancelled);
  if (outcome === null || isCancelled()) {
    return { job: finishCancelled(job, onTick), resultId: null };
  }

  try {
    const result = await services.matching.verifySpeakers({
      referenceRecordingId: job.input.referenceRecordingId ?? "",
      queryRecordingId: job.input.queryRecordingId,
      requestId: job.jobId,
    });
    job.resultId = result.comparisonId;
    job.status = result.status === "failed" ? "failed" : outcome.validationFailed ? "failed" : "succeeded";
  } catch (error) {
    job.status = "failed";
    job.error = {
      code: error instanceof ServiceError ? error.code : "VALIDATION",
      message: error instanceof Error ? error.message : "Unknown failure.",
    };
  }

  if (isCancelled()) {
    return { job: finishCancelled(job, onTick), resultId: null };
  }
  job.finishedAt = new Date().toISOString();
  commit(job, onTick);
  return { job, resultId: job.resultId };
}

export async function runIdentificationPipeline(options: {
  job: AnalysisJob;
  stageDelayMs: number;
  onTick: (job: AnalysisJob) => void;
  isCancelled: () => boolean;
}): Promise<{ job: AnalysisJob; resultId: string | null }> {
  const { job, onTick, isCancelled } = options;
  const outcome = await runStages(job, options.stageDelayMs, onTick, isCancelled);
  if (outcome === null || isCancelled()) {
    return { job: finishCancelled(job, onTick), resultId: null };
  }

  try {
    const result = await services.matching.identifySpeaker({
      queryRecordingId: job.input.queryRecordingId,
      requestId: job.jobId,
    });
    job.resultId = result.identificationId;
    job.status = result.status === "failed" ? "failed" : outcome.validationFailed ? "failed" : "succeeded";
  } catch (error) {
    job.status = "failed";
    job.error = {
      code: error instanceof ServiceError ? error.code : "VALIDATION",
      message: error instanceof Error ? error.message : "Unknown failure.",
    };
  }

  if (isCancelled()) {
    return { job: finishCancelled(job, onTick), resultId: null };
  }
  job.finishedAt = new Date().toISOString();
  commit(job, onTick);
  return { job, resultId: job.resultId };
}
