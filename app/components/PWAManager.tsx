"use client";

import usePWA from "../hooks/usePWA";

// Mounts the PWA hook to register the service worker and prompt for updates
export default function PWAManager() {
  usePWA();
  return null;
}
