"use client";

import { useRef, useState } from "react";
import { Loader2, UploadCloud, X, Image as ImageIcon } from "lucide-react";

type ReceiptAssignment = {
  userId: string;
  assignedAmount: number;
};

type ReceiptItem = {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  positionIndex: number;
  assignments: ReceiptAssignment[];
};

type ReceiptReviewData = {
  title: string;
  merchantName: string;
  totalAmount: number;
  currencyRaw?: string;
  currencyCode?: string;
  currencySymbol?: string;
  receiptDate?: string;
  rawText?: string;
  items: ReceiptItem[];
};

type ScanReceiptModalProps = {
  open: boolean;
  onClose: () => void;
  onScanSuccess: (receipt: ReceiptReviewData) => void;
};

export default function ScanReceiptModal({
  open,
  onClose,
  onScanSuccess,
}: ScanReceiptModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localError, setLocalError] = useState("");
  const [isScanning, setIsScanning] = useState(false);

  if (!open) {
    return null;
  }

  function handleOpenFilePicker() {
    fileInputRef.current?.click();
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] || null;
    setLocalError("");

    if (!file) {
      setSelectedFile(null);
      return;
    }

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png"];

    if (!allowedTypes.includes(file.type)) {
      setSelectedFile(null);
      setLocalError("Sunt acceptate doar fișiere JPG sau PNG.");
      return;
    }

    setSelectedFile(file);
  }

  async function handleUploadAndScan() {
    if (!selectedFile) {
      setLocalError("Te rog selectează mai întâi o imagine a bonului.");
      return;
    }

    try {
      setIsScanning(true);
      setLocalError("");

      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch("/api/ocr/receipt", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        setLocalError(data.message || "Nu s-a putut procesa bonul.");
        return;
      }

      onScanSuccess(data.receipt);
      setSelectedFile(null);
    } catch (error) {
      console.error("OCR upload error:", error);
      setLocalError("A apărut o eroare la încărcarea bonului.");
    } finally {
      setIsScanning(false);
    }
  }

  function handleClose() {
    if (isScanning) {
      return;
    }

    setSelectedFile(null);
    setLocalError("");
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 p-6">
          <h3 className="text-xl font-bold text-slate-900">Scanează un bon</h3>
          <button
            type="button"
            onClick={handleClose}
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
                TripSync extrage produsele și prețurile din bon.
              </p>
            </>
          ) : (
            <>
              <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full border-4 border-orange-100 bg-orange-50">
                <UploadCloud className="h-10 w-10 text-orange-500" />
              </div>

              <h4 className="mb-2 text-lg font-bold text-slate-900">
                Alege o poză a bonului
              </h4>

              <p className="mb-6 text-sm text-slate-500">
                Încarcă o imagine clară, iar aplicația va extrage automat
                comerciantul, totalul și item-urile.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/jpg"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={handleOpenFilePicker}
                className="mb-4 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Selectează imagine
              </button>

              {selectedFile && (
                <div className="mb-4 flex w-full items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4 text-left">
                  <div className="rounded-xl bg-white p-2 shadow-sm">
                    <ImageIcon className="h-5 w-5 text-slate-500" />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
              )}

              {localError && (
                <div className="mb-4 w-full rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
                  {localError}
                </div>
              )}

              <button
                type="button"
                onClick={handleUploadAndScan}
                disabled={!selectedFile}
                className="w-full rounded-xl bg-gradient-to-r from-rose-500 to-orange-400 px-4 py-3 font-bold text-white shadow-md transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Scanează bonul
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}