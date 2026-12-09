import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// 예전 주소(Notion id)로 들어온 사람을 새 주소로 넘겨 준다
function oldLinks() {
  const dir = path.join(__dirname, "content", "projects");
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .flatMap((f) => {
      const p = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as { aliases?: string[] };
      return (p.aliases ?? []).map((id) => ({ source: `/projects/${id}`, destination: `/projects/${f.slice(0, -5)}`, permanent: true }));
    });
}

export default function config(phase: string): NextConfig {
  return {
    reactStrictMode: true,
    // 기준 폴더를 이 프로젝트로 고정한다. 없으면 사용자 폴더의 package-lock.json 때문에 화면이 깨진다.
    turbopack: { root: __dirname },
    // 관리 화면(*.dev.tsx, *.dev.ts)은 내 컴퓨터(next dev)에서만 만들어진다. 실제 사이트에는 없는 주소다.
    pageExtensions: phase === PHASE_DEVELOPMENT_SERVER ? ["dev.tsx", "dev.ts", "tsx", "ts"] : ["tsx", "ts"],
    // 비공개 자료는 어떤 방법으로 올려도 실제 사이트에 딸려 가지 않게 한다
    outputFileTracingExcludes: { "/*": ["./content/private/**", "./content/.backup/**", "./content/.trash/**", "./public/work-private/**"] },
    redirects: async () => oldLinks(),
  };
}
