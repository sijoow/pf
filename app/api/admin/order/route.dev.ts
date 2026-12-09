import { guard, saveOrder } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function PUT(req: Request) {
  const no = guard(req);
  if (no) return no;
  try {
    const { slugs } = (await req.json()) as { slugs: string[] };
    saveOrder(slugs);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 400 });
  }
}
