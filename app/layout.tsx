import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PassForge — Password Generator & Strength Checker",
  description:
    "Free password generator and strength checker: create secure random passwords or memorable passphrases, check any password's entropy, crack time and common-password risk. 100% client-side — nothing leaves your device.",
  keywords: [
    "password generator",
    "password strength checker",
    "passphrase generator",
    "entropy calculator",
    "crack time estimator",
    "secure password generator",
    "random password generator",
  ],
  openGraph: {
    title: "PassForge — Password Generator & Strength Checker",
    description:
      "Generate unbreakable passwords or memorable passphrases, and see exactly how long yours would survive an attack. Free, no sign-up, 100% client-side.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
