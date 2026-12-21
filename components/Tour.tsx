"use client";
// 화면으로 보기: 장 → 걸음 → PC/폰 화면 → 번호 설명
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Chapter, Screen, Step } from "@/lib/types";

type Flat = { step: Step; chapter: Chapter; c: number };
type Device = "pc" | "phone";

const pick = (s: Step, d: Device): [Device, Screen] | null => {
  const other: Device = d === "pc" ? "phone" : "pc";
  if (s[d]) return [d, s[d]];
  if (s[other]) return [other, s[other]];
  return null;
};

export function Tour({ title, chapters }: { title: string; chapters: Chapter[] }) {
  const list = useMemo<Flat[]>(() => chapters.flatMap((chapter, c) => chapter.steps.map((step) => ({ step, chapter, c }))), [chapters]);
  const [at, setAt] = useState(-1);
  const [device, setDevice] = useState<Device>("pc");
  const [hot, setHot] = useState(-1);
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const screens = list.reduce((n, f) => n + (f.step.pc ? 1 : 0) + (f.step.phone ? 1 : 0), 0);

  const go = useCallback(
    (i: number) => {
      if (i < 0 || i >= list.length) return;
      setHot(-1);
      setAt(i);
    },
    [list.length],
  );

  // 주소에 ?step= 이 있으면 그 걸음을 바로 연다
  useEffect(() => {
    if (window.matchMedia("(max-width: 680px)").matches) setDevice("phone");
    const id = new URLSearchParams(location.search).get("step");
    const i = id ? list.findIndex((f) => f.step.id === id) : -1;
    if (i >= 0) setAt(i);
  }, [list]);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    const url = new URL(location.href);
    if (at >= 0) {
      if (!d.open) d.showModal();
      url.searchParams.set("step", list[at].step.id);
    } else {
      if (d.open) d.close();
      url.searchParams.delete("step");
    }
    history.replaceState(history.state, "", url);
  }, [at, list]);

  useEffect(() => {
    if (at < 0) return;
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLVideoElement) return; // 영상에서는 화살표가 앞뒤로 감기다
      if (e.key === "ArrowRight") go(at + 1);
      if (e.key === "ArrowLeft") go(at - 1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [at, go]);

  if (!list.length) return null;
  const now = at >= 0 ? list[at] : null;
  const shown = now ? pick(now.step, device) : null;
  const next = at >= 0 && at + 1 < list.length ? pick(list[at + 1].step, device) : null;
  let n = 0;

  return (
    <section className="tour" aria-labelledby="tour-h">
      <div className="tour-head">
        <h2 id="tour-h">화면으로 보기</h2>
        <p>
          {chapters.length}장 {list.length}걸음, 실제 화면 {screens}장
        </p>
        <button type="button" className="btn-primary" onClick={() => go(0)}>
          처음부터 넘겨 보기
        </button>
      </div>

      {chapters.map((ch, c) => (
        <div className="tour-ch" key={ch.id}>
          <h3>
            <span className="num-dot" aria-hidden="true">{c + 1}</span>
            {ch.title}
            {ch.private && <em className="only-me">나만 보임</em>}
          </h3>
          {ch.lead && <p className="tour-lead">{ch.lead}</p>}
          <ul className="tour-cards">
            {ch.steps.map((s) => {
              const i = n++;
              const t = pick(s, "pc");
              return (
                <li key={s.id}>
                  <button type="button" onClick={() => go(i)} className="tour-card">
                    <span className={"tour-thumb" + (t?.[0] === "phone" ? " is-phone" : "")}>
                      {t && <Image src={t[1].src} width={t[1].w} height={t[1].h} alt="" sizes="(max-width: 680px) 92vw, 320px" />}
                      {s.pc && s.phone && <span className="tour-badge">PC · 폰</span>}
                      {t?.[1].video && <span className="tour-badge">▶ 영상</span>}
                    </span>
                    <strong>{s.title}</strong>
                    <span className="tour-text">{s.text}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      <dialog ref={dialog} className="tv" aria-label={`${title} 화면 보기`} onClose={() => setAt(-1)}>
        {now && (
          <div className="tv-in">
            <header className="tv-top">
              <span className="num-dot" aria-hidden="true">{now.c + 1}</span>
              <strong className="tv-ch">{now.chapter.title}</strong>
              <div className="tv-bar" aria-hidden="true">
                {chapters.map((ch, c) => {
                  const first = list.findIndex((f) => f.c === c);
                  const pct = Math.max(0, Math.min(1, (at - first + 1) / ch.steps.length));
                  return (
                    <i key={ch.id} style={{ flexGrow: ch.steps.length }}>
                      <b style={{ width: `${pct * 100}%` }} />
                    </i>
                  );
                })}
              </div>
              <span className="tv-count" aria-live="polite">
                {at + 1} / {list.length}
              </span>
              <button type="button" className="tv-x" onClick={() => setAt(-1)} aria-label="닫기">
                ✕
              </button>
            </header>

            <div
              className="tv-stage"
              onTouchStart={(e) => {
                // 영상의 재생 막대를 끌 때는 다음 걸음으로 넘기지 않는다
                touch.current = e.target instanceof HTMLVideoElement ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY };
              }}
              onTouchEnd={(e) => {
                const s = touch.current;
                if (!s) return;
                const dx = e.changedTouches[0].clientX - s.x;
                const dy = e.changedTouches[0].clientY - s.y;
                if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(at + (dx < 0 ? 1 : -1));
                touch.current = null;
              }}
            >
              {now.step.pc && now.step.phone && (
                <div className="tv-dev" role="group" aria-label="화면 종류">
                  {(["pc", "phone"] as const).map((d) => (
                    <button key={d} type="button" aria-pressed={shown?.[0] === d} onClick={() => setDevice(d)}>
                      {d === "pc" ? "PC" : "폰"}
                    </button>
                  ))}
                </div>
              )}
              {shown && (
                <div
                  key={shown[1].src}
                  className={"tv-img is-" + shown[0]}
                  style={{ "--r": shown[1].w / shown[1].h, "--w": `${shown[1].w}px` } as CSSProperties}
                >
                  {shown[1].video ? (
                    <video src={shown[1].video} poster={shown[1].src} width={shown[1].w} height={shown[1].h} aria-label={shown[1].alt || now.step.title} controls playsInline preload="metadata" />
                  ) : (
                    <Image src={shown[1].src} width={shown[1].w} height={shown[1].h} alt={shown[1].alt || now.step.title} sizes="(max-width: 900px) 100vw, 70vw" priority />
                  )}
                  {shown[1].marks.map((m, i) => (
                    <span
                      key={i}
                      className={"tv-mark" + (hot === i ? " is-hot" : "")}
                      style={{ left: `${m.x}%`, top: `${m.y}%`, width: `${m.w}%`, height: `${m.h}%` }}
                      aria-hidden="true"
                    >
                      <i>{i + 1}</i>
                    </span>
                  ))}
                </div>
              )}
              <button type="button" className="tv-nav is-prev" onClick={() => go(at - 1)} disabled={at === 0} aria-label="이전">
                ‹
              </button>
              <button type="button" className="tv-nav is-next" onClick={() => go(at + 1)} disabled={at === list.length - 1} aria-label="다음">
                ›
              </button>
            </div>

            <aside className="tv-side">
              <h3>{now.step.title}</h3>
              <p>{now.step.text}</p>
              {shown && shown[1].marks.length > 0 && (
                <ol>
                  {shown[1].marks.map((m, i) => (
                    <li key={i} onMouseEnter={() => setHot(i)} onMouseLeave={() => setHot(-1)}>
                      <span className="num-dot" aria-hidden="true">{i + 1}</span>
                      <span>{m.text}</span>
                    </li>
                  ))}
                </ol>
              )}
              {now.step.checks && now.step.checks.length > 0 && (
                <div className="tv-checks">
                  <h4>확인한 것</h4>
                  <ul>
                    {now.step.checks.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}
            </aside>

            <footer className="tv-foot">
              <button type="button" className="btn-dark" onClick={() => go(at - 1)} disabled={at === 0}>
                이전
              </button>
              <button type="button" className="btn-primary" onClick={() => (at === list.length - 1 ? setAt(-1) : go(at + 1))}>
                {at === list.length - 1 ? "닫기" : "다음"}
              </button>
            </footer>
            {next && (
              <span className="tv-pre" aria-hidden="true">
                <Image src={next[1].src} width={next[1].w} height={next[1].h} alt="" sizes="(max-width: 900px) 100vw, 70vw" loading="eager" />
              </span>
            )}
          </div>
        )}
      </dialog>
    </section>
  );
}
