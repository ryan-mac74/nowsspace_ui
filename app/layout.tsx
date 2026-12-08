import "./globals.css";
import { Geist, Geist_Mono } from "next/font/google";
import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Toaster } from "sonner";
import { APP_TITLE, APP_DESCRIPTION, PROJECT_NAME } from "./core/config";
import ThemeProvider from "./context/theme";
import { themeInitScript } from "./context/themeScript";
import PWAManager from "./components/PWAManager";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: APP_TITLE,
  description: APP_DESCRIPTION,
  applicationName: PROJECT_NAME,
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  // iOS homescreen app behavior
  appleWebApp: {
    capable: true,
    title: PROJECT_NAME,
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
};

// Match the browser/OS chrome to the light/dark page backgrounds
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Apply saved/OS theme before first paint to avoid a flash */}
        {/* Browsers hide the nonce attribute after load, so skip the hydration check on it */}
        <script
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: themeInitScript }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white">
        <ThemeProvider>
          {/* Render Children */}
          {children}
        </ThemeProvider>

        {/* Render Sonner Toast Notifications */}
        <Toaster position="top-right" richColors closeButton />

        {/* Register the PWA service worker & Prompt for app updates */}
        <PWAManager />
      </body>
    </html>
  );
}
