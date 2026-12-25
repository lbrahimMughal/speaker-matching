"use client";

import { Badge } from "@/components/ui/badge";
import { DEMO_MODE } from "@/config/demo";

export function DemoModeBadge() {
  return (
    <Badge variant={DEMO_MODE ? "warning" : "secondary"} data-testid="demo-mode-badge">
      {DEMO_MODE ? "Demo Mode · simulated results" : "Backend mode"}
    </Badge>
  );
}
