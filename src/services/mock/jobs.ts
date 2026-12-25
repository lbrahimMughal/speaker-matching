import type { JobService } from "@/services/contracts";
import type { AnalysisJob } from "@/types";
import { getJob, listJobs, registerJob, updateJob } from "./store";

export const mockJobService: JobService = {
  async createJob(job: AnalysisJob): Promise<AnalysisJob> {
    registerJob(job);
    return job;
  },

  async getJob(jobId: string): Promise<AnalysisJob | null> {
    return getJob(jobId) ?? null;
  },

  async listJobs(): Promise<AnalysisJob[]> {
    return listJobs();
  },
};

export { updateJob };
