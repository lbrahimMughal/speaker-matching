"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const QUALITY_COLORS: Record<string, string> = {
  excellent: "#15803d",
  good: "#22c55e",
  fair: "#eab308",
  poor: "#ef4444",
  insufficient_speech: "#f97316",
  unsupported: "#b91c1c",
  unknown: "#71717a",
};

export function QualityDistributionChart({
  data,
}: {
  data: { status: string; count: number }[];
}) {
  if (data.length === 0) {
    return <p className="py-10 text-center text-xs text-muted-foreground">No recordings yet.</p>;
  }
  const total = data.reduce((sum, item) => sum + item.count, 0);
  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row">
      <div className="h-44 w-full max-w-[190px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="count"
              nameKey="status"
              innerRadius={45}
              outerRadius={70}
              paddingAngle={2}
              stroke="none"
            >
              {data.map((entry) => (
                <Cell key={entry.status} fill={QUALITY_COLORS[entry.status] ?? "#71717a"} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                background: "var(--popover)",
                border: "1px solid var(--border)",
                borderRadius: 8,
                fontSize: 12,
                color: "var(--popover-foreground)",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="w-full space-y-1.5 text-xs">
        {data.map((entry) => (
          <li key={entry.status} className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2">
              <span
                className="size-2.5 rounded-sm"
                style={{ background: QUALITY_COLORS[entry.status] ?? "#71717a" }}
              />
              <span className="capitalize">{entry.status.replace(/_/g, " ")}</span>
            </span>
            <span className="tabular-nums text-muted-foreground">
              {entry.count} · {Math.round((entry.count / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DecisionBarChart({
  data,
}: {
  data: { label: string; count: number; color: string }[];
}) {
  return (
    <div className="h-52 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
          <Tooltip
            cursor={{ fill: "var(--muted)" }}
            contentStyle={{
              background: "var(--popover)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              fontSize: 12,
              color: "var(--popover-foreground)",
            }}
          />
          <Bar dataKey="count" radius={[4, 4, 0, 0]}>
            {data.map((entry) => (
              <Cell key={entry.label} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function EnrollmentBarChart({
  data,
}: {
  data: { name: string; references: number; sessions: number }[];
}) {
  if (data.length === 0) {
    return <p className="py-10 text-center text-xs text-muted-foreground">No enrolled speakers.</p>;
  }
  return (
    <div className="h-52 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
          <Tooltip
            cursor={{ fill: "var(--muted)" }}
            contentStyle={{
              background: "var(--popover)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              fontSize: 12,
              color: "var(--popover-foreground)",
            }}
          />
          <Bar dataKey="references" name="Reference recordings" fill="var(--foreground)" radius={[4, 4, 0, 0]} />
          <Bar dataKey="sessions" name="Sessions" fill="var(--muted-foreground)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
