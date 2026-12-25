export type ISODateString = string;

export type EntityId = string;

export type JobStatus =
  | "queued"
  | "running"
  | "succeeded"
  | "failed"
  | "cancelled";

export type ServiceErrorCode =
  | "UNSUPPORTED_FORMAT"
  | "INSUFFICIENT_SPEECH"
  | "POOR_QUALITY"
  | "NOT_FOUND"
  | "CONSENT_REQUIRED"
  | "CONFLICT"
  | "VALIDATION"
  | "DEMO_ONLY"
  | "BACKEND_NOT_CONFIGURED"
  | "CANCELLED";

export class ServiceError extends Error {
  readonly code: ServiceErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(code: ServiceErrorCode, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = "ServiceError";
    this.code = code;
    this.details = details;
  }
}

export interface Paginated<T> {
  items: T[];
  total: number;
}
