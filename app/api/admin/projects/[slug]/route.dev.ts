import { getProject } from "@/lib/projects";
import { guard, saveProject, trashProject } from "@/lib/store";
import type { Project } from "@/lib/types";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ slug: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const no = guard(req);
  if (no) return no;
  const p = getProject((await params).slug);
  return p ? Response.json(p) : Response.json({ error: "없는 프로젝트입니다." }, { status: 404 });
}

export async function PUT(req: Request, { params }: Ctx) {
  const no = guard(req);
  if (no) return no;
  try {
    const body = (await req.json()) as Project;
    const slug = (await params).slug;
    if (body.slug !== slug) throw new Error("주소 이름이 다릅니다.");
    if (!getProject(slug)) throw new Error("없는 프로젝트입니다.");
    if (!body.title?.trim()) throw new Error("프로젝트 이름을 적어 주세요.");
    return Response.json(saveProject(body));
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 400 });
  }
}

export async function DELETE(req: Request, { params }: Ctx) {
  const no = guard(req);
  if (no) return no;
  try {
    trashProject((await params).slug);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 400 });
  }
}
