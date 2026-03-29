"use client";

import { useState, useTransition } from "react";
import Tesseract from "tesseract.js";
import { parseReceiptText } from "@/lib/ocr";

export function ReceiptScanner({
  onParsed,
}: {
  onParsed: (payload: {
    title: string;
    merchantName: string;
    amount: string;
    date: string;
    description: string;
    category: string;
    receiptText: string;
  }) => void;
}) {
  const [status, setStatus] = useState("Upload a receipt and OCR will draft the expense.");
  const [isPending, startTransition] = useTransition();

  async function handleFile(file: File | null) {
    if (!file) {
      return;
    }

    setStatus("Scanning receipt...");

    startTransition(async () => {
      try {
        const result = await Tesseract.recognize(file, "eng");
        const parsed = parseReceiptText(result.data.text);
        onParsed({
          ...parsed,
          receiptText: result.data.text,
        });
        setStatus("Receipt parsed. Review the fields and submit.");
      } catch {
        setStatus("OCR failed on this file. You can still fill the form manually.");
      }
    });
  }

  return (
    <div className="scanner-card">
      <label className="file-picker">
        <span>{isPending ? "Scanning..." : "Scan Receipt"}</span>
        <input type="file" accept="image/*" onChange={(e) => handleFile(e.target.files?.[0] ?? null)} />
      </label>
      <p>{status}</p>
    </div>
  );
}
