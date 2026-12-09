"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { STATUSES, type Chapter, type Project, type Step } from "@/lib/types";
import { ASK_PUBLIC, call, uid } from "./api";
import { ScreenEditor } from "./ScreenEditor";

const csv = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
const swap = <T,>(a: T[], i: number, j: number) => {
  if (j < 0 || j >= a.length) return a;
  const b = [...a];
  [b[i], b[j]] = [b[j], b[i]];
  return b;
};

function Field({ label, value, onChange, area, hint }: { label: string; value: string; onChange: (v: string) => void; area?: number; hint?: string }) {
  return (
    <label className="fld">
      <span>{label}</span>
      {area ? <textarea rows={area} value={value} onChange={(e) => onChange(e.target.value)} /> : <input value={value} onChange={(e) => onChange(e.target.value)} />}
      {hint && <small>{hint}</small>}
    </label>
  );
}

// 쉼표로 나눠 적는 칸. 적는 동안에는 글자를 그대로 둔다
function ListField({ label, value, onChange }: { label: string; value: string[]; onChange: (v: string[]) => void }) {
  const [t, setT] = useState(value.join(", "));
  return <Field label={label} value={t} hint="쉼표(,)로 나눠 적습니다" onChange={(v) => { setT(v); onChange(csv(v)); }} />;
}

