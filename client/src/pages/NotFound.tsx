import React from "react";
import { Link } from "react-router-dom";
import { Home, ArrowLeft } from "lucide-react";
import faviconSvg from "@/assets/favicon.svg";

const FAVICON_SIZE = 112;

const NotFound: React.FC = () => {
  return (
    <div className="min-h-dvh w-full flex flex-col items-center justify-center px-4 py-12 bg-coolGrey-50 relative overflow-hidden">
      {/* Soft gradient orbs in background */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden
      >
        <div className="absolute top-1/4 -left-20 w-72 h-72 rounded-full bg-brand-50 blur-3xl" />
        <div className="absolute bottom-1/4 -right-20 w-96 h-96 rounded-full bg-brand-100 blur-3xl" />
      </div>

      <div className="max-w-md w-full text-center relative z-10">
        {/* 404 built from favicon with fixed width/height */}
        <div
          className="flex items-center justify-center gap-2 sm:gap-4 mb-8"
          aria-label="404"
        >
          <img
            src={faviconSvg}
            alt=""
            width={FAVICON_SIZE}
            height={FAVICON_SIZE}
            className="flex-shrink-0 object-contain select-none drop-shadow-lg"
          />
          <img
            src={faviconSvg}
            alt=""
            width={FAVICON_SIZE}
            height={FAVICON_SIZE}
            className="flex-shrink-0 object-contain select-none drop-shadow-lg"
          />
          <img
            src={faviconSvg}
            alt=""
            width={FAVICON_SIZE}
            height={FAVICON_SIZE}
            className="flex-shrink-0 object-contain select-none drop-shadow-lg"
          />
        </div>

        <h1 className="text-xl sm:text-2xl font-semibold text-neutral-800 dark:text-neutral-100 mb-2">
          Page not found
        </h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-8 max-w-xs mx-auto leading-relaxed">
          The page you’re looking for doesn’t exist or has been moved. Check the
          address or head back to the dashboard.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/"
            className="btn-primary btn-md inline-flex items-center gap-2"
          >
            <Home className="w-4 h-4" />
            Go to dashboard
          </Link>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="btn-secondary btn-md inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Go back
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
