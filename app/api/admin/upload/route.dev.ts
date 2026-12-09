import { getProject } from "@/lib/projects";
import { guard, saveImage } from "@/lib/store";

export const dynamic = "force-dynamic";
const MAX = 20 * 1024 * 1024;

export async function POST(req: Request) {
  const no = guard(req);
  if (no) return no;
  try {
    const q = new URL(req.url).searchParams;
    const slug = q.get("slug") ?? "";
    const kind = q.get("kind") === "phone" ? "phone" : "pc";
    if (!getProject(slug)) throw new Error("없는 프로젝트입니다.");
    const buf = Buffer.from(await req.arrayBuffer());
    if (!buf.length) throw new Error("사진이 비어 있습니다.");
    if (buf.length > MAX) throw new Error("사진은 20MB까지 올릴 수 있습니다.");
    return Response.json(await saveImage(slug, buf, kind));
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 400 });
  }
}
