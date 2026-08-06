import { useEffect, useState, useCallback } from "react";
import Cropper, { type Area } from "react-easy-crop";
import imageCompression from "browser-image-compression";
import { X, ZoomIn, ZoomOut, Check } from "lucide-react";
import { createPortal } from "react-dom";

interface AvatarCropperProps {
  imageSrc: string;
  onDone: (blob: Blob) => void;
  onCancel: () => void;
}

async function getCroppedBlob(imageSrc: string, croppedArea: Area): Promise<Blob> {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    // Only needed for remote URLs; setting it on `blob:` / `data:` can be problematic in some browsers.
    if (/^https?:\/\//i.test(imageSrc)) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = imageSrc;
  });

  const canvas = document.createElement("canvas");
  const size = 400; // output size px
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.drawImage(
    image,
    croppedArea.x,
    croppedArea.y,
    croppedArea.width,
    croppedArea.height,
    0,
    0,
    size,
    size,
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Canvas toBlob failed"))),
      "image/jpeg",
      0.9,
    );
  });
}

export default function AvatarCropper({ imageSrc, onDone, onCancel }: AvatarCropperProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedArea, setCroppedArea] = useState<Area | null>(null);
  const [processing, setProcessing] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setMediaError(null);

    const img = new Image();
    img.onload = () => { if (!cancelled) setMediaError(null); };
    img.onerror = () => {
      if (cancelled) return;
      setMediaError("Could not load the selected image for cropping.");
    };
    img.src = imageSrc;

    return () => { cancelled = true; };
  }, [imageSrc]);

  const onCropComplete = useCallback((_: Area, areaPixels: Area) => {
    setCroppedArea(areaPixels);
  }, []);

  const handleConfirm = async () => {
    if (!croppedArea) return;
    setProcessing(true);
    try {
      const cropped = await getCroppedBlob(imageSrc, croppedArea);
      const compressed = await imageCompression(
        new File([cropped], "avatar.jpg", { type: "image/jpeg" }),
        { maxSizeMB: 0.3, maxWidthOrHeight: 400, useWebWorker: false },
      );
      onDone(compressed);
    } finally {
      setProcessing(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-[420px] bg-white dark:bg-neutral-dark-100 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-neutral-dark-300">
          <h3 className="text-[15px] font-bold text-slate-800 dark:text-neutral-dark-950 font-playfair">
            Crop Profile Photo
          </h3>
          <button
            onClick={onCancel}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-neutral-dark-200 transition-colors"
          >
            <X className="w-4 h-4 text-slate-500 dark:text-neutral-dark-700" />
          </button>
        </div>

        {/* Crop area */}
        <div className="relative w-full h-[320px] bg-neutral-900">
          {mediaError ? (
            <div className="h-full w-full flex items-center justify-center px-6 text-center">
              <p className="text-sm text-white/80">{mediaError}</p>
            </div>
          ) : (
            <Cropper
              image={imageSrc}
              crop={crop}
              zoom={zoom}
              aspect={1}
              cropShape="round"
              showGrid={false}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onCropComplete}
            />
          )}
        </div>

        {/* Zoom slider */}
        <div className="flex items-center gap-3 px-5 py-3 border-t border-slate-100 dark:border-neutral-dark-300">
          <button
            onClick={() => setZoom((z) => Math.max(1, z - 0.1))}
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-neutral-dark-200 transition-colors"
          >
            <ZoomOut className="w-4 h-4 text-slate-500 dark:text-neutral-dark-700" />
          </button>
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="flex-1 accent-[#E97124]"
          />
          <button
            onClick={() => setZoom((z) => Math.min(3, z + 0.1))}
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-neutral-dark-200 transition-colors"
          >
            <ZoomIn className="w-4 h-4 text-slate-500 dark:text-neutral-dark-700" />
          </button>
        </div>

        {/* Actions */}
        <div className="flex gap-3 px-5 pb-5">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 text-[13px] font-semibold border border-slate-200 dark:border-neutral-dark-300 text-slate-600 dark:text-neutral-dark-900 rounded-xl hover:bg-slate-50 dark:hover:bg-neutral-dark-200 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={processing || Boolean(mediaError)}
            className="flex-1 py-2.5 text-[13px] font-semibold bg-[#E97124] text-white rounded-xl hover:bg-[#d4621e] disabled:opacity-60 transition-colors flex items-center justify-center gap-1.5"
          >
            {processing ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            {processing ? "Processing…" : "Apply"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
