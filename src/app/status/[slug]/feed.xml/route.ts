import { getPublicStatusPage } from "@/lib/public-status";
import { publicOrigin } from "@/lib/request-origin";

function escape(value: string): string {
  return value.replace(/[<>&'"]/g, (character) => `&#${character.charCodeAt(0)};`);
}

/** An Atom feed of the page's incidents and maintenance, for feed readers and chat integrations. */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getPublicStatusPage(slug, "en");

  if (!result || result.kind !== "page") {
    return new Response("Not found", { status: 404 });
  }

  const page = result.page;
  const link = `${publicOrigin(request)}/status/${slug}`;
  const entries = [
    ...page.incidents.map((incident) => ({
      id: `${link}#incident-${incident.started_at}`,
      title: incident.title ?? incident.monitor,
      updated: incident.updates[0]?.created_at ?? incident.resolved_at ?? incident.started_at,
      content: [
        incident.resolved_at ? `Resolved ${incident.resolved_at}` : `Ongoing since ${incident.started_at}`,
        ...incident.updates.map((update) => `${update.created_at} — ${update.status}: ${update.message}`),
      ].join("\n"),
    })),
    ...(page.maintenances ?? []).map((maintenance) => ({
      id: `${link}#maintenance-${maintenance.starts_at}`,
      title: `Maintenance: ${maintenance.title}`,
      updated: maintenance.starts_at,
      content: `${maintenance.starts_at} – ${maintenance.ends_at}\n${maintenance.description ?? ""}`,
    })),
  ].sort((a, b) => b.updated.localeCompare(a.updated));

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${escape(page.title)}</title>
  <id>${escape(link)}</id>
  <link href="${escape(link)}"/>
  <link rel="self" href="${escape(`${link}/feed.xml`)}"/>
  <updated>${escape(entries[0]?.updated ?? page.generated_at)}</updated>
${entries
  .map(
    (entry) => `  <entry>
    <title>${escape(entry.title)}</title>
    <id>${escape(entry.id)}</id>
    <link href="${escape(link)}"/>
    <updated>${escape(entry.updated)}</updated>
    <content type="text">${escape(entry.content)}</content>
  </entry>`,
  )
  .join("\n")}
</feed>
`;

  return new Response(xml, {
    headers: { "Content-Type": "application/atom+xml; charset=utf-8", "Cache-Control": "public, max-age=60" },
  });
}
