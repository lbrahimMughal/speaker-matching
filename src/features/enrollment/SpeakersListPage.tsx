"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus, UserPlus, Users } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/shared/PageHeader";
import { ErrorState, LoadingState, EmptyState } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { useMounted, useSpeakers, useSpeakerMutations } from "@/hooks/useQueries";
import { formatDate } from "@/lib/format";

export function SpeakersListPage() {
  const mounted = useMounted();
  const speakersQuery = useSpeakers(mounted);
  const mutations = useSpeakerMutations();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    displayName: "",
    pseudonym: "",
    notes: "",
    consentReference: "",
    consentConfirmed: false,
  });
  const [formError, setFormError] = useState<string | null>(null);

  async function handleCreate() {
    setFormError(null);
    if (!form.consentConfirmed) {
      setFormError("Consent must be confirmed before a speaker profile can be created.");
      return;
    }
    if (form.displayName.trim().length < 2) {
      setFormError("Enter a display name with at least two characters.");
      return;
    }
    if (form.consentReference.trim().length < 3) {
      setFormError("Enter a consent reference, for example DEMO-CONSENT-0004.");
      return;
    }
    try {
      await mutations.create.mutateAsync({
        displayName: form.displayName,
        pseudonym: form.pseudonym,
        notes: form.notes,
        consentReference: form.consentReference,
      });
      setForm({
        displayName: "",
        pseudonym: "",
        notes: "",
        consentReference: "",
        consentConfirmed: false,
      });
      setOpen(false);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Speaker creation failed.");
    }
  }

  if (!mounted || speakersQuery.isLoading) {
    return (
      <AppShell>
        <PageHeader title="Speakers" description="Enrollment management." />
        <LoadingState label="Loading speakers…" />
      </AppShell>
    );
  }

  if (speakersQuery.isError) {
    return (
      <AppShell>
        <PageHeader title="Speakers" />
        <ErrorState
          title="Speakers could not be loaded"
          message={speakersQuery.error instanceof Error ? speakersQuery.error.message : undefined}
          onRetry={() => speakersQuery.refetch()}
        />
      </AppShell>
    );
  }

  const speakers = speakersQuery.data ?? [];

  return (
    <AppShell>
      <PageHeader
        eyebrow="Enrollment"
        title="Speaker profiles"
        description="Create profiles, record consent and manage reference recordings for the demonstration collection."
        actions={
          <Button onClick={() => setOpen(true)} size="sm" data-testid="open-create-speaker">
            <Plus className="size-4" />
            New speaker
          </Button>
        }
      />

      {speakers.length === 0 ? (
        <EmptyState
          icon={<Users className="size-6" />}
          title="No enrolled speakers"
          description="Create a speaker profile to begin enrolling reference recordings."
          action={
            <Button size="sm" onClick={() => setOpen(true)}>
              <UserPlus className="size-4" />
              Create speaker
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {speakers.map((speaker) => (
            <Card key={speaker.speakerId}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <CardTitle className="text-base">{speaker.displayName}</CardTitle>
                    <CardDescription>
                      {speaker.pseudonym} · <span className="font-mono">{speaker.speakerId}</span>
                    </CardDescription>
                  </div>
                  <StatusBadge value={speaker.enrollmentStatus} />
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-md border border-border p-2">
                    <p className="tabular-nums text-lg font-semibold">
                      {speaker.referenceRecordingIds.length}
                    </p>
                    <p className="text-[11px] text-muted-foreground">References</p>
                  </div>
                  <div className="rounded-md border border-border p-2">
                    <p className="tabular-nums text-lg font-semibold">{speaker.sessions.length}</p>
                    <p className="text-[11px] text-muted-foreground">Sessions</p>
                  </div>
                  <div className="rounded-md border border-border p-2">
                    <p className="tabular-nums text-lg font-semibold">
                      {speaker.consent.status === "granted" ? "Yes" : "No"}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Consent</p>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Enrolled {formatDate(speaker.enrolledAt ?? speaker.createdAt)} · consent{" "}
                  <StatusBadge value={speaker.consent.status} />
                </p>
                <Button asChild variant="outline" size="sm" className="w-full">
                  <Link href={`/speakers/${speaker.speakerId}`}>
                    Open profile
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Create speaker profile"
        description="Demonstration only. No audio or biometric data is collected."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => void handleCreate()}
              disabled={mutations.create.isPending}
              data-testid="submit-create-speaker"
            >
              {mutations.create.isPending ? "Creating…" : "Create speaker"}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="speaker-name">Display name</Label>
            <Input
              id="speaker-name"
              value={form.displayName}
              placeholder="Casey Diaz"
              onChange={(event) => setForm((prev) => ({ ...prev, displayName: event.target.value }))}
              data-testid="speaker-name-input"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="speaker-pseudonym">Pseudonym (optional)</Label>
            <Input
              id="speaker-pseudonym"
              value={form.pseudonym}
              placeholder="Speaker D"
              onChange={(event) => setForm((prev) => ({ ...prev, pseudonym: event.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="speaker-notes">Profile notes (non-biometric)</Label>
            <Textarea
              id="speaker-notes"
              value={form.notes}
              placeholder="Purpose of enrollment, recording context, …"
              onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="consent-reference">Consent reference</Label>
            <Input
              id="consent-reference"
              value={form.consentReference}
              placeholder="DEMO-CONSENT-0004"
              onChange={(event) =>
                setForm((prev) => ({ ...prev, consentReference: event.target.value }))
              }
              data-testid="consent-reference-input"
            />
          </div>
          <Checkbox
            checked={form.consentConfirmed}
            onCheckedChange={(checked) =>
              setForm((prev) => ({ ...prev, consentConfirmed: checked }))
            }
            label="I confirm that explicit consent has been recorded for this demonstration speaker."
            data-testid="consent-checkbox"
          />
          {formError ? (
            <p className="text-xs text-destructive" role="alert">
              {formError}
            </p>
          ) : null}
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Reference recordings can only be added while consent is granted. The future backend
            must additionally enforce consent tracking, access control, restricted storage and
            deletion obligations.
          </p>
        </div>
      </Dialog>
    </AppShell>
  );
}
