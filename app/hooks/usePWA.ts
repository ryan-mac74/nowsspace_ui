"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import useLanguage from "./useLanguage";
import { SW_URL, PWA_UPDATE_DISMISSED_KEY, PWA_DISMISS_COOLDOWN_MS } from "../core/config";

// Check if the PWA update prompt was dismissed recently
function wasRecentlyDismissed(): boolean {
  try {
    const last = Number(localStorage.getItem(PWA_UPDATE_DISMISSED_KEY));

    // If the last dismissal was within the cooldown period, don't show the prompt again
    return Boolean(last) && ((Date.now() - last) < PWA_DISMISS_COOLDOWN_MS)
  } catch {
    return false;
  }
}

function saveDismissal() {
  try {
    localStorage.setItem(PWA_UPDATE_DISMISSED_KEY, Date.now().toString());
  } catch {
    // Storage unavailable, the prompt will simply show again next time
  }
}

// Register the service worker and prompt the user when a new version is waiting
export default function usePWA() {
  const { t } = useLanguage();
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const reloadingRef = useRef(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) {
      return;
    }

    const sw = navigator.serviceWorker;
    let registration: ServiceWorkerRegistration | undefined;

    // A worker that finished installing while another one controls the page is an update
    const trackInstalling = (worker: ServiceWorker | null) => {
      worker?.addEventListener("statechange", () => {
        if ((worker.state === "installed") && sw.controller) {
          setWaitingWorker(worker);
        }
      });
    };
    const onUpdateFound = () => trackInstalling(registration?.installing ?? null);

    // Recheck for a new version whenever the user comes back to the tab
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void registration?.update().catch(() => { });
      }
    };

    // Reload once the new worker takes over, but only in the tab that accepted the update
    const onControllerChange = () => {
      if (reloadingRef.current) {
        window.location.reload();
      }
    };

    sw.register(SW_URL, {
      scope: "/",
      // Always refetch the sw script to ensure the latest version is used
      updateViaCache: "none",
    })
      .then((reg) => {
        registration = reg;

        // An update may already be waiting from a previous visit
        if (reg.waiting && sw.controller) {
          setWaitingWorker(reg.waiting);
        }
        trackInstalling(reg.installing);
        reg.addEventListener("updatefound", onUpdateFound);
      })
      .catch((err: unknown) => {
        console.error("❌ Service worker registration failed:", err);
      });

    sw.addEventListener("controllerchange", onControllerChange);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      registration?.removeEventListener("updatefound", onUpdateFound);
      sw.removeEventListener("controllerchange", onControllerChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (!waitingWorker || wasRecentlyDismissed()) {
      return;
    }

    const id = toast(`🔄 ${t("pwa.updateAvailable")}`, {
      duration: Infinity,
      action: {
        label: t("pwa.updateNow"),
        onClick: () => {
          reloadingRef.current = true;
          // Tell the waiting worker to activate, controllerchange then reload the page
          waitingWorker.postMessage({ type: "SKIP_WAITING" });
        },
      },
      cancel: {
        label: t("pwa.updateLater"),
        onClick: saveDismissal,
      },
      // Close button or swipe away
      onDismiss: saveDismissal,
    });

    return () => {
      toast.dismiss(id);
    };
  }, [waitingWorker, t]);
}
