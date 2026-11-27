import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "AquaSense — Crowdsourced Water Issue Mapping",
  description:
    "SIH1291: Report and track urban flooding, waterlogging, and water quality issues in real time.",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "AquaSense" },
  openGraph: {
    title: "AquaSense",
    description: "Crowdsourced Water-Issue Mapping for Urban India",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#1a7df0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="bg-[#0b0f15] text-white antialiased">
        <AuthProvider>
          {children}
          <Toaster richColors position="top-right" />
        </AuthProvider>
      </body>
    </html>
  );
}
