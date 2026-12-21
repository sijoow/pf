// 관리 화면이 글과 사진을 저장하는 곳. 내 컴퓨터(next dev)에서만 쓴다.
import fs from "node:fs";
import path from "node:path";
import { PRIVATE_DIR, PUBLIC_DIR, getProject, isDev, type Overlay } from "./projects";
import { findRisk } from "./risk";
import type { Chapter, Cover, Project, Screen } from "./types";

const ROOT = process.cwd();
const PUB = path.join(ROOT, "public");
const BACKUP_DIR = path.join(ROOT, "content", ".backup");
const SLUG = /^[a-z0-9][a-z0-9-]{0,60}$/;

export function assertSlug(slug: string) {
  if (!SLUG.test(slug)) throw new Error("주소 이름은 영어 소문자, 숫자, - 만 쓸 수 있습니다.");
}

// 관리 요청은 내 컴퓨터에서 연 화면이 보낸 것만 받는다
export function guard(req: Request): Response | null {
  const host = req.headers.get("host") ?? "";
  const okHost = /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host);
  const origin = req.headers.get("origin");
  const site = req.headers.get("sec-fetch-site");
  const okOrigin = req.method === "GET" || (origin === `http://${host}` && (site === null || site === "same-origin"));
  if (!isDev || !okHost || !okOrigin) return new Response("Not found", { status: 404 });
  return null;
}

function writeJson(file: string, data: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + "\n", "utf8");
  fs.renameSync(tmp, file);
}

function backup(slug: string) {
  for (const [tag, dir] of [["public", PUBLIC_DIR], ["private", PRIVATE_DIR]] as const) {
    const f = path.join(dir, `${slug}.json`);
    if (!fs.existsSync(f)) continue;
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    fs.copyFileSync(f, path.join(BACKUP_DIR, `${slug}.${tag}.${new Date().toISOString().replace(/[:.]/g, "-")}.json`));
  }
  if (!fs.existsSync(BACKUP_DIR)) return;
  const old = fs.readdirSync(BACKUP_DIR).filter((f) => f.startsWith(`${slug}.`)).sort();
  for (const f of old.slice(0, Math.max(0, old.length - 30))) fs.unlinkSync(path.join(BACKUP_DIR, f));
}

const baseOf = (slug: string, isPrivate: boolean) => `/${isPrivate ? "work-private" : "work"}/${slug}/`;

const move = (from: string, to: string) => {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.renameSync(from, to);
};

// 사진을 공개·비공개 폴더 중 맞는 곳으로 옮기고 새 주소를 돌려준다
function place(src: string, slug: string, isPrivate: boolean): string {
  const name = path.posix.basename(src);
  const want = baseOf(slug, isPrivate) + name;
  const other = baseOf(slug, !isPrivate) + name;
  if (!fs.existsSync(path.join(PUB, want)) && fs.existsSync(path.join(PUB, other))) move(path.join(PUB, other), path.join(PUB, want));
  return want;
}

// 공개 글에서 더는 쓰지 않는 사진은 공개 폴더에 남기지 않는다
function hideUnused(slug: string, used: Set<string>) {
  const dir = path.join(PUB, "work", slug);
  if (!fs.existsSync(dir)) return;
  for (const f of fs.readdirSync(dir)) if (!used.has(f)) move(path.join(dir, f), path.join(PUB, "work-private", slug, f));
  if (!fs.readdirSync(dir).length) fs.rmdirSync(dir);
}

const pictures = (p: Project) =>
  [p.cover?.src, ...p.chapters.flatMap((c) => c.steps.flatMap((s) => [s.pc?.src, s.pc?.video, s.phone?.src, s.phone?.video]))].filter((x) => x !== undefined).map((x) => path.posix.basename(x));

