import React, { useEffect, useRef, useState } from "react";
import { AudioLines, Loader2, Pause, Play } from "lucide-react";
import { useGetDownloadUrlQuery } from "@/services/operations/documentAPI";
import type { CommentAudioPayload } from "@/types/comment";

interface CommentAudioPlayerProps {
  audio: CommentAudioPayload;
}

const formatDuration = (seconds: number) => {
  const mins = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");
  const secs = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0");

  return `${mins}:${secs}`;
};

const CommentAudioPlayer: React.FC<CommentAudioPlayerProps> = ({ audio }) => {
  const { data, isFetching, refetch } = useGetDownloadUrlQuery(audio.document_id);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(audio.duration_seconds || 0);
  const [hasPlaybackError, setHasPlaybackError] = useState(false);
  const downloadUrl = data?.downloadUrl;

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  useEffect(() => {
    const audioElement = audioRef.current;
    if (!audioElement || !downloadUrl) return;

    audioElement.pause();
    audioElement.load();
    setIsPlaying(false);
    setCurrentTime(0);
    setHasPlaybackError(false);
  }, [downloadUrl]);

  const togglePlayback = async () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      return;
    }

    try {
      if (hasPlaybackError) {
        const refreshed = await refetch();
        if (refreshed.data?.downloadUrl) {
          audioRef.current.src = refreshed.data.downloadUrl;
          audioRef.current.load();
        }
      }

      await audioRef.current.play();
    } catch {
      setIsPlaying(false);
      setHasPlaybackError(true);
    }
  };

  const progress = duration > 0 ? Math.min((currentTime / duration) * 100, 100) : 0;
  const isAudioReady = Boolean(downloadUrl);

  return (
    <div className="mt-2 flex items-center gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 dark:bg-neutral-900 dark:border-neutral-800 px-3 py-2">
      <button
        type="button"
        onClick={togglePlayback}
        disabled={!isAudioReady || isFetching}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-white disabled:cursor-not-allowed disabled:bg-neutral-300"
      >
        {isFetching ? (
          <Loader2 size={16} className="animate-spin" />
        ) : isPlaying ? (
          <Pause size={16} />
        ) : (
          <Play size={16} className="ml-0.5" />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-xs text-neutral-500">
          <AudioLines size={14} />
          <span className="truncate">{audio.file_name || "Voice note"}</span>
        </div>

        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
          <div
            className="h-full rounded-full bg-brand-600 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <span className="text-xs font-medium text-neutral-500">
        {formatDuration(duration || 0)}
      </span>

      <audio
        ref={audioRef}
        src={downloadUrl}
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => {
          const nextDuration = event.currentTarget.duration;
          if (Number.isFinite(nextDuration) && nextDuration > 0) {
            setDuration(nextDuration);
          }
        }}
        onError={() => {
          setIsPlaying(false);
          setHasPlaybackError(true);
        }}
      />
    </div>
  );
};

export default CommentAudioPlayer;
