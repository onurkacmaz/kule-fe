/*
 * Kule's service worker: the only job is Web Push. There is deliberately no
 * fetch handler, so nothing is ever cached, not even by accident: monitors,
 * incidents and alerts are live data.
 */

const FALLBACK_TITLE = "Kule";
const ACK_TOKEN = /^[0-9a-fA-F-]{36}\.[0-9a-f]{40}$/;

self.addEventListener("install", () => {
  // Take over as soon as the old worker is gone.
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  const payload = parsePayload(event.data);

  const options = {
    body: (payload && payload.body) || undefined,
    tag: (payload && payload.tag) || undefined,
    // Kept for the click, so the worker does not need to re-parse anything.
    data: payload || undefined,
  };

  if (payload && payload.acknowledge_url) {
    options.actions = [{ action: "ack", title: payload.acknowledge_label || "Acknowledge" }];
  }

  event.waitUntil(self.registration.showNotification(payload ? payload.title : FALLBACK_TITLE, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const payload = event.notification.data || null;
  const token =
    event.action === "ack" && payload && payload.acknowledge_url ? acknowledgementToken(payload.acknowledge_url) : null;

  event.waitUntil(
    (async () => {
      if (token) {
        // The signed link lets whoever holds the notification acknowledge
        // the incident without signing in.
        await fetch(`/api/incident-acknowledgements/${token}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: null }),
        }).catch(() => null);
      }

      await openApp(payload && payload.url ? payload.url : "/dashboard");
    })(),
  );
});/** The alert the backend sent, or null when there is nothing worth showing. */
function parsePayload(data) {
  if (!data) {
    return null;
  }

  let parsed = null;

  try {
    parsed = JSON.parse(data.text());
  } catch (error) {
    return null;
  }

  if (!parsed || typeof parsed.title !== "string" || parsed.title.trim() === "") {
    return null;
  }

  return parsed;
}

/** The signed token at the end of an acknowledgement link, when it is one. */
function acknowledgementToken(url) {
  const token = url.split("/").pop() || "";

  return ACK_TOKEN.test(token) ? token : null;
}

/** Opens the address inside the app, focusing the window that is already open. */
async function openApp(url) {
  const requested = new URL(url, self.location.origin);
  // A tampered payload must not phish the user out of the app.
  const target = requested.origin === self.location.origin ? requested : new URL("/dashboard", self.location.origin);

  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });

  for (const client of windows) {
    const clientUrl = new URL(client.url);

    if (clientUrl.origin === target.origin) {
      await client.focus();

      if (clientUrl.href !== target.href) {
        await client.navigate(target.href);
      }

      return;
    }
  }

  await self.clients.openWindow(target.href);
}
