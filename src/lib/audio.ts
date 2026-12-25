import type { AudioFormat, AudioMeasurement, AudioRecording } from "@/types";
import { stablePeaks } from "./random";
import { DEFAULT_SETTINGS } from "@/config/demo";

const FORMAT_LABELS: Record<string, string> = {
  wav: "WAV (PCM)",
  mp3: "MP3",
  flac: "FLAC",
  ogg: "OGG Vorbis",
  m4a: "M4A (AAC)",
  webm: "WebM",
  wma: "WMA (unsupported)",
};

export function detectFormat(filename: string): {
  format: AudioFormat;
  formatLabel: string;
  supported: boolean;
} {
  const extension = filename.split(".").pop()?.toLowerCase() ?? "";
  const supported = (DEFAULT_SETTINGS.audio.accepted as string[]).includes(extension);
  const format = (extension || "unknown") as AudioFormat;
  return {
    format,
    formatLabel: FORMAT_LABELS[format] ?? (extension.toUpperCase() || "Unknown"),
    supported,
  };
}

export function peaksForRecording(recording: AudioRecording, count = 160): number[] {
  return stablePeaks(`${recording.recordingId}~${recording.originalFilename}`, count);
}

export function computePeaksFromBuffer(buffer: AudioBuffer, count = 160): number[] {
  const data = buffer.getChannelData(0);
  const block = Math.max(1, Math.floor(data.length / count));
  const peaks: number[] = [];
  for (let index = 0; index < count; index += 1) {
    const start = index * block;
    let max = 0;
    for (let offset = 0; offset < block && start + offset < data.length; offset += 1) {
      const value = Math.abs(data[start + offset]);
      if (value > max) max = value;
    }
    peaks.push(Math.min(1, max));
  }
  return peaks;
}

let sharedContext: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!sharedContext) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedContext = new Ctor();
  }
  return sharedContext;
}

export async function measureAudioFile(file: File): Promise<AudioMeasurement & { peaks: number[] }> {
  const buffer = await file.arrayBuffer();
  const context = getAudioContext();
  const decoded = await context.decodeAudioData(buffer.slice(0));
  return {
    durationSec: decoded.duration,
    sampleRate: decoded.sampleRate,
    channels: decoded.numberOfChannels,
    peaks: computePeaksFromBuffer(decoded),
  };
}

export function createObjectUrl(file: File): string {
  return URL.createObjectURL(file);
}

export function releaseObjectUrl(url: string): void {
  URL.revokeObjectURL(url);
}
