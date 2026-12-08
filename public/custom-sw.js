// A new version of this sw waits until the user accepts the update prompt
self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

// Take control of already-open pages once activated
self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Listen to push events coming from the server Web Push protocol
self.addEventListener("push", (event) => {
  try {
    const data = event.data ? event.data.json() : {};
    const title = data.title || "NowSSpace";
    const options = {
      body: data.body || "You have a new Notification...",
      icon: data.iconUrl || "/icons/icon-192x192.png",
      badge: data.badgeUrl || "/icons/icon-badge.png",
      data: {
        url: data.url || "/", // when notification is clicked
      },
    };
    const tasks = [self.registration.showNotification(title, options)];

    // Dynamically update the app icon badge count if the server passed a number
    if ("setAppBadge" in navigator && data.unreadCount !== undefined) {
      const count = parseInt(data.unreadCount, 10);
      if (count > 0) {
        tasks.push(navigator.setAppBadge(count));
      } else {
        tasks.push(navigator.clearAppBadge());
      }
    }

    event.waitUntil(Promise.all(tasks));
  } catch (err) {
    console.error("❌ Error parsing push event data:", err);
  }
});

// Handle notification click events to navigate user to the specified URL
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const urlToOpen = new URL(
    event.notification.data.url || "/",
    self.location.origin,
  ).href;

  // Look for an existing window/tab with the same URL
  // If none found => open a new one
  const promiseChain = clients
    .matchAll({
      type: "window",
      includeUncontrolled: true,
    })
    .then((windowClients) => {
      let matchingClient = null;

      for (let i = 0; i < windowClients.length; i++) {
        const windowClient = windowClients[i];

        if (windowClient.url === urlToOpen) {
          matchingClient = windowClient;
          break;
        }
      }

      if (matchingClient) {
        return matchingClient.focus();
      }

      return clients.openWindow(urlToOpen);
    });

  event.waitUntil(promiseChain);
});
