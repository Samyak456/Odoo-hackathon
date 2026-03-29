import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Reimbursely",
  description: "OCR-first reimbursement management for multi-step approvals",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
