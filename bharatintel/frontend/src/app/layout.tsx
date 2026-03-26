import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BharatIntel — AI Market Intelligence",
  description: "AI-powered Indian stock market intelligence. Real-time signals, chart patterns, Market GPT, AI video reports.",
  keywords: ["NSE","BSE","Indian stocks","AI trading","market signals","NIFTY"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet" />
      </head>
      <body style={{ fontFamily: "'Syne', sans-serif", background: "#0a0c12", color: "#e8eaf0" }}>
        {children}
      </body>
    </html>
  );
}
