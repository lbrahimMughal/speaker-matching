import { Badge } from "@/components/ui/badge";

const TONE: Record<string, "success" | "warning" | "destructive" | "info" | "secondary"> = {
  match: "success",
  identified: "success",
  non_match: "destructive",
  no_acceptable_match: "destructive",
  inconclusive: "warning",
  error: "destructive",
  cancelled: "secondary",
  succeeded: "success",
  failed: "destructive",
  running: "info",
  queued: "secondary",
  pending: "secondary",
  excellent: "success",
  good: "success",
  fair: "warning",
  poor: "destructive",
  insufficient_speech: "warning",
  unsupported: "destructive",
  unknown: "secondary",
  granted: "success",
  revoked: "destructive",
  not_requested: "warning",
  enrolled: "success",
  pending_consent: "warning",
  suspended: "destructive",
  draft: "secondary",
};

const LABEL: Record<string, string> = {
  no_acceptable_match: "No acceptable match",
  insufficient_speech: "Insufficient speech",
  not_requested: "Consent pending",
};

export function StatusBadge({ value, className }: { value: string; className?: string }) {
  const tone = TONE[value] ?? "secondary";
  return (
    <Badge variant={tone} className={className}>
      {LABEL[value] ?? value.replace(/_/g, " ")}
    </Badge>
  );
}
