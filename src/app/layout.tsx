import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { AppShell } from "@/components/layout/AppShell";
import { SpaceWeatherProvider } from "@/hooks/useSpaceWeather";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SOLAR SENTINEL — Space Weather Intelligence & Early Warning",
  description:
    "Evidence-grounded space-weather intelligence, live NOAA SWPC & NASA DONKI telemetry, ISRO Aditya-L1 context, interactive NASA 3D visualization, and AI impact translation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#141614] text-[#161817]">
        <SpaceWeatherProvider>
          <AppShell>{children}</AppShell>
        </SpaceWeatherProvider>
      </body>
    </html>
  );
}
