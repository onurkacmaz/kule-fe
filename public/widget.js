(async () => {
  const labels = {
    operational: "All systems operational",
    degraded_performance: "Degraded performance",
    partial_outage: "Partial outage",
    major_outage: "Major outage",
    maintenance: "Under maintenance",
  };

  try {
    const tag = document.currentScript;
    if (!(tag instanceof HTMLScriptElement)) return;

    const slug = tag.getAttribute("data-page") || "";
    if (!/^[a-z0-9-]{1,60}$/.test(slug)) return;

    const origin = new URL(tag.src).origin;
    const response = await fetch(`${origin}/api/backend/public/status-pages/${slug}/widget`, {
      credentials: "omit",
    });
    if (!response.ok) return;

    const data = await response.json();
    const label = labels[data && data.status];
    if (!label || typeof data.name !== "string" || typeof data.url !== "string") return;

    const url = new URL(data.url, origin);
    if (url.protocol !== "http:" && url.protocol !== "https:") return;

    const link = document.createElement("a");
    // The validated absolute address, never the raw value: a relative one would resolve against the host site.
    link.setAttribute("href", url.href);
    link.style.color = "inherit";
    link.textContent = `${data.name}: ${label}`;

    const span = document.createElement("span");
    span.append(link);
    tag.after(span);
  } catch (_) {
    // The host page must never break because of this widget.
  }
})();
