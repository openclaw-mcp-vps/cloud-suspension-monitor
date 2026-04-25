import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "@/app/globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://cloud-suspension-monitor.com"),
  title: "Cloud Suspension Monitor | Prevent Unexpected Cloud Account Suspensions",
  description:
    "Monitor billing anomalies, usage spikes, and policy violations across AWS, GCP, and Azure before account suspensions happen.",
  keywords: [
    "cloud suspension",
    "aws billing alerts",
    "gcp account suspension",
    "azure usage anomaly detection",
    "devops monitoring",
  ],
  openGraph: {
    title: "Cloud Suspension Monitor",
    description:
      "Get alerts before AWS, GCP, or Azure suspend your account due to billing, policy, or usage anomalies.",
    type: "website",
    url: "https://cloud-suspension-monitor.com",
    siteName: "Cloud Suspension Monitor",
  },
  twitter: {
    card: "summary_large_image",
    title: "Cloud Suspension Monitor",
    description:
      "Predict suspension risks across AWS, GCP, and Azure with anomaly detection and real-time alerts.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
