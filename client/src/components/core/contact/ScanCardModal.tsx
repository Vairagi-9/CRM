import { useRef, useCallback, useState } from "react";
import WebcamLib from "react-webcam";
import {  Camera, Loader2 } from "lucide-react";
import appToast from "@/components/common/toast";
import { extractContactFromImage, mapExtractedToContact } from "@/utils/ocr/extractContact";
import type { ContactFormValues } from "@/components/core/contact/Contactform";
import { formatErrorMessage } from "@/utils/errorFormatter";

type WebcamHandle = {
  getScreenshot: () => string | null;
};
const Webcam: any = WebcamLib;

interface ScanCardModalProps {
  onClose: () => void;
  onExtracted: (values: Partial<ContactFormValues>) => void;
}

const ScanCardModal = ({ onClose, onExtracted }: ScanCardModalProps) => {
  const webcamRef = useRef<WebcamHandle | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const captureImage = useCallback(async () => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (!imageSrc) return;
    setLoading(true);
    setError(null);
    try {
      const extracted = await extractContactFromImage(imageSrc);
      const mapped = mapExtractedToContact(extracted);
      onExtracted(mapped);
      onClose();
    } catch (error: unknown) {
      const message = formatErrorMessage(error);
      setError(message);
      appToast.error(message);
    } finally {
      setLoading(false);
    }
  }, [onClose, onExtracted]);

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="w-full rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-700" style={{ height: "400px" }}>
        <Webcam
          ref={webcamRef}
          screenshotFormat="image/jpeg"
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          videoConstraints={{ facingMode: "environment" }}
        />
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="flex justify-end">
        <button
          onClick={captureImage}
          disabled={loading}
          className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
        >
          {loading
            ? <><Loader2 className="w-4 h-4 animate-spin" /> Extracting...</>
            : <><Camera className="w-4 h-4" /> Capture</>
          }
        </button>
      </div>
    </div>
  );
};

export default ScanCardModal;
