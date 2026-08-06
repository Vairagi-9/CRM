import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, Download, ExternalLink, FileText, Loader2, Printer } from "lucide-react";
import Button from "@/components/common/Button";
import {
  downloadInvoicePdf,
  useGetInvoicePdfQuery,
  useDownloadInvoicePdfMutation,
} from "@/services/operations/invoice/api";

const isSafariBrowser = () => {
  if (typeof window === "undefined") return false;

  const userAgent = window.navigator.userAgent;
  return /Safari/i.test(userAgent) && !/Chrome|CriOS|Chromium|Android|FxiOS|EdgiOS/i.test(userAgent);
};

const InvoicePdfView = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const downloadMutation = useDownloadInvoicePdfMutation();
  const isSafari = useMemo(() => isSafariBrowser(), []);
  const {
    data: pdfUrl,
    isLoading: isPdfLoading,
    isError: isPdfError,
    refetch: refetchPdf,
  } = useGetInvoicePdfQuery(id);

  const openPdfUrl = (targetUrl: string | undefined | null) => {
    if (!targetUrl) return;

    const popup = window.open(targetUrl, "_blank", "noopener,noreferrer");
    if (!popup) {
      window.location.assign(targetUrl);
    }
  };

  const handlePrint = () => {
    if (isSafari) {
      openPdfUrl(pdfUrl);
      return;
    }

    const iframe = document.getElementById("invoice-pdf-iframe") as HTMLIFrameElement | null;

    try {
      iframe?.contentWindow?.focus();
      iframe?.contentWindow?.print();
    } catch {
      openPdfUrl(pdfUrl);
    }
  };

  const handleDownload = () => {
    if (!id) return;

    if (isSafari) {
      openPdfUrl(pdfUrl);
      return;
    }

    downloadMutation.mutate(id);
  };

  const handleOpenInNewTab = () => {
    openPdfUrl(pdfUrl);
  };

  const handleRetry = () => {
    void refetchPdf();
  };

  const handleFallbackOpen = async () => {
    if (!id) return;
    await downloadInvoicePdf(id);
  };

  if (!id) {
    return (
      <div className="flex h-screen items-center justify-center bg-neutral-100 dark:bg-neutral-900">
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 text-center shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
          <p className="text-sm font-medium text-red-500 dark:text-red-400">No invoice ID provided.</p>
          <Button variant="outline" size="sm" onClick={() => navigate("/invoices")} className="mt-4 rounded-xl">
            Go to Invoices
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-neutral-100 dark:bg-neutral-900">
      <div className="flex items-center justify-between border-b border-neutral-200 overflow-y-auto bg-white px-6 py-4 dark:border-neutral-700 dark:bg-neutral-900">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/invoices")}
            className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-700 dark:hover:text-neutral-100"
          >
            <ChevronLeft size={18} /> Back
          </button>
          <div className="h-6 w-px bg-neutral-200 dark:bg-neutral-700" />
          <div className="flex items-center gap-2">
            <FileText size={20} className="text-amber-500" />
            <span className="text-lg font-semibold text-neutral-800 dark:text-neutral-100">Invoice PDF</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleOpenInNewTab}
            disabled={!pdfUrl || isPdfLoading}
            className="flex items-center gap-2 rounded-xl"
          >
            <ExternalLink size={16} /> Open
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
            disabled={!pdfUrl || isPdfLoading}
            className="flex items-center gap-2 rounded-xl"
          >
            <Printer size={16} /> Print
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleDownload}
            loading={downloadMutation.isPending}
            disabled={(!pdfUrl && !isSafari) || isPdfLoading}
            className="flex items-center gap-2 rounded-xl"
          >
            {!downloadMutation.isPending && <Download size={16} />}
            {isSafari ? "Open PDF" : "Download"}
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden bg-white p-4 dark:bg-neutral-900">
        <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-white shadow-sm dark:bg-neutral-900">
          {isPdfLoading ? (
            <div className="flex flex-col items-center gap-3 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
              <div>
                <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">Loading invoice PDF</p>
                <p className="mt-1 text-[13px] text-neutral-500 dark:text-neutral-400">
                  Preparing a browser-safe preview.
                </p>
              </div>
            </div>
          ) : null}

          {!isPdfLoading && isPdfError ? (
            <div className="max-w-md rounded-2xl border border-neutral-200 bg-neutral-50 p-6 text-center dark:border-neutral-700 dark:bg-neutral-800/50">
              <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                We couldn&apos;t load the invoice preview.
              </p>
              <p className="mt-2 text-[13px] leading-5 text-neutral-500 dark:text-neutral-400">
                This usually happens when the browser blocks direct PDF embedding or the file request fails.
              </p>
              <div className="mt-4 flex items-center justify-center gap-3">
                <Button variant="outline" size="sm" onClick={handleRetry} className="rounded-xl">
                  Retry
                </Button>
                <Button variant="primary" size="sm" onClick={handleFallbackOpen} className="rounded-xl text-white">
                  Open PDF
                </Button>
              </div>
            </div>
          ) : null}

          {!isPdfLoading && !isPdfError && pdfUrl ? (
            isSafari ? (
              <div className="max-w-2xl rounded-2xl border border-neutral-200 bg-neutral-50 p-6 text-center dark:border-neutral-700 dark:bg-neutral-800/50">
                <p>Click To Open-PDF</p>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleOpenInNewTab}
                  className="mt-4 rounded-xl text-white"
                >
                  <ExternalLink size={16} /> Open Invoice PDF
                </Button>
              </div>
            ) : (
              <iframe
                id="invoice-pdf-iframe"
                src={pdfUrl}
                className="h-full w-full border-0"
                title="Invoice PDF"
              />
            )
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default InvoicePdfView;