export function ProjectForm({ slug }: { slug: string }) {
  const [p, setP] = useState<Project | null>(null);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [rev, setRev] = useState(0);

  useEffect(() => {
    call<Project>(`/api/admin/projects/${slug}`).then(setP, (e) => setMsg(e.message));
  }, [slug]);

  const set = useCallback((patch: Partial<Project>) => {
    setP((x) => (x ? { ...x, ...patch } : x));
    setDirty(true);
  }, []);

  const save = useCallback(async () => {
    if (!p) return;
    try {
      setP(await call<Project>(`/api/admin/projects/${slug}`, "PUT", p));
      setDirty(false);
      setRev((n) => n + 1);
      setErr("");
      setMsg("저장했습니다.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  }, [p, slug]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        save();
      }
    };
    const leave = (e: BeforeUnloadEvent) => dirty && e.preventDefault();
    window.addEventListener("keydown", key);
    window.addEventListener("beforeunload", leave);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("beforeunload", leave);
    };
  }, [save, dirty]);

  if (!p) return <p>{msg || "불러오는 중…"}</p>;

  const chs = (chapters: Chapter[]) => set({ chapters });
  const ch = (i: number, patch: Partial<Chapter>) => chs(p.chapters.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  const st = (i: number, k: number, patch: Partial<Step>) => ch(i, { steps: p.chapters[i].steps.map((s, j) => (j === k ? { ...s, ...patch } : s)) });
  const allScreens = p.chapters.flatMap((c) => c.steps.flatMap((s) => [s.pc, s.phone].filter((x) => x !== undefined)));

  return (
    <>
      <div className="ad-bar">
        <Link href="/admin">← 목록</Link>
        <span role="status">{msg && !dirty ? msg : dirty ? "저장하지 않은 변경이 있습니다" : ""}</span>
        <button type="button" className={"pill " + (p.private ? "is-off" : "is-on")} onClick={() => { if (p.private && !confirm(ASK_PUBLIC)) return; set({ private: !p.private }); }}>
          {p.private ? "나만 보임" : "공개"}
        </button>
        <Link href={`/projects/${slug}`}>미리 보기</Link>
        <button type="button" className="btn-primary" onClick={save} disabled={!dirty}>저장 (Ctrl+S)</button>
        {err && <p className="ad-err" role="alert">저장하지 못했습니다. {err}</p>}
      </div>

      <section className="ad-sec">
        <h2>기본 정보</h2>
        <Field label="이름" value={p.title} onChange={(title) => set({ title })} />
        <Field label="한 줄 소개" area={2} value={p.summary} onChange={(summary) => set({ summary })} />
        <div className="grid2">
          <label className="fld">
            <span>상태</span>
            <select value={p.status} onChange={(e) => set({ status: e.target.value })}>
              {[...new Set([p.status, ...STATUSES])].map((s) => <option key={s} value={s}>{s || "(없음)"}</option>)}
            </select>
          </label>
          <Field label="맡은 일" value={p.role} onChange={(role) => set({ role })} />
          <Field label="회사" value={p.company} onChange={(company) => set({ company })} />
          <Field label="서비스 주소" value={p.demo ?? ""} onChange={(v) => set({ demo: v.trim() || null })} hint="누구나 봐도 되는 주소만" />
          <Field label="시작일" value={p.startDate ?? ""} onChange={(v) => set({ startDate: v.trim() || null })} hint="예: 2026-08-31" />
          <Field label="완료일" value={p.endDate ?? ""} onChange={(v) => set({ endDate: v.trim() || null })} hint="아직이면 비워 둡니다" />
        </div>
        <ListField key={`c${rev}`} label="분류" value={p.category} onChange={(category) => set({ category })} />
        <ListField key={`s${rev}`} label="기술" value={p.stack} onChange={(stack) => set({ stack })} />
        <label className="fld">
          <span>대표 사진</span>
          <select value={p.cover?.src ?? ""} onChange={(e) => { const s = allScreens.find((x) => x.src === e.target.value); set({ cover: s ? { src: s.src, w: s.w, h: s.h, alt: s.alt || p.title } : undefined }); }}>
            <option value="">없음</option>
            {p.cover && !allScreens.some((s) => s.src === p.cover!.src) && <option value={p.cover.src}>지금 사진 그대로</option>}
            {p.chapters.flatMap((c) => c.steps.flatMap((s) => ([["PC", s.pc], ["폰", s.phone]] as const).filter(([, x]) => x).map(([k, x]) => <option key={x!.src} value={x!.src}>{c.title} › {s.title} ({k})</option>)))}
          </select>
        </label>
      </section>

      <section className="ad-sec">
        <h2>화면으로 보기</h2>
        <p className="hint">장 안에 걸음을 넣고, 걸음마다 PC와 폰 캡처를 올립니다. 장마다 공개 여부를 따로 정할 수 있습니다.</p>
        {p.chapters.map((c, i) => (
          <div className="chap" key={c.id}>
            <div className="chap-top">
              <span className="num-dot">{i + 1}</span>
              <input className="big" placeholder="장 제목 (예: 일정 짜기)" value={c.title} onChange={(e) => ch(i, { title: e.target.value })} />
              {!p.private && (
                <button type="button" className={"pill " + (c.private ? "is-off" : "is-on")} onClick={() => { if (c.private && !confirm(ASK_PUBLIC)) return; ch(i, { private: !c.private }); }}>
                  {c.private ? "나만 보임" : "공개"}
                </button>
              )}
              <button type="button" className="lnk" disabled={i === 0} onClick={() => chs(swap(p.chapters, i, i - 1))}>↑</button>
              <button type="button" className="lnk" disabled={i === p.chapters.length - 1} onClick={() => chs(swap(p.chapters, i, i + 1))}>↓</button>
              <button type="button" className="lnk red" onClick={() => confirm(`「${c.title}」 장을 뺄까요?`) && chs(p.chapters.filter((_, j) => j !== i))}>장 빼기</button>
            </div>
            <input placeholder="한 줄 설명 (없어도 됩니다)" value={c.lead ?? ""} onChange={(e) => ch(i, { lead: e.target.value })} />
            {c.steps.map((s, k) => (
              <div className="step" key={s.id}>
                <div className="chap-top">
                  <b>{i + 1}-{k + 1}</b>
                  <input className="big" placeholder="걸음 제목" value={s.title} onChange={(e) => st(i, k, { title: e.target.value })} />
                  <button type="button" className="lnk" disabled={k === 0} onClick={() => ch(i, { steps: swap(c.steps, k, k - 1) })}>↑</button>
                  <button type="button" className="lnk" disabled={k === c.steps.length - 1} onClick={() => ch(i, { steps: swap(c.steps, k, k + 1) })}>↓</button>
                  <button type="button" className="lnk red" onClick={() => confirm(`「${s.title}」 걸음을 뺄까요?`) && ch(i, { steps: c.steps.filter((_, j) => j !== k) })}>걸음 빼기</button>
                </div>
                <textarea rows={2} placeholder="무엇을 하는 화면인지 한두 문장" value={s.text} onChange={(e) => st(i, k, { text: e.target.value })} />
                <div className="scr-row">
                  <ScreenEditor label="PC 화면" kind="pc" slug={slug} value={s.pc} onChange={(pc) => st(i, k, { pc })} />
                  <ScreenEditor label="폰 화면" kind="phone" slug={slug} value={s.phone} onChange={(phone) => st(i, k, { phone })} />
                </div>
                <textarea rows={2} placeholder="확인한 것 (한 줄에 하나, 없어도 됩니다)" value={(s.checks ?? []).join("\n")} onChange={(e) => st(i, k, { checks: e.target.value ? e.target.value.split("\n") : undefined })} />
              </div>
            ))}
            <button type="button" className="add" onClick={() => ch(i, { steps: [...c.steps, { id: uid(), title: "", text: "" }] })}>+ 걸음 추가</button>
          </div>
        ))}
        <button type="button" className="add" onClick={() => chs([...p.chapters, { id: uid(), title: "", private: !p.private || undefined, steps: [] }])}>+ 장 추가</button>
      </section>

      <section className="ad-sec">
        <h2>문제와 해결</h2>
        <Field label="문제" area={3} value={p.problem} onChange={(problem) => set({ problem })} />
        <Field label="해결" area={4} value={p.solution} onChange={(solution) => set({ solution })} />
        <Field label="성과" area={3} value={p.result} onChange={(result) => set({ result })} hint="근거가 있는 것만" />
        <Field label="배운 점" area={3} value={p.learned} onChange={(learned) => set({ learned })} />
      </section>

      <section className="ad-sec">
        <h2>기술서</h2>
        {p.sections.map((s, i) => (
          <div className="step" key={i}>
            <div className="chap-top">
              <input className="big" placeholder="제목 (예: 핵심 문제 해결)" value={s.heading} onChange={(e) => set({ sections: p.sections.map((x, j) => (j === i ? { ...x, heading: e.target.value } : x)) })} />
              <button type="button" className="lnk" disabled={i === 0} onClick={() => set({ sections: swap(p.sections, i, i - 1) })}>↑</button>
              <button type="button" className="lnk" disabled={i === p.sections.length - 1} onClick={() => set({ sections: swap(p.sections, i, i + 1) })}>↓</button>
              <button type="button" className="lnk red" onClick={() => confirm(`「${s.heading}」 칸을 뺄까요?`) && set({ sections: p.sections.filter((_, j) => j !== i) })}>빼기</button>
            </div>
            <textarea rows={4} value={s.paragraphs.join("\n\n")} onChange={(e) => set({ sections: p.sections.map((x, j) => (j === i ? { ...x, paragraphs: e.target.value.split(/\n\n/) } : x)) })} />
          </div>
        ))}
        <button type="button" className="add" onClick={() => set({ sections: [...p.sections, { heading: "", paragraphs: [""] }] })}>+ 칸 추가</button>
      </section>

      <p className="ad-del">
        <button type="button" className="lnk red" onClick={async () => { if (!confirm(`「${p.title}」을 휴지통으로 옮길까요? content/.trash 폴더에 남습니다.`)) return; try { await call(`/api/admin/projects/${slug}`, "DELETE"); setDirty(false); location.href = "/admin"; } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } }}>이 프로젝트를 휴지통으로</button>
      </p>
    </>
  );
}
