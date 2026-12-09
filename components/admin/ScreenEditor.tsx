"use client";
// 캡처를 올리고(끌어 놓기·고르기·Ctrl+V) 번호 상자를 그린다
import { useRef, useState, type ClipboardEvent, type DragEvent, type PointerEvent } from "react";
import type { Mark, Screen } from "@/lib/types";
import { call } from "./api";

type Props = { label: string; kind: "pc" | "phone"; slug: string; value?: Screen; onChange: (s: Screen | undefined) => void };
type Act = { mode: "new" | "move" | "size"; i: number; sx: number; sy: number; base: Mark };

const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const r1 = (n: number) => Math.round(n * 10) / 10;

export function ScreenEditor({ label, kind, slug, value, onChange }: Props) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const act = useRef<Act | null>(null);

  async function upload(file?: File | Blob | null) {
    if (!file || !file.type.startsWith("image/")) return setErr("사진 파일만 올릴 수 있습니다.");
    setBusy(true);
    setErr("");
    try {
      const s = await call<Screen>(`/api/admin/upload?slug=${slug}&kind=${kind}`, "POST", file);
      onChange({ ...s, alt: value?.alt ?? "", marks: value?.marks ?? [] });
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
    setBusy(false);
  }

  const onPaste = (e: ClipboardEvent) => {
    const f = [...e.clipboardData.files].find((x) => x.type.startsWith("image/"));
    if (f) {
      e.preventDefault();
      upload(f);
    }
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    upload(e.dataTransfer.files[0]);
  };

  const pos = (e: PointerEvent) => {
    const b = box.current!.getBoundingClientRect();
    return { x: clamp(((e.clientX - b.left) / b.width) * 100, 0, 100), y: clamp(((e.clientY - b.top) / b.height) * 100, 0, 100) };
  };
  const setMarks = (marks: Mark[]) => value && onChange({ ...value, marks });

  function down(e: PointerEvent, mode: Act["mode"], i = -1) {
    if (!value || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const p = pos(e);
    box.current!.setPointerCapture(e.pointerId);
    act.current = { mode, i: mode === "new" ? value.marks.length : i, sx: p.x, sy: p.y, base: mode === "new" ? { x: p.x, y: p.y, w: 0, h: 0, text: "" } : value.marks[i] };
  }
  function move(e: PointerEvent) {
    const a = act.current;
    if (!a || !value) return;
    const p = pos(e);
    const dx = p.x - a.sx;
    const dy = p.y - a.sy;
    let m: Mark;
    if (a.mode === "new") m = { ...a.base, x: r1(Math.min(a.sx, p.x)), y: r1(Math.min(a.sy, p.y)), w: r1(Math.abs(dx)), h: r1(Math.abs(dy)) };
    else if (a.mode === "move") m = { ...a.base, x: r1(clamp(a.base.x + dx, 0, 100 - a.base.w)), y: r1(clamp(a.base.y + dy, 0, 100 - a.base.h)) };
    else m = { ...a.base, w: r1(clamp(a.base.w + dx, 1, 100 - a.base.x)), h: r1(clamp(a.base.h + dy, 1, 100 - a.base.y)) };
    if (a.mode === "new" && m.w < 1.2 && m.h < 1.2) return;
    const next = [...value.marks];
    next[a.i] = m;
    setMarks(next);
  }
  const up = () => (act.current = null);

  return (
    <div className="scr" tabIndex={0} onPaste={onPaste} onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
      <div className="scr-top">
        <b>{label}</b>
        {value && (
          <>
            <label className="lnk">
              사진 바꾸기
              <input type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
            </label>
            <button type="button" className="lnk red" onClick={() => onChange(undefined)}>빼기</button>
          </>
        )}
      </div>
      {!value ? (
        <label className="drop">
          {busy ? "올리는 중…" : "여기에 캡처를 끌어다 놓거나 눌러서 고르세요. 이 칸을 누른 뒤 Ctrl+V로 붙여 넣어도 됩니다."}
          <input type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
        </label>
      ) : (
        <>
          <div className={"draw is-" + kind} ref={box} onPointerDown={(e) => down(e, "new")} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value.src} alt="" draggable={false} />
            {value.marks.map((m, i) => (
              <span key={i} className="dm" style={{ left: `${m.x}%`, top: `${m.y}%`, width: `${m.w}%`, height: `${m.h}%` }} onPointerDown={(e) => down(e, "move", i)}>
                <i>{i + 1}</i>
                <u onPointerDown={(e) => down(e, "size", i)} />
              </span>
            ))}
          </div>
          <p className="hint">{busy ? "올리는 중…" : "사진 위를 끌면 번호 상자가 생깁니다. 상자를 끌어 옮기고, 오른쪽 아래 점으로 크기를 바꿉니다."}</p>
          <input placeholder="사진 설명(화면을 못 보는 사람에게 읽어 줍니다)" value={value.alt} onChange={(e) => onChange({ ...value, alt: e.target.value })} />
          {value.marks.map((m, i) => (
            <div className="mrow" key={i}>
              <span className="num-dot">{i + 1}</span>
              <input placeholder="이 번호의 설명" value={m.text} onChange={(e) => setMarks(value.marks.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} />
              <button type="button" className="lnk" disabled={i === 0} onClick={() => { const a = [...value.marks]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; setMarks(a); }}>↑</button>
              <button type="button" className="lnk red" onClick={() => setMarks(value.marks.filter((_, j) => j !== i))}>지우기</button>
            </div>
          ))}
        </>
      )}
      {err && <p className="err">{err}</p>}
    </div>
  );
}
