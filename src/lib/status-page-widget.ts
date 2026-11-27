/** The one-line snippet customers paste into their own site to show a status page widget. */
export function statusPageWidgetSnippet(origin: string, slug: string): string {
  const base = origin.replace(/\/+$/, "");
  return `<script async src="${escapeHtml(base)}/widget.js" data-page="${escapeHtml(slug)}"></script>`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}
