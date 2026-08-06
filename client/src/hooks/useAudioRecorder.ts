import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/ogg",
  "audio/mp4",
];

const getSupportedMimeType = () => {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    return null;
  }
  return MIME_TYPES.find((mimeType) => MediaRecorder.isTypeSupported(mimeType)) ?? null;
};

const isSecureContext = () =>
  typeof window !== "undefined" &&
  (window.isSecureContext ||
    window.location.hostname === "crm.intellisolar.in")

const getFileExtension = (mimeType: string) => {
  if (mimeType.includes("mp4")) return "m4a";
  if (mimeType.includes("ogg")) return "ogg";
  return "webm";
};

const formatDuration = (seconds: number) => {
  const mins = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");
  const secs = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0");

  return `${mins}:${secs}`;
};

export const useAudioRecorder = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const startedAtRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);

  const stopTracks = useCallback(() => {
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    recorderRef.current = null;
  }, []);

  useEffect(() => stopTracks, [stopTracks]);

  const clearAudio = useCallback(() => {
    stopTracks();
    chunksRef.current = [];
    startedAtRef.current = null;
    setIsRecording(false);
    setAudioFile(null);
    setDurationSeconds(0);
    setError(null);
  }, [stopTracks]);

  const startRecording = useCallback(async () => {
    if (!isSecureContext()) {
      setError("Audio recording requires a secure connection (HTTPS). Please contact your administrator.");
      return;
    }

    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError("Microphone recording is not supported in this browser.");
      return;
    }

    try {
      setError(null);
      chunksRef.current = [];
      setAudioFile(null);
      setDurationSeconds(0);

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = getSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      streamRef.current = stream;
      recorderRef.current = recorder;
      startedAtRef.current = Date.now();

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        stopTracks();
        setIsRecording(false);
        setError("Unable to record audio. Please try again.");
      };

      recorder.onstop = () => {
        const finalMimeType = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: finalMimeType });
        const elapsedSeconds = startedAtRef.current
          ? Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000))
          : 0;

        stopTracks();
        chunksRef.current = [];
        startedAtRef.current = null;
        setIsRecording(false);

        if (!blob.size) {
          setError("Recorded audio is empty. Please try again.");
          return;
        }

        const extension = getFileExtension(finalMimeType);
        setAudioFile(
          new File([blob], `voice-note-${Date.now()}.${extension}`, {
            type: finalMimeType,
          }),
        );
        setDurationSeconds(elapsedSeconds);
      };

      recorder.start();
      setIsRecording(true);

      intervalRef.current = window.setInterval(() => {
        if (!startedAtRef.current) return;
        setDurationSeconds(Math.max(1, Math.floor((Date.now() - startedAtRef.current) / 1000)));
      }, 250);
    } catch {
      stopTracks();
      setIsRecording(false);
      setError("Microphone permission is required to record audio.");
    }
  }, [stopTracks]);

  const stopRecording = useCallback(() => {
    if (!recorderRef.current || recorderRef.current.state === "inactive") {
      return;
    }

    recorderRef.current.stop();
  }, []);

  return {
    audioFile,
    clearAudio,
    durationSeconds,
    error,
    formattedDuration: useMemo(
      () => formatDuration(durationSeconds),
      [durationSeconds],
    ),
    hasAudio: Boolean(audioFile),
    isRecording,
    startRecording,
    stopRecording,
  };
};
