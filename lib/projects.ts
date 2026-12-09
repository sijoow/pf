// 포트폴리오 글과 화면을 파일에서 읽는다. DB 도 Notion 도 쓰지 않는다.
//
//   content/projects/*.json   공개. 커밋하면 실제 사이트에 나온다.
//   content/private/*.json    비공개. GitHub 에도 실제 사이트에도 올라가지 않는다(.gitignore).
//   public/work/<slug>/            공개 사진
//   public/work-private/<slug>/    비공개 사진(.gitignore)
//
// 공개 프로젝트 안의 장(chapter)만 비공개로 둘 수도 있다. 그때 비공개 장은
// content/private/<slug>.json 에 { overlay: true, chapters } 로 나뉘어 저장된다.
import fs from "node:fs";
import path from "node:path";
import { findRisk } from "./risk";
import type { Chapter, Cover, Project } from "./types";

const ROOT = process.cwd();
export const PUBLIC_DIR = path.join(ROOT, "content", "projects");
export const PRIVATE_DIR = path.join(ROOT, "content", "private");
export const isDev = process.env.NODE_ENV !== "production";

export type Overlay = { overlay: true; cover?: Cover; chapters: (Chapter & { at: number })[] };

function readDir<T>(dir: string): T[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    // _ 로 시작하는 파일(예: private/_map.json)은 프로젝트가 아니라 설정이다
    .filter((f) => f.endsWith(".json") && !f.startsWith("_"))
    .map((f) => ({ ...JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")), slug: f.slice(0, -5) }) as T);
}

export function getProjects(): Project[] {
  const list = readDir<Project>(PUBLIC_DIR);

  for (const p of list) {
    const bad = isDev ? [] : findRisk(p);
    if (bad.length) throw new Error(`공개 프로젝트 ${p.slug} 에 올리면 안 되는 것이 있습니다: ${bad.join(", ")}`);
    if (JSON.stringify(p).includes("/work-private/")) {
      throw new Error(`공개 프로젝트 ${p.slug} 에 비공개 사진이 들어 있습니다. 관리 화면에서 다시 저장하세요.`);
    }
  }

  if (isDev) {
    for (const x of readDir<Project | (Overlay & { slug: string })>(PRIVATE_DIR)) {
      if (!("overlay" in x)) {
        list.push({ ...x, private: true });
        continue;
      }
      const base = list.find((p) => p.slug === x.slug);
      if (!base) continue;
      const chapters = [...base.chapters];
      for (const { at, ...c } of [...x.chapters].sort((a, b) => a.at - b.at)) chapters.splice(at, 0, { ...c, private: true });
      base.chapters = chapters;
      if (!base.cover && x.cover) base.cover = x.cover;
    }
  }
  return list.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, "ko"));
}

export function getProject(slug: string): Project | undefined {
  return getProjects().find((p) => p.slug === slug);
}

export function countScreens(p: Project): number {
  return p.chapters.reduce((n, c) => n + c.steps.reduce((m, s) => m + (s.pc ? 1 : 0) + (s.phone ? 1 : 0), 0), 0);
}
