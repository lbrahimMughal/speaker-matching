"use client";

import { useState } from "react";
import { RotateCcw, Save, SlidersHorizontal } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/shared/PageHeader";
import { ErrorState, LoadingState } from "@/components/shared/States";
import { DemoModeBadge } from "@/components/layout/DemoModeBadge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useMounted, useSettings, useSettingsMutations } from "@/hooks/useQueries";
import { DEFAULT_SETTINGS } from "@/config/demo";
import { formatDateTime, formatNumber } from "@/lib/format";

export function SettingsPage() {
  const mounted = useMounted();
  const settingsQuery = useSettings(mounted);
  const mutations = useSettingsMutations();

  const [thresholdsOverride, setThresholdsOverride] = useState<typeof DEFAULT_SETTINGS.thresholds | null>(
    null,
  );
  const [stageDelayOverride, setStageDelayOverride] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!mounted || settingsQuery.isLoading) {
    return (
      <AppShell>
        <PageHeader title="Settings" description="Demonstration configuration." />
        <LoadingState label="Loading settings…" />
      </AppShell>
    );
  }

  if (settingsQuery.isError || !settingsQuery.data) {
    return (
      <AppShell>
        <PageHeader title="Settings" />
        <ErrorState
          title="Settings could not be loaded"
          message={settingsQuery.error instanceof Error ? settingsQuery.error.message : undefined}
          onRetry={() => settingsQuery.refetch()}
        />
      </AppShell>
    );
  }

  const settings = settingsQuery.data;
  const thresholds = thresholdsOverride ?? settings.thresholds;
  const stageDelayMs = stageDelayOverride ?? settings.processing.stageDelayMs;

  async function saveThresholds() {
    setFeedback(null);
    try {
      await mutations.update.mutateAsync({
        thresholds: {
          verificationMatch: Number(thresholds.verificationMatch.toFixed(2)),
          identificationAccept: Number(thresholds.identificationAccept.toFixed(2)),
        },
        processing: { stageDelayMs },
      });
      setThresholdsOverride(null);
      setStageDelayOverride(null);
      setFeedback("Settings saved. New analyses use the updated values.");
    } catch (caught) {
      setFeedback(caught instanceof Error ? caught.message : "Saving settings failed.");
    }
  }

  async function resetAll() {
    setFeedback(null);
    try {
      await mutations.reset.mutateAsync();
      setThresholdsOverride(null);
      setStageDelayOverride(null);
      setFeedback("Settings restored to demonstration defaults.");
    } catch (caught) {
      setFeedback(caught instanceof Error ? caught.message : "Reset failed.");
    }
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Configuration"
        title="Settings"
        description="Tune the demonstration thresholds and processing pacing. Changes are stored in this browser only."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void resetAll()}
            disabled={mutations.reset.isPending}
            data-testid="reset-settings"
          >
            <RotateCcw className="size-4" />
            Restore defaults
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <DemoModeBadge />
        <span className="text-xs text-muted-foreground">
          Model {settings.model.name} {settings.model.version} · updated{" "}
          {formatDateTime(settings.updatedAt)}
        </span>
      </div>

      {feedback ? (
        <Alert variant="info">
          <AlertTitle>Settings</AlertTitle>
          <AlertDescription>{feedback}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="inline-flex items-center gap-2">
              <SlidersHorizontal className="size-4" />
              Decision thresholds
            </CardTitle>
            <CardDescription>
              Applied after the quality gate. A failing quality gate overrides any score at any
              threshold.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="verification-threshold">Verification match threshold</Label>
                <span className="font-mono text-sm tabular-nums" data-testid="verification-threshold-value">
                  {formatNumber(thresholds.verificationMatch, 2)}
                </span>
              </div>
              <Slider
                ariaLabel="Verification match threshold"
                min={0.5}
                max={0.95}
                step={0.01}
                value={thresholds.verificationMatch}
                onValueChange={(value) =>
                  setThresholdsOverride({ ...thresholds, verificationMatch: value })
                }
              />
              <p className="text-[11px] text-muted-foreground">
                At or above this score the comparison returns match; below it returns non-match.
              </p>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="identification-threshold">Identification acceptance threshold</Label>
                <span className="font-mono text-sm tabular-nums" data-testid="identification-threshold-value">
                  {formatNumber(thresholds.identificationAccept, 2)}
                </span>
              </div>
              <Slider
                ariaLabel="Identification acceptance threshold"
                min={0.5}
                max={0.95}
                step={0.01}
                value={thresholds.identificationAccept}
                onValueChange={(value) =>
                  setThresholdsOverride({ ...thresholds, identificationAccept: value })
                }
              />
              <p className="text-[11px] text-muted-foreground">
                The top-ranked candidate is accepted only at or above this score; otherwise the
                result is no acceptable match.
              </p>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="stage-delay">Stage delay</Label>
                <span className="font-mono text-sm tabular-nums">{stageDelayMs} ms</span>
              </div>
              <Slider
                ariaLabel="Stage delay"
                min={80}
                max={1200}
                step={20}
                value={stageDelayMs}
                onValueChange={(value) => setStageDelayOverride(value)}
              />
              <p className="text-[11px] text-muted-foreground">
                Simulated per-stage pacing so the pipeline is legible during a walkthrough.
              </p>
            </div>
            <Button
              onClick={() => void saveThresholds()}
              disabled={mutations.update.isPending}
              data-testid="save-settings"
            >
              <Save className="size-4" />
              {mutations.update.isPending ? "Saving…" : "Save settings"}
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Model</CardTitle>
              <CardDescription>Simulated descriptor — no inference is executed.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Name</span>
                <span className="font-mono">{settings.model.name}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Version</span>
                <span className="font-mono">{settings.model.version}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Framework</span>
                <span>{settings.model.framework}</span>
              </div>
              <p className="pt-1 leading-relaxed text-muted-foreground">{settings.model.note}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Audio normalization</CardTitle>
              <CardDescription>Applied by the simulated preprocessing stage.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Target sample rate</span>
                <span className="font-mono">{settings.audio.targetSampleRate} Hz</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Target channels</span>
                <span className="font-mono">{settings.audio.targetChannels}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Minimum usable speech</span>
                <span className="font-mono">{settings.processing.vadMinSpeechSec} s</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Accepted formats</span>
                <span className="font-mono">{settings.audio.accepted.join(", ")}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Retention and privacy</CardTitle>
              <CardDescription>What this prototype stores and what it never stores.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Persisted keys</span>
                <span className="font-mono">{settings.retention.localStorageKeys.join(", ")}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Stores biometric audio</span>
                <span>No</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Stores embeddings</span>
                <span>No</span>
              </div>
              <p className="pt-1 leading-relaxed text-muted-foreground">
                {settings.retention.notes}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
