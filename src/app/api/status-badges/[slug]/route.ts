import { backendUrl } from "@/lib/api/server";

const SLUG = /^[a-z0-9-]{1,60}$/;

/** The SVG badge of a status page, served from the app's own address so it can be embedded anywhere. */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  if (!SLUG.test(slug)) {
    return new Response("Not found", { status: 404 });
  }

  const query = new URL(request.url).searchParams.toString();
  const response = await fetch(
    `${backendUrl()}/api/v1/public/status-pages/${slug}/badge.svg${query ? `?${query}` : ""}`,
    {
      cache: "no-store",
    },
  );

  return new Response(response.ok ? await response.text() : "Not found", {
    status: response.ok ? 200 : 404,
    headers: {
      "Content-Type": response.ok ? "image/svg+xml; charset=utf-8" : "text/plain",
      "Cache-Control": "public, max-age=60",
    },
  });
}