export function saveProject(input: Project): Project {
  assertSlug(input.slug);
  const p: Project = structuredClone(input);
  const allPrivate = Boolean(p.private);
  const isHidden = (c: Chapter) => allPrivate || Boolean(c.private);

  // 같은 사진을 공개 장과 비공개 장이 함께 쓰면 공개 쪽을 따르지 않고 막는다
  const use = new Map<string, boolean>();
  for (const c of p.chapters) {
    for (const s of c.steps) {
      for (const scr of [s.pc, s.phone]) {
        if (!scr) continue;
        const name = path.posix.basename(scr.src);
        if (use.has(name) && use.get(name) !== isHidden(c)) throw new Error(`사진 ${name} 을 공개 장과 비공개 장이 함께 쓰고 있습니다.`);
        use.set(name, isHidden(c));
      }
    }
  }

  if (!allPrivate) {
    const bad = findRisk({ ...p, chapters: p.chapters.filter((c) => !c.private) });
    if (bad.length) throw new Error(`공개 글에 올리면 안 되는 것이 있습니다: ${bad.join(", ")}`);
  }

  backup(p.slug);
  const fix = (scr: Screen | undefined, hidden: boolean) => {
    if (!scr) return;
    scr.src = place(scr.src, p.slug, hidden);
    if (scr.video) scr.video = place(scr.video, p.slug, hidden);
  };
  for (const c of p.chapters) {
    for (const s of c.steps) {
      fix(s.pc, isHidden(c));
      fix(s.phone, isHidden(c));
    }
  }
  if (p.cover) {
    const hidden = use.get(path.posix.basename(p.cover.src)) ?? (allPrivate || p.cover.src.includes("/work-private/"));
    p.cover.src = place(p.cover.src, p.slug, hidden);
  }

  const pubFile = path.join(PUBLIC_DIR, `${p.slug}.json`);
  const priFile = path.join(PRIVATE_DIR, `${p.slug}.json`);
  if (allPrivate) {
    writeJson(priFile, p);
    if (fs.existsSync(pubFile)) fs.unlinkSync(pubFile);
    hideUnused(p.slug, new Set());
    return getProject(p.slug)!;
  }

  const open: Chapter[] = [];
  const hiddenList: Overlay["chapters"] = [];
  p.chapters.forEach((c, at) => {
    if (c.private) hiddenList.push({ ...c, at });
    else open.push({ ...c, private: undefined });
  });
  const coverHidden = p.cover?.src.includes("/work-private/");
  const pub: Project = { ...p, private: undefined, chapters: open, cover: coverHidden ? undefined : p.cover };
  writeJson(pubFile, pub);
  if (hiddenList.length || coverHidden) {
    const overlay: Overlay = { overlay: true, chapters: hiddenList, cover: coverHidden ? (p.cover as Cover) : undefined };
    writeJson(priFile, overlay);
  } else if (fs.existsSync(priFile)) fs.unlinkSync(priFile);
  hideUnused(p.slug, new Set(pictures(pub)));
  return getProject(p.slug)!;
}

// 순서는 바뀐 프로젝트의 order 값만 고쳐 쓴다
export function saveOrder(slugs: string[]) {
  slugs.forEach((slug, i) => {
    assertSlug(slug);
    for (const dir of [PUBLIC_DIR, PRIVATE_DIR]) {
      const file = path.join(dir, `${slug}.json`);
      if (!fs.existsSync(file)) continue;
      const data = JSON.parse(fs.readFileSync(file, "utf8")) as Project | Overlay;
      if ("overlay" in data || data.order === (i + 1) * 10) continue;
      writeJson(file, { ...data, order: (i + 1) * 10 });
    }
  });
}

// 지우지 않고 휴지통 폴더로 옮긴다
export function trashProject(slug: string) {
  assertSlug(slug);
  backup(slug);
  const to = path.join(ROOT, "content", ".trash", `${slug}-${new Date().toISOString().replace(/[:.]/g, "-")}`);
  fs.mkdirSync(to, { recursive: true });
  for (const [from, name] of [
    [path.join(PUBLIC_DIR, `${slug}.json`), "public.json"],
    [path.join(PRIVATE_DIR, `${slug}.json`), "private.json"],
    [path.join(PUB, "work", slug), "work"],
    [path.join(PUB, "work-private", slug), "work-private"],
  ]) {
    if (fs.existsSync(from)) fs.renameSync(from, path.join(to, name));
  }
}

export async function saveImage(slug: string, buf: Buffer, kind: "pc" | "phone") {
  assertSlug(slug);
  const sharp = (await import("sharp")).default;
  const img = sharp(buf).rotate().resize({ width: kind === "pc" ? 1920 : 900, withoutEnlargement: true }).webp({ quality: 88 });
  const { data, info } = await img.toBuffer({ resolveWithObject: true });
  const name = `${kind}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.webp`;
  const src = baseOf(slug, true) + name; // 저장할 때 공개 장에 쓰인 사진만 공개 폴더로 옮겨진다
  const file = path.join(PUB, src);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, data);
  return { src, w: info.width, h: info.height, alt: "", marks: [] } satisfies Screen;
}
