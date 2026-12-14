import type { Metadata, Viewport } from "next";
import { Anton, Bebas_Neue, Inter, Teko } from "next/font/google";
import { PwaRegister } from "@/components/pwa/pwa-register";
import "./globals.css";

// Fonts are downloaded at build time and served from our own domain (no Google request from the user's phone).
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const anton = Anton({ variable: "--font-anton", weight: "400", subsets: ["latin"], display: "swap" });
const bebas = Bebas_Neue({ variable: "--font-bebas", weight: "400", subsets: ["latin"], display: "swap" });
const teko = Teko({ variable: "--font-teko", weight: ["500", "600"], subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "WRepTrack — Track every lift. Own every milestone.",
    template: "%s · WRepTrack",
  },
  description:
    "WRepTrack remembers the heaviest weight you lift on every exercise and shows your strength climbing over time. A Signature7 Tech product.",
  applicationName: "WRepTrack",
  authors: [{ name: "Signature7 Tech" }],
  creator: "Signature7 Tech",
  appleWebApp: { capable: true, title: "WRepTrack", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#08090B",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${anton.variable} ${bebas.variable} ${teko.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
