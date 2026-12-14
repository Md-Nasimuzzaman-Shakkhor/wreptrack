/** Is the app up? For uptime monitors and a quick check after a deploy. Touches nothing private, no database. */
export function GET() {
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
