import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { artOf, getMap, type SiteMap, type Spot } from "@/lib/map";
import { countScreens, getProjects, isDev } from "@/lib/projects";
import { getSite } from "@/lib/site";
import type { Project } from "@/lib/types";

// 프로젝트 하나 = 카드 하나. 첫 화면 어디에서든 프로젝트는 한 번만 나온다(.row 개수 = 프로젝트 수)
function Card({ p, m }: { p: Project; m: SiteMap }) {
  const n = countScreens(p);
  const near = m.neighbors(p.slug);
  return (
    <article id={`p-${p.slug}`} className="row pcard">
      <Link href={`/projects/${p.slug}`} className="pcard-main">
        {p.cover && (
          <div className="pcard-thumb">
            <Image src={p.cover.src} width={p.cover.w} height={p.cover.h} alt={p.cover.alt} sizes="(max-width: 680px) 100vw, 340px" />
          </div>
        )}
        <div className="pcard-body">
          <h4>
            {p.title}
            {p.private && <em className="only-me">나만 보임</em>}
          </h4>
          <p>{p.summary}</p>
          <div className="pcard-meta">
            <span className={"status" + (p.status === "진행중" ? " on" : "")}>{p.status}</span>
            {n > 0 && <span className="tag tag--shots">화면 {n}장</span>}
          </div>
        </div>
      </Link>
      {near.length > 0 && (
        <div className="pcard-links">
          <span className="sr-only">이어진 프로젝트:</span>
          {near.map((x) => (
            <a key={x.project.slug} href={`#p-${x.project.slug}`} className="link-chip" title={x.text}>
              ↔ {m.short(x.project.slug)}
            </a>
          ))}
        </div>
      )}
    </article>
  );
}

function Stop({ s, m }: { s: Spot; m: SiteMap }) {
  return (
    <li id={`stage-${s.id}`} className={"stop" + (s.kind === "others" ? " stop--others" : "")}>
      <div className="stop-mark" aria-hidden="true">
        <Icon name={s.icon} />
        {s.no > 0 && <b>{s.no}</b>}
      </div>
      <div className="stop-main">
        <div className="stop-head">
          <h3>
            {s.title}
            <small>{s.items.length}개</small>
          </h3>
          <p>{s.text}</p>
          {s.tech.length > 0 && (
            <div className="stop-tech">
              {s.tech.map((t) => (
                <span key={t} className="tag">{t}</span>
              ))}
            </div>
          )}
        </div>
        <div className="stop-cards">
          {s.items.map((p) => (
            <Card key={p.slug} p={p} m={m} />
          ))}
        </div>
      </div>
    </li>
  );
}

