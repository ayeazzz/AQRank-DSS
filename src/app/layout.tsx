import type { Metadata } from "next";
import { DssProvider } from "@/context/DssContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "AQ-Rank — Air Quality Ranking DSS",
  description:
    "Decision Support System prioritas penanganan polusi udara menggunakan pembobotan Rank Sum dan perankingan TOPSIS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Manrope:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full bg-[#F6F6F2] text-[#14211B]">
        <DssProvider>{children}</DssProvider>
      </body>
    </html>
  );
}
