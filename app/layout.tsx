import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./medplus.css";

export const metadata: Metadata = {
  title: "Med+ | Care continues between visits",
  description: "A patient-centred care coordination prototype connecting healthcare teams and patients.",
  applicationName: "Med+",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f4f6f2",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
