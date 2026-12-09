import { getProject, getProjects } from "@/lib/projects";
import { assertSlug, guard, saveProject } from "@/lib/store";
import type { Project } from "@/lib/types";

export const dynamic = "force-dynamic";

export function GET(req: Request) {
  return guard(req) ?? Response.json(getProjects());
}

// 새 프로젝트는 늘 비공개로 시작한다
export async function POST(req: Request) {
  const no = guard(req);
  if (no) return no;
  try {
    const { slug, title } = (await req.json()) as { slug: string; title: string };
    assertSlug(slug);
    if (getProject(slug)) throw new Error("같은 주소 이름이 이미 있습니다.");
    if (!title?.trim()) throw new Error("프로젝트 이름을 적어 주세요.");
    const p: Project = {
      slug, title: title.trim(), aliases: [], order: 5, private: true, summary: "", status: "진행중", role: "", company: "",
      category: [], stack: [], startDate: null, endDate: null, demo: null, problem: "", solution: "", result: "", learned: "", sections: [], chapters: [],
    };
    return Response.json(saveProject(p));
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 400 });
  }
}
