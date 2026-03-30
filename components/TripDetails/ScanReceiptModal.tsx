"use client";

import { Loader2, UploadCloud, X } from "lucide-react";

type ScanReceiptModalProps = {
  open: boolean;
  isScanning: boolean;
  onClose: () => void;
  onSimulateScan: () => void;
};

export default function ScanReceiptModal({
  open,
  isScanning,
  onClose,
  onSimulateScan,
}: ScanReceiptModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 p-6">
          <h3 className="text-xl font-bold text-slate-900">Scanează un bon</h3>
          <button
            onClick={onClose}
            disabled={isScanning}
            className="text-slate-400 transition hover:text-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="flex flex-col items-center justify-center p-8 text-center">
          {isScanning ? (
            <>
              <Loader2 className="mb-4 h-16 w-16 animate-spin text-orange-500" />
              <h4 className="mb-2 text-lg font-bold text-slate-900">
                Analizăm bonul...
              </h4>
              <p className="text-sm text-slate-500">
                AI-ul TripSync extrage produsele și prețurile.
              </p>
            </>
          ) : (
            <>
              <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full border-4 border-orange-100 bg-orange-50">
                <UploadCloud className="h-10 w-10 text-orange-500" />
              </div>

              <h4 className="mb-2 text-lg font-bold text-slate-900">
                Alege sau fă o poză
              </h4>

              <p className="mb-8 text-sm text-slate-500">
                Încarcă o poză clară a bonului fiscal, iar noi vom extrage
                automat datele importante.
              </p>

              <button
                onClick={onSimulateScan}
                className="w-full rounded-xl bg-gradient-to-r from-rose-500 to-orange-400 px-4 py-3 font-bold text-white shadow-md transition hover:opacity-90"
              >
                Simulează încărcarea
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}