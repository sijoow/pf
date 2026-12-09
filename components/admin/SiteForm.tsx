"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Site } from "@/lib/site";
import { call } from "./api";

export function SiteForm() {
  const [s, setS] = useState<Site | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    call<Site>("/api/admin/site").then(setS, (e) => setMsg(e.message));
  }, []);
  if (!s) return <p>{msg || "불러오는 중…"}</p>;
  const set = (patch: Partial<Site>) => setS({ ...s, ...patch });
  const row = (label: string, v: string, f: (v: string) => void, area = 0) => (
    <label className="fld">
      <span>{label}</span>
      {area ? <textarea rows={area} value={v} onChange={(e) => f(e.target.value)} /> : <input value={v} onChange={(e) => f(e.target.value)} />}
    </label>
  );
  return (
    <>
      <div className="ad-bar">
        <Link href="/admin">← 목록</Link>
        <span role="status">{msg}</span>
        <Link href="/">미리 보기</Link>
        <button type="button" className="btn-primary" onClick={async () => { try { setS(await call<Site>("/api/admin/site", "PUT", s)); setMsg("저장했습니다."); } catch (e) { setMsg(e instanceof Error ? e.message : String(e)); } }}>저장</button>
      </div>
      <section className="ad-sec">
        <h2>첫 화면 글</h2>
        {row("이름", s.name, (name) => set({ name }))}
        {row("이메일", s.email, (email) => set({ email }))}
        {row("작은 제목", s.eyebrow, (eyebrow) => set({ eyebrow }))}
        {row("큰 제목 (한 줄에 하나, 마지막 줄은 흐리게)", s.headline.join("\n"), (v) => set({ headline: v.split("\n") }), 3)}
        {row("소개", s.lede, (lede) => set({ lede }), 3)}
        {row("작업 범위", s.scope, (scope) => set({ scope }))}
      </section>
      <section className="ad-sec">
        <h2>기술</h2>
        {s.skills.map((g, i) => (
          <div className="step" key={i}>
            {row("묶음 이름", g.group, (group) => set({ skills: s.skills.map((x, j) => (j === i ? { ...x, group } : x)) }))}
            {row("기술 (한 줄에 하나)", g.items.join("\n"), (v) => set({ skills: s.skills.map((x, j) => (j === i ? { ...x, items: v.split("\n") } : x)) }), 4)}
            <button type="button" className="lnk red" onClick={() => set({ skills: s.skills.filter((_, j) => j !== i) })}>묶음 빼기</button>
          </div>
        ))}
        <button type="button" className="add" onClick={() => set({ skills: [...s.skills, { group: "", items: [] }] })}>+ 묶음 추가</button>
      </section>
    </>
  );
}
