import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://pf-z2e3.vercel.app"),
  title: "이승환 — 프론트엔드 · 풀스택 개발자",
  description:
    "UI/UX부터 백엔드·데이터 파이프라인까지. 웹(Next.js)·앱(React Native)·Node 서버를 만드는 풀스택 개발자의 작업 모음.",
  // 링크를 붙였을 때(사람인·카톡 등) 뜨는 미리보기 그림
  openGraph: {
    type: "website",
    siteName: "이승환 포트폴리오",
    title: "이승환 — 프론트엔드 · 풀스택 개발자",
    description: "커머스·오프라인 매장·사내 시스템을 화면부터 서버까지 만든 작업 모음",
    images: [{ url: "/og.png", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" data-scroll-behavior="smooth">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable.css"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
