"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  FileAudio,
  Pencil,
  Plus,
  ScrollText,
  ShieldCheck,
  ShieldOff,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/shared/PageHeader";
import { ErrorState, LoadingState, EmptyState } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useMounted,
  useRecordings,
  useSpeaker,
  useSpeakerMutations,
} from "@/hooks/useQueries";
import { formatDateTime, formatDuration, formatBytes } from "@/lib/format";
import type { AudioFormat } from "@/types";

const FORMATS: { value: AudioFormat; label: string }[] = [
  { value: "wav", label: "WAV (PCM)" },
  { value: "mp3", label: "MP3" },
  { value: "flac", label: "FLAC" },
  { value: "ogg", label: "OGG Vorbis" },
  { value: "m4a", label: "M4A (AAC)" },
  { value: "webm", label: "WebM" },
];

export function SpeakerDetailPage({ id }: { id: string }) {
  const router = useRouter();
  const mounted = useMounted();
  const speakerQuery = useSpeaker(id, mounted);
  const recordingsQuery = useRecordings(mounted);
  const mutations = useSpeakerMutations();

  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ displayName: "", pseudonym: "", notes: "" });
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [sessionOpen, setSessionOpen] = useState(false);
  const [consentOpen, setConsentOpen] = useState(false);
  const [consentReference, setConsentReference] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [addForm, setAddForm] = useState({
    originalFilename: "",
    format: "wav" as AudioFormat,
    sampleRate: 16000,
    channels: 1,
    durationSec: 20,
  });
  const [sessionLabel, setSessionLabel] = useState("");

  if (!mounted || speakerQuery.isLoading || recordingsQuery.isLoading) {
    return (
      <AppShell>
        <PageHeader title="Speaker profile" />
        <LoadingState label="Loading speaker profile…" />
      </AppShell>
    );
  }

  if (speakerQuery.isError || !speakerQuery.data) {
    return (
      <AppShell>
        <PageHeader title="Speaker profile" />
        <ErrorState
          title="Speaker not found"
          message={
            speakerQuery.error instanceof Error
              ? speakerQuery.error.message
              : "This profile may have been deleted."
          }
          onRetry={() => speakerQuery.refetch()}
        />
        <Button asChild variant="outline" size="sm">
          <Link href="/speakers">Back to speakers</Link>
        </Button>
      </AppShell>
    );
  }

  const speaker = speakerQuery.data;
  const recordings = recordingsQuery.data ?? [];
  const references = speaker.referenceRecordingIds
    .map((recordingId) => recordings.find((item) => item.recordingId === recordingId))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const consentGranted = speaker.consent.status === "granted";

  function openEdit() {
    setEditForm({
      displayName: speaker.displayName,
      pseudonym: speaker.pseudonym,
      notes: speaker.notes,
    });
    setError(null);
    setEditOpen(true);
  }

  async function saveEdit() {
    setError(null);
    try {
      await mutations.update.mutateAsync({ id: speaker.speakerId, patch: editForm });
      setEditOpen(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Update failed.");
    }
  }

  async function handleDelete() {
    setError(null);
    try {
      await mutations.remove.mutateAsync(speaker.speakerId);
      router.push("/speakers");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Deletion failed.");
      setDeleteOpen(false);
    }
  }

  async function handleGrantConsent() {
    setError(null);
    try {
      await mutations.grantConsent.mutateAsync({
        id: speaker.speakerId,
        reference: consentReference,
      });
      setConsentOpen(false);
      setConsentReference("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Consent update failed.");
    }
  }

  async function handleAddRecording() {
    setError(null);
    if (!addForm.originalFilename.trim()) {
      setError("Enter a filename for the reference recording.");
      return;
    }
    try {
      await mutations.addRecording.mutateAsync({
        id: speaker.speakerId,
        input: {
          originalFilename: addForm.originalFilename.trim(),
          format: addForm.format,
          formatLabel: FORMATS.find((item) => item.value === addForm.format)?.label ?? addForm.format,
          sampleRate: addForm.sampleRate,
          channels: addForm.channels,
          durationSec: addForm.durationSec,
          fileSizeBytes: Math.round(
            addForm.durationSec * addForm.sampleRate * addForm.channels * 2,
          ),
        },
      });
      setAddOpen(false);
      setAddForm((prev) => ({ ...prev, originalFilename: "" }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Adding the recording failed.");
    }
  }

  async function handleOpenSession() {
    setError(null);
    try {
      await mutations.openSession.mutateAsync({ id: speaker.speakerId, label: sessionLabel });
      setSessionOpen(false);
      setSessionLabel("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Session creation failed.");
    }
  }

  return (
    <AppShell>
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/speakers">
            <ArrowLeft className="size-4" />
            Speakers
          </Link>
        </Button>
      </div>

      <PageHeader
        eyebrow={`Speaker ${speaker.speakerId}`}
        title={speaker.displayName}
        description={`${speaker.pseudonym} · enrolled ${formatDateTime(speaker.enrolledAt ?? speaker.createdAt)}`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={openEdit} data-testid="edit-speaker">
              <Pencil className="size-4" />
              Edit metadata
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                setError(null);
                setDeleteOpen(true);
              }}
              data-testid="delete-speaker"
            >
              <Trash2 className="size-4" />
              Delete speaker
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap gap-2">
        <StatusBadge value={speaker.enrollmentStatus} />
        <StatusBadge value={speaker.consent.status} />
        <span className="text-xs text-muted-foreground">
          {speaker.referenceRecordingIds.length} reference recording(s) ·{" "}
          {speaker.sessions.length} session(s)
        </span>
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Action failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="inline-flex items-center gap-2">
              <ShieldCheck className="size-4" />
              Consent
            </CardTitle>
            <CardDescription>Explicit consent is required before enrollment.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Status</dt>
                <dd>
                  <StatusBadge value={speaker.consent.status} />
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Reference</dt>
                <dd className="font-mono">{speaker.consent.reference || "—"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Granted</dt>
                <dd>{speaker.consent.grantedAt ? formatDateTime(speaker.consent.grantedAt) : "—"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Scope</dt>
                <dd>{speaker.consent.scope.replace(/_/g, " ")}</dd>
              </div>
            </dl>
            <div className="flex gap-2">
              {consentGranted ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setError(null);
                    void mutations.revokeConsent.mutateAsync(speaker.speakerId);
                  }}
                  disabled={mutations.revokeConsent.isPending}
                  data-testid="revoke-consent"
                >
                  <ShieldOff className="size-4" />
                  Revoke
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setError(null);
                    setConsentOpen(true);
                  }}
                  data-testid="grant-consent"
                >
                  <ShieldCheck className="size-4" />
                  Record consent
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Enrollment sessions</CardTitle>
            <CardDescription>Multiple sessions are supported per speaker.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {speaker.sessions.length === 0 ? (
              <p className="text-xs text-muted-foreground">No sessions recorded yet.</p>
            ) : (
              <ul className="space-y-2">
                {speaker.sessions.map((session) => (
                  <li key={session.sessionId} className="rounded-md border border-border p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium">{session.label}</p>
                      <StatusBadge value={session.status} />
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {formatDateTime(session.startedAt)} · {session.recordingIds.length} recording
                      {session.recordingIds.length === 1 ? "" : "s"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setError(null);
                setSessionOpen(true);
              }}
              data-testid="open-session"
            >
              <Plus className="size-4" />
              New session
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="inline-flex items-center gap-2">
              <ScrollText className="size-4" />
              Profile notes
            </CardTitle>
            <CardDescription>Non-biometric metadata only.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs leading-relaxed text-muted-foreground">
              {speaker.notes || "No notes recorded."}
            </p>
            <dl className="space-y-1.5 border-t border-border pt-3 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Created</dt>
                <dd>{formatDateTime(speaker.createdAt)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Updated</dt>
                <dd>{formatDateTime(speaker.updatedAt)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Source</dt>
                <dd className="capitalize">{speaker.source}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <CardTitle>Reference recordings</CardTitle>
              <CardDescription>
                Metadata records used to represent this speaker in the demonstration collection.
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setError(null);
                  setAddOpen(true);
                }}
                disabled={!consentGranted}
                data-testid="open-add-recording"
              >
                <Plus className="size-4" />
                Add reference recording
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {!consentGranted ? (
            <Alert variant="warning">
              <AlertTitle>Consent required</AlertTitle>
              <AlertDescription>
                Reference recordings cannot be added while consent is {speaker.consent.status}.
                Record explicit consent first.
              </AlertDescription>
            </Alert>
          ) : null}

          {references.length === 0 ? (
            <EmptyState
              icon={<FileAudio className="size-6" />}
              title="No reference recordings"
              description="Add a reference recording record to complete enrollment for this speaker."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Filename</TableHead>
                  <TableHead>Designation</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Format</TableHead>
                  <TableHead>Size</TableHead>
                  <TableHead>Quality</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {references.map((recording) => (
                  <TableRow key={recording.recordingId}>
                    <TableCell>
                      <p className="font-medium">{recording.originalFilename}</p>
                      <p className="text-[11px] text-muted-foreground">{recording.recordingId}</p>
                    </TableCell>
                    <TableCell className="capitalize">{recording.designation}</TableCell>
                    <TableCell className="tabular-nums">
                      {formatDuration(recording.durationSec)}
                    </TableCell>
                    <TableCell className="text-xs">{recording.formatLabel}</TableCell>
                    <TableCell className="tabular-nums">
                      {formatBytes(recording.fileSizeBytes)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge value={recording.quality.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setError(null);
                          void mutations.removeRecording
                            .mutateAsync({ id: speaker.speakerId, recordingId: recording.recordingId })
                            .catch((caught: unknown) =>
                              setError(
                                caught instanceof Error ? caught.message : "Removal failed.",
                              ),
                            );
                        }}
                        data-testid={`remove-recording-${recording.recordingId}`}
                      >
                        <Trash2 className="size-4" />
                        Remove
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Deletion policy</CardTitle>
          <CardDescription>Applies when this profile is deleted.</CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="list-inside list-decimal space-y-1 text-xs text-muted-foreground">
            <li>The speaker profile record is removed.</li>
            <li>All recordings assigned to the speaker are removed from the demonstration collection.</li>
            <li>Derived mock embedding references for those recordings are removed.</li>
            <li>
              Verification results referencing the removed recordings and identification results
              queried from them are removed, with their history entries and generated reports.
            </li>
            <li>Identification results that accepted this speaker are re-ranked and, if no candidate still qualifies, downgraded to no acceptable match.</li>
            <li>An audit event is written describing the deletion.</li>
          </ol>
          <p className="mt-3 text-[11px] text-muted-foreground">
            The future backend must perform the equivalent deletion inside restricted storage,
            including stored recordings, embeddings and derived model artefacts, within a defined
            retention window.
          </p>
        </CardContent>
      </Card>

      <Dialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit profile metadata"
        description="Only non-biometric metadata can be edited."
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => void saveEdit()} disabled={mutations.update.isPending}>
              Save
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="edit-name">Display name</Label>
            <Input
              id="edit-name"
              value={editForm.displayName}
              onChange={(event) =>
                setEditForm((prev) => ({ ...prev, displayName: event.target.value }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-pseudonym">Pseudonym</Label>
            <Input
              id="edit-pseudonym"
              value={editForm.pseudonym}
              onChange={(event) =>
                setEditForm((prev) => ({ ...prev, pseudonym: event.target.value }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-notes">Notes</Label>
            <Textarea
              id="edit-notes"
              value={editForm.notes}
              onChange={(event) => setEditForm((prev) => ({ ...prev, notes: event.target.value }))}
            />
          </div>
        </div>
      </Dialog>

      <Dialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete speaker profile"
        description="This action removes the profile and all derived demonstration data."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleDelete()}
              disabled={mutations.remove.isPending}
              data-testid="confirm-delete-speaker"
            >
              {mutations.remove.isPending ? "Deleting…" : "Delete permanently"}
            </Button>
          </>
        }
      >
        <p className="text-sm">
          Deleting <strong>{speaker.displayName}</strong> will remove{" "}
          {speaker.referenceRecordingIds.length} reference recording(s), their mock embedding
          references, and any derived comparison history that depends on them.
        </p>
      </Dialog>

      <Dialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add reference recording"
        description="Registers metadata only. Audio bytes are never stored in the browser."
        footer={
          <>
            <Button variant="ghost" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => void handleAddRecording()}
              disabled={mutations.addRecording.isPending}
              data-testid="submit-add-recording"
            >
              Add recording
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="rec-filename">Filename</Label>
            <Input
              id="rec-filename"
              value={addForm.originalFilename}
              placeholder={`${speaker.pseudonym.toLowerCase().replace(/\s+/g, "_")}_reference_04.wav`}
              onChange={(event) =>
                setAddForm((prev) => ({ ...prev, originalFilename: event.target.value }))
              }
              data-testid="recording-filename-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="rec-format">Format</Label>
              <Select
                id="rec-format"
                value={addForm.format}
                onChange={(event) =>
                  setAddForm((prev) => ({ ...prev, format: event.target.value as AudioFormat }))
                }
              >
                {FORMATS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rec-rate">Sample rate</Label>
              <Select
                id="rec-rate"
                value={String(addForm.sampleRate)}
                onChange={(event) =>
                  setAddForm((prev) => ({ ...prev, sampleRate: Number(event.target.value) }))
                }
              >
                <option value="8000">8000 Hz</option>
                <option value="16000">16000 Hz</option>
                <option value="44100">44100 Hz</option>
                <option value="48000">48000 Hz</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rec-channels">Channels</Label>
              <Select
                id="rec-channels"
                value={String(addForm.channels)}
                onChange={(event) =>
                  setAddForm((prev) => ({ ...prev, channels: Number(event.target.value) }))
                }
              >
                <option value="1">Mono</option>
                <option value="2">Stereo</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rec-duration">Duration (seconds)</Label>
              <Input
                id="rec-duration"
                type="number"
                min={1}
                max={600}
                value={addForm.durationSec}
                onChange={(event) =>
                  setAddForm((prev) => ({ ...prev, durationSec: Number(event.target.value) }))
                }
              />
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Estimated file size:{" "}
            {formatBytes(addForm.durationSec * addForm.sampleRate * addForm.channels * 2)}.
          </p>
        </div>
      </Dialog>

      <Dialog
        open={sessionOpen}
        onClose={() => setSessionOpen(false)}
        title="New enrollment session"
        description="Sessions group reference recordings over time."
        footer={
          <>
            <Button variant="ghost" onClick={() => setSessionOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => void handleOpenSession()} disabled={mutations.openSession.isPending}>
              Create session
            </Button>
          </>
        }
      >
        <div className="space-y-1.5">
          <Label htmlFor="session-label">Session label</Label>
          <Input
            id="session-label"
            value={sessionLabel}
            placeholder="Second enrollment session"
            onChange={(event) => setSessionLabel(event.target.value)}
            data-testid="session-label-input"
          />
        </div>
      </Dialog>

      <Dialog
        open={consentOpen}
        onClose={() => setConsentOpen(false)}
        title="Record explicit consent"
        description="Consent is required before reference recordings can be added."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConsentOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => void handleGrantConsent()}
              disabled={mutations.grantConsent.isPending}
              data-testid="submit-consent"
            >
              Record consent
            </Button>
          </>
        }
      >
        <div className="space-y-1.5">
          <Label htmlFor="consent-ref">Consent reference</Label>
          <Input
            id="consent-ref"
            value={consentReference}
            placeholder="DEMO-CONSENT-0004"
            onChange={(event) => setConsentReference(event.target.value)}
            data-testid="grant-consent-reference"
          />
        </div>
      </Dialog>
    </AppShell>
  );
}
