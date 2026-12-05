import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./medplus.css";
import "./medplus-refresh.css";
import "./patient-home.css";
import { PwaRegister } from "@/components/pwa-register";

export const metadata: Metadata = {
  title: "Med+ | Care continues between visits",
  description: "A patient-centred care coordination prototype connecting healthcare teams and patients.",
  applicationName: "Med+",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Med+",
    statusBarStyle: "default",
  },
  icons: {
    icon: "/medplus-icon.svg",
    apple: "/medplus-icon.svg",
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7f9fc",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="bg-background" style={{ colorScheme: "light" }}>
      <body className="font-sans">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