export default function Home() {
  const site = getSite();
  const projects = getProjects();
  const m = getMap(projects);
  const deployed = projects.filter((p) => ["라이브 중", "유지보수", "완료"].includes(p.status)).length;
  const village = artOf("village.webp");
  const studio = artOf("studio.webp");
  const lifeCount = m.groups.reduce((n, g) => n + g.items.length, 0);

  return (
    <div className="wrap">
      <header className="site-head">
        <span className="mark">{site.name}</span>
        <nav>
          <a href="#map">운영 지도</a>
          {m.featured.length > 0 && <a href="#featured" className="nav-wide">대표작</a>}
          {m.groups.length > 0 && <a href="#life" className="nav-wide">생활 앱</a>}
          <a href={`mailto:${site.email}`}>연락</a>
          {isDev && <Link href="/admin">관리</Link>}
        </nav>
      </header>

      <main>
        <section className="hero">
          <p className="eyebrow">{site.eyebrow}</p>
          <h1>
            {site.headline.map((line, i) => (
              <span key={line} className={i === site.headline.length - 1 ? "dim" : undefined}>
                {line}
                {i < site.headline.length - 1 && <br />}
              </span>
            ))}
          </h1>
          <p className="lede">{site.lede}</p>
          <div className="hero-cta">
            <a className="btn-primary" href={`mailto:${site.email}`}>이메일 보내기</a>
            <a className="btn-ghost" href="#map">운영 지도 보기</a>
          </div>
          <div className="hero-stats">
            <div className="stat"><strong>{projects.length}</strong><span>프로젝트</span></div>
            <div className="stat"><strong>{deployed}</strong><span>배포·운영</span></div>
            <div className="stat"><strong>{m.stages.length}</strong><span>쇼핑몰 운영 단계</span></div>
            <div className="stat stat--text"><strong>{site.scope}</strong><span>작업 범위</span></div>
          </div>
        </section>

        <section className="hero-route" aria-labelledby="route-h">
          {village && (
            <figure className="hero-art">
              <Image src={village} width={1600} height={900} alt="쇼핑몰이 돌아가는 단계를 작은 마을로 그린 그림" sizes="(max-width: 1100px) 100vw, 1040px" priority />
            </figure>
          )}
          <h2 id="route-h">쇼핑몰이 돌아가는 {m.stages.length}단계 <span>누르면 그 단계의 프로젝트로 갑니다</span></h2>
          <ol className="route-strip">
            {m.stages.map((s) => (
              <li key={s.id}>
                <a href={`#stage-${s.id}`}>
                  <span className="route-ico">
                    <Icon name={s.icon} />
                    <b>{s.no}</b>
                  </span>
                  <strong>{s.title}</strong>
                  <small>{s.items.length}개</small>
                </a>
              </li>
            ))}
          </ol>
        </section>

        <section id="map" className="map">
          <div className="sec-head">
            <h2>{m.mapTitle}</h2>
            <span className="count">{m.stages.length}단계</span>
          </div>
          <p className="sec-lead">{m.mapLead}</p>
          <ol className="route">
            {m.stages.map((s) => (
              <Stop key={s.id} s={s} m={m} />
            ))}
          </ol>
        </section>

        {m.featured.length > 0 && (
          <section id="featured" className="featured">
            <div className="sec-head">
              <h2>{m.featuredTitle}</h2>
              <span className="count">{m.featured.length}</span>
            </div>
            <p className="sec-lead">{m.featuredLead}</p>
            <div className="feat-grid">
              {m.featured.map((p) => {
                const place = m.placeOf(p.slug);
                const n = countScreens(p);
                return (
                  <Link key={p.slug} href={`/projects/${p.slug}`} className={"feat" + (place?.kind === "life" ? " feat--life" : "")}>
                    <div className="feat-art">
                      {p.cover ? (
                        <Image src={p.cover.src} width={p.cover.w} height={p.cover.h} alt={p.cover.alt} sizes="(max-width: 900px) 100vw, 340px" />
                      ) : (
                        <Icon name={place?.icon ?? "spark"} />
                      )}
                    </div>
                    <div className="feat-body">
                      {place && <span className="feat-kicker">{place.kind === "map" ? `${place.no}. ${place.title}` : place.title}</span>}
                      <h3>
                        {p.title}
                        {p.private && <em className="only-me">나만 보임</em>}
                      </h3>
                      <p>{p.summary}</p>
                      <span className="feat-cta">{n > 0 ? `화면 ${n}장으로 보기 →` : "자세히 보기 →"}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {m.groups.length > 0 && (
          <section id="life" className="life">
            <div className="sec-head">
              <h2>{m.lifeTitle}</h2>
              <span className="count">{lifeCount}개</span>
            </div>
            <p className="sec-lead">{m.lifeLead}</p>
            {studio && (
              <figure className="life-art">
                <Image src={studio} width={1600} height={900} alt="생활 속 앱을 만드는 작업실을 그린 그림" sizes="(max-width: 1100px) 100vw, 1040px" />
              </figure>
            )}
            <div className="life-grid">
              {m.groups.map((g) => (
                <section key={g.id} id={`group-${g.id}`} className="group">
                  <div className="group-head">
                    <span className="group-ico" aria-hidden="true"><Icon name={g.icon} /></span>
                    <div>
                      <h3>{g.title}</h3>
                      <p>{g.text}</p>
                    </div>
                  </div>
                  <div className="group-cards">
                    {g.items.map((p) => (
                      <Card key={p.slug} p={p} m={m} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </section>
        )}

        {m.others.items.length > 0 && (
          <section id="others" className="map others">
            <ol className="route">
              <Stop s={m.others} m={m} />
            </ol>
          </section>
        )}

        <section id="skills" className="skills">
          <div className="sec-head">
            <h2>Skills</h2>
            <span className="count">기술</span>
          </div>
          <dl className="skill-lines">
            {site.skills.map((s) => (
              <div key={s.group}>
                <dt>{s.group}</dt>
                <dd>{s.items.join(" · ")}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <footer className="site-foot">
        <span>© {new Date().getFullYear()} {site.name}</span>
        <a href={`mailto:${site.email}`}>{site.email}</a>
      </footer>
    </div>
  );
}
