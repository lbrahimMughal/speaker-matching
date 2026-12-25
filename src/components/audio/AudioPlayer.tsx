"use client";

import { useRef, useState } from "react";
import { Info, Volume2 } from "lucide-react";
import { Waveform } from "./Waveform";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface AudioPlayerProps {
  objectUrl?: string;
  peaks: number[];
  simulatedCaption?: string;
}

export function AudioPlayer({ objectUrl, peaks, simulatedCaption }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [activeUrl, setActiveUrl] = useState(objectUrl);

  if (objectUrl !== activeUrl) {
    setActiveUrl(objectUrl);
    setProgress(0);
  }

  if (!objectUrl) {
    return (
      <div className="space-y-2">
        <Waveform peaks={peaks} progress={progress} />
        <Alert variant="info">
          <Info className="size-4" />
          <AlertTitle>No audio payload bundled</AlertTitle>
          <AlertDescription>
            {simulatedCaption ??
              "This demonstration fixture has no bundled audio file. The waveform is a deterministic simulated visualization."}{" "}
            Playback becomes available for files you load from this machine.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Waveform peaks={peaks} progress={progress} />
      <audio
        ref={audioRef}
        controls
        src={objectUrl}
        className="w-full"
        onTimeUpdate={(event) => {
          const element = event.currentTarget;
          if (element.duration && Number.isFinite(element.duration)) {
            setProgress(element.currentTime / element.duration);
          }
        }}
        onEnded={() => setProgress(0)}
        data-testid="audio-player"
      />
      <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Volume2 className="size-3" />
        Local file playback through the HTML5 audio element. No audio leaves the browser.
      </p>
    </div>
  );
}
