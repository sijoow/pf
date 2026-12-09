// 프로젝트를 "쇼핑몰 운영 지도"(단계)와 "생활 속 앱"(묶음)으로 나누고, 실제로 이어진 프로젝트를 잇는다.
//
//   content/map.json            공개. 공개 프로젝트의 자리와 연결만 적는다(커밋된다).
//   content/private/_map.json   비공개. 내 컴퓨터(next dev)에서만 합쳐진다.
//                               stages·groups 는 같은 id 의 목록을 통째로 바꾸고, links·short 는 더한다.
//
// 어디에도 넣지 않은 프로젝트는 "그 밖의 프로젝트"에 저절로 들어가므로 빠지는 글은 없다.
import fs from "node:fs";
import path from "node:path";
import { PRIVATE_DIR, isDev } from "./projects";
import type { Project } from "./types";

type SpotDef = { id: string; title: string; icon: string; text: string; projects: string[] };
export type MapLink = { from: string; to: string[]; text: string };
type MapFile = {
  map: { title: string; lead: string; stages: SpotDef[] };
  life: { title: string; lead: string; groups: SpotDef[] };
  others: { title: string; icon: string; text: string };
  featured: { title: string; lead: string; projects: string[] };
  links: MapLink[];
  short: Record<string, string>;
};
type MapAdd = {
  stages?: Record<string, string[]>;
  groups?: Record<string, string[]>;
  featured?: string[];
  links?: MapLink[];
  short?: Record<string, string>;
};

export type Spot = Omit<SpotDef, "projects"> & { kind: "map" | "life" | "others"; no: number; items: Project[]; tech: string[] };
export type Neighbor = { project: Project; text: string };
export type Relation = { others: Project[]; text: string };

export type SiteMap = {
  mapTitle: string;
  mapLead: string;
  stages: Spot[];
  lifeTitle: string;
  lifeLead: string;
  groups: Spot[];
  others: Spot;
  featuredTitle: string;
  featuredLead: string;
  featured: Project[];
  short: (slug: string) => string;
  placeOf: (slug: string) => Spot | undefined;
  neighbors: (slug: string) => Neighbor[];
  relations: (slug: string) => Relation[];
};

const MAP_FILE = path.join(process.cwd(), "content", "map.json");
const ADD_FILE = path.join(PRIVATE_DIR, "_map.json");

// "Next.js 16" 과 "Next.js" 를 같은 기술로 센다
const baseTech = (s: string) => s.replace(/\s+v?\d+(\.\d+)*\s*$/i, "").trim();

function topTech(items: Project[], n = 5): string[] {
  const count = new Map<string, number>();
  for (const p of items) for (const t of new Set(p.stack.map(baseTech))) count.set(t, (count.get(t) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([t]) => t);
}

export function getMap(projects: Project[]): SiteMap {
  const file = JSON.parse(fs.readFileSync(MAP_FILE, "utf8")) as MapFile;
  const add: MapAdd = isDev && fs.existsSync(ADD_FILE) ? JSON.parse(fs.readFileSync(ADD_FILE, "utf8")) : {};

  const bySlug = new Map(projects.map((p) => [p.slug, p]));
  const pick = (slugs: string[]) => slugs.map((s) => bySlug.get(s)).filter((p): p is Project => !!p);
  const short = { ...file.short, ...add.short };
  const shortOf = (slug: string) => {
    if (short[slug]) return short[slug];
    const t = bySlug.get(slug)?.title ?? slug;
    return t.replace(/\s*\([^)]*\)\s*$/, "").split(" — ")[0];
  };

  const used = new Set<string>();
  const build = (def: SpotDef, kind: Spot["kind"], no: number, over?: string[]): Spot => {
    const items = pick(over ?? def.projects).filter((p) => !used.has(p.slug));
    items.forEach((p) => used.add(p.slug));
    const { projects: _skip, ...rest } = def;
    void _skip;
    return { ...rest, kind, no, items, tech: topTech(items) };
  };

  const stages = file.map.stages.map((s, i) => build(s, "map", i + 1, add.stages?.[s.id])).filter((s) => s.items.length);
  stages.forEach((s, i) => (s.no = i + 1));
  const groups = file.life.groups.map((g) => build(g, "life", 0, add.groups?.[g.id])).filter((g) => g.items.length);
  const restItems = projects.filter((p) => !used.has(p.slug));
  const others: Spot = { id: "others", ...file.others, kind: "others", no: 0, items: restItems, tech: topTech(restItems) };

  // 양쪽이 모두 보이는 연결만 남긴다(실제 사이트에서는 비공개 프로젝트가 빠진다)
  const links = [...file.links, ...(add.links ?? [])]
    .map((l) => ({ ...l, to: l.to.filter((s) => bySlug.has(s)) }))
    .filter((l) => bySlug.has(l.from) && l.to.length);

  const all = [...stages, ...groups, others];
  const placeOf = (slug: string) => all.find((s) => s.items.some((p) => p.slug === slug));

  const neighbors = (slug: string): Neighbor[] => {
    const out = new Map<string, Neighbor>();
    for (const l of links) {
      const ends = [l.from, ...l.to];
      if (!ends.includes(slug)) continue;
      for (const s of ends) if (s !== slug && !out.has(s)) out.set(s, { project: bySlug.get(s)!, text: l.text });
    }
    return [...out.values()];
  };
  const relations = (slug: string): Relation[] =>
    links
      .filter((l) => l.from === slug || l.to.includes(slug))
      .map((l) => ({ others: [l.from, ...l.to].filter((s) => s !== slug).map((s) => bySlug.get(s)!), text: l.text }));

  const featured = pick(add.featured ?? file.featured.projects);

  return {
    mapTitle: file.map.title,
    mapLead: file.map.lead,
    stages,
    lifeTitle: file.life.title,
    lifeLead: file.life.lead,
    groups,
    others,
    featuredTitle: file.featured.title,
    featuredLead: file.featured.lead,
    featured,
    short: shortOf,
    placeOf,
    neighbors,
    relations,
  };
}

// 생성 그림이 있으면 그 주소를, 없으면 null(그림 자리를 비우지 않고 코드로 그린 노선을 쓴다)
export function artOf(name: string): string | null {
  const f = path.join(process.cwd(), "public", "art", name);
  return fs.existsSync(f) ? `/art/${name}` : null;
}
