import fs from "node:fs";
import { findRisk } from "@/lib/risk";
import { SITE_FILE, getSite, type Site } from "@/lib/site";
import { guard } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET(req: Request) {
  return guard(req) ?? Response.json(getSite());
}

export async function PUT(req: Request) {
  const no = guard(req);
  if (no) return no;
  const s = (await req.json()) as Site;
  if (!s.name?.trim() || !s.email?.trim()) return Response.json({ error: "이름과 이메일을 적어 주세요." }, { status: 400 });
  const bad = findRisk({ ...s, email: "" });
  if (bad.length) return Response.json({ error: `공개 글에 올리면 안 되는 것이 있습니다: ${bad.join(", ")}` }, { status: 400 });
  fs.writeFileSync(`${SITE_FILE}.tmp`, JSON.stringify(s, null, 2) + "\n", "utf8");
  fs.renameSync(`${SITE_FILE}.tmp`, SITE_FILE);
  return Response.json(getSite());
}
