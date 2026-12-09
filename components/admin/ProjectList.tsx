"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Project } from "@/lib/types";
import { ASK_PUBLIC, call } from "./api";

export function ProjectList() {
  const [list, setList] = useState<Project[] | null>(null);
  const [msg, setMsg] = useState("");
  const [drag, setDrag] = useState(-1);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");

  useEffect(() => {
    call<Project[]>("/api/admin/projects").then(setList, (e) => setMsg(e.message));
  }, []);

  const run = async (f: () => Promise<void>, ok: string) => {
    try {
      await f();
      setMsg(ok);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  };

  // 빠르게 여러 번 옮겨도 차례대로 저장한다
  const queue = useRef(Promise.resolve());
  const saveOrder = (next: Project[]) => {
    setList(next);
    setMsg("순서를 저장하는 중…");
    queue.current = queue.current.then(() =>
      run(async () => {
        await call("/api/admin/order", "PUT", { slugs: next.map((p) => p.slug) });
      }, "순서를 저장했습니다."),
    );
  };
  const moveTo = (from: number, to: number) => {
    if (!list || to < 0 || to >= list.length || from === to) return;
    const a = [...list];
    a.splice(to, 0, ...a.splice(from, 1));
    saveOrder(a);
  };
  const toggle = (p: Project) => {
    if (p.private && !confirm(ASK_PUBLIC)) return;
    run(async () => {
      await call(`/api/admin/projects/${p.slug}`, "PUT", { ...p, private: !p.private });
      setList(await call<Project[]>("/api/admin/projects"));
    }, p.private ? "공개로 바꿨습니다. push하면 실제 사이트에 나옵니다." : "비공개로 바꿨습니다. push하면 실제 사이트에서 사라집니다.");
  };

  if (!list) return <p>{msg || "불러오는 중…"}</p>;
  const open = list.filter((p) => !p.private).length;

  return (
    <>
      <div className="ad-head">
        <div>
          <h1>포트폴리오 관리</h1>
          <p>전체 {list.length}개, 공개 {open}개, 나만 보임 {list.length - open}개</p>
        </div>
        <div className="ad-links">
          <Link href="/admin/site">첫 화면 글 고치기</Link>
          <Link href="/">사이트 보기</Link>
        </div>
      </div>
      <p className="ad-msg" role="status">{msg || "줄을 끌어서 순서를 바꿉니다. 저장은 바로 됩니다."}</p>

      <ol className="ad-list">
        {list.map((p, i) => {
          const steps = p.chapters.reduce((n, c) => n + c.steps.length, 0);
          const hiddenCh = p.chapters.filter((c) => c.private).length;
          return (
            <li key={p.slug} draggable onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { moveTo(drag, i); setDrag(-1); }} className={drag === i ? "is-drag" : ""}>
              <span className="ad-no">{i + 1}</span>
              {p.cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.cover.src} alt="" />
              ) : (
                <span className="ad-noimg">사진 없음</span>
              )}
              <div className="ad-body">
                <Link href={`/admin/${p.slug}`}>{p.title}</Link>
                <span>
                  {p.status || "상태 없음"} · 걸음 {steps}개{!p.private && hiddenCh > 0 ? ` (비공개 장 ${hiddenCh}개)` : ""} · 기술서 {p.sections.length}칸
                </span>
              </div>
              <button type="button" className={"pill " + (p.private ? "is-off" : "is-on")} onClick={() => toggle(p)}>{p.private ? "나만 보임" : "공개"}</button>
              <span className="ad-move">
                <button type="button" onClick={() => moveTo(i, i - 1)} disabled={i === 0} aria-label={`${p.title} 위로`}>↑</button>
                <button type="button" onClick={() => moveTo(i, i + 1)} disabled={i === list.length - 1} aria-label={`${p.title} 아래로`}>↓</button>
              </span>
            </li>
          );
        })}
      </ol>

      <form
        className="ad-new"
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            const p = await call<Project>("/api/admin/projects", "POST", { slug, title });
            location.href = `/admin/${p.slug}`;
          }, "만들었습니다.");
        }}
      >
        <h2>새 프로젝트</h2>
        <input placeholder="이름 (예: 나의 여행책)" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <input placeholder="주소 이름 (예: travel-book)" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} pattern="[a-z0-9][a-z0-9\-]*" required />
        <button className="btn-primary">만들기</button>
        <p className="hint">새 프로젝트는 늘 나만 보이는 상태로 시작합니다.</p>
      </form>
    </>
  );
}
