import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { Tour } from "@/components/Tour";
import { getMap } from "@/lib/map";
import { getProjects, isDev } from "@/lib/projects";
import { getSite } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getProjects().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug;
  const p = getProjects().find((x) => x.slug === slug);
  if (!p) return {};
  const title = `${p.title} — ${getSite().name}`;
  // 미리보기 그림: 대표 그림 → 공개 장의 첫 화면 → 사이트 기본 그림
  const first = p.chapters.filter((c) => !c.private).flatMap((c) => c.steps).map((s) => s.pc || s.phone).find(Boolean);
  const img = p.cover || first;
  const images = img ? [{ url: img.src, width: img.w, height: img.h, alt: img.alt }] : [{ url: "/og.png", width: 1200, height: 630 }];
  return { title, description: p.summary, openGraph: { type: "article", title, description: p.summary, images }, twitter: { card: "summary_large_image", images: images.map((i) => i.url) } };
}

const fmt = (d: string | null) => (d ? d.replace(/-/g, ".") : "");

export default async function ProjectPage({ params }: Props) {
  const slug = (await params).slug;
  const projects = getProjects();
  const p = projects.find((x) => x.slug === slug);
  if (!p) notFound();
  const site = getSite();
  const m = getMap(projects);
  const place = m.placeOf(p.slug);
  const relations = m.relations(p.slug);
  const linked = new Set(relations.flatMap((r) => r.others.map((o) => o.slug)));
  const siblings = place ? place.items.filter((x) => x.slug !== p.slug && !linked.has(x.slug)) : [];
  const placeHref = place ? (place.kind === "life" ? `/#group-${place.id}` : `/#stage-${place.id}`) : "/";
  const placeText = !place
    ? ""
    : place.kind === "map"
      ? `${m.mapTitle} · ${place.no}. ${place.title}`
      : place.kind === "life"
        ? `${m.lifeTitle} · ${place.title}`
        : place.title;

  const period = p.startDate || p.endDate ? `${fmt(p.startDate)} –${p.endDate ? " " + fmt(p.endDate) : ""}` : "";
  const facts = ([["Status", p.status], ["Role", p.role], ["Context", p.company], ["Period", period]] as const).filter(([, v]) => v);
  const star = ([["문제", p.problem], ["해결", p.solution], ["성과", p.result], ["배운 점", p.learned]] as const).filter(([, v]) => v);

  return (
    <div className="wrap">
      <div className="back-row">
        <Link href="/" className="back">← Back</Link>
        {isDev && <Link href={`/admin/${p.slug}`} className="back">고치기</Link>}
      </div>

      <main>
        <header className="detail-head">
          {place && (
            <Link href={placeHref} className={"ctx" + (place.kind === "life" ? " ctx--life" : "")}>
              <Icon name={place.icon} />
              {placeText}
            </Link>
          )}
          <p className="eyebrow" style={{ marginTop: place ? 18 : 0 }}>{p.category.join(" · ")}</p>
          <h1 style={{ marginTop: 14 }}>{p.title}</h1>
          {p.private && <p className="note-private">이 프로젝트는 내 컴퓨터에서만 보입니다. 실제 사이트에는 나오지 않습니다.</p>}
          {p.summary && <p className="summary">{p.summary}</p>}

          <dl className="facts">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
            {p.stack.length > 0 && (
              <div style={{ gridColumn: "1 / -1" }}>
                <dt>Stack</dt>
                <dd className="tags">
                  {p.stack.map((s) => (
                    <span key={s} className="tag">{s}</span>
                  ))}
                </dd>
              </div>
            )}
            {p.demo && (
              <div>
                <dt>Demo</dt>
                <dd>
                  <a href={p.demo} target="_blank" rel="noreferrer" className="demo">바로가기 ↗</a>
                </dd>
              </div>
            )}
          </dl>
        </header>

        <Tour title={p.title} chapters={p.chapters} />

        {star.length > 0 && (
          <div className="star">
            {star.map(([k, v]) => (
              <div className="block" key={k}>
                <h4>{k}</h4>
                <p>{v}</p>
              </div>
            ))}
          </div>
        )}

        {p.sections.map((s) => (
          <section className="section" key={s.heading}>
            <div className="s-title">{s.heading}</div>
            <div className="s-body">
              {s.paragraphs.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </section>
        ))}

        {(relations.length > 0 || siblings.length > 0) && (
          <section className={"related" + (place?.kind === "life" ? " related--life" : "")} aria-labelledby="rel-h">
            <h2 id="rel-h">이어진 프로젝트</h2>
            {relations.length > 0 && <p className="rel-lead">실제로 데이터나 코드를 주고받는 프로젝트입니다.</p>}
            {relations.length > 0 && (
              <ul className="rel-list">
                {relations.map((r, i) => (
                  <li key={i}>
                    <div className="rel-names">
                      {r.others.map((o) => (
                        <Link key={o.slug} href={`/projects/${o.slug}`} className="link-chip">↔ {m.short(o.slug)}</Link>
                      ))}
                    </div>
                    <p>{r.text}</p>
                  </li>
                ))}
              </ul>
            )}
            {siblings.length > 0 && place && (
              <div className="rel-sib">
                <span>{place.kind === "map" ? "같은 단계" : "같은 묶음"}의 다른 프로젝트</span>
                {siblings.map((o) => (
                  <Link key={o.slug} href={`/projects/${o.slug}`} className="tag">{m.short(o.slug)}</Link>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="site-foot">
        <Link href="/">← 전체 프로젝트</Link>
        <a href={`mailto:${site.email}`}>{site.email}</a>
      </footer>
    </div>
  );
}
