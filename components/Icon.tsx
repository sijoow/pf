// 단계·묶음 표시에 쓰는 선 그림. 그림 파일 없이 코드로 그린다(글자색을 따라간다).
const PATHS: Record<string, React.ReactNode> = {
  camera: (
    <>
      <path d="M4 8.5h3.2L9 5.8h6l1.8 2.7H20v10.2H4z" />
      <circle cx="12" cy="13.4" r="3.4" />
    </>
  ),
  gift: (
    <>
      <path d="M4.5 11h15v8.5h-15zM3.5 7.8h17V11h-17zM12 7.8v11.7" />
      <path d="M12 7.8C9.2 7.8 7.6 6.6 8 5.2s2.9-1.1 4 2.6c1.1-3.7 3.6-4 4-2.6s-1.2 2.6-4 2.6" />
    </>
  ),
  chat: (
    <>
      <path d="M4 5.5h16v10.5h-9.5L6 19.5V16H4z" />
      <path d="M8 9.5h8M8 12.5h5" />
    </>
  ),
  truck: (
    <>
      <path d="M3 6.5h11v9.5H3zM14 9.5h3.8l3.2 3.4V16H14z" />
      <circle cx="7" cy="17.8" r="1.8" />
      <circle cx="17.4" cy="17.8" r="1.8" />
    </>
  ),
  chart: (
    <>
      <path d="M4 4v16h16" />
      <path d="M8.5 16.5v-5M12.5 16.5V8M16.5 16.5v-7" />
    </>
  ),
  mail: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="M4.5 7.2 12 12.8l7.5-5.6" />
    </>
  ),
  grid: (
    <>
      <rect x="4.5" y="4.5" width="6" height="6" rx="1.4" />
      <rect x="13.5" y="4.5" width="6" height="6" rx="1.4" />
      <rect x="4.5" y="13.5" width="6" height="6" rx="1.4" />
      <rect x="13.5" y="13.5" width="6" height="6" rx="1.4" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.4 3.5 8.5s-1.1 6.1-3.5 8.5c-2.4-2.4-3.5-5.4-3.5-8.5s1.1-6.1 3.5-8.5z" />
    </>
  ),
  book: <path d="M12 6.6C10 5.1 7 4.6 4 5.1v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zM12 6.6v13" />,
  heart: <path d="M12 19.6s-7-4.3-7-9.4A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.2c0 5.1-7 9.4-7 9.4z" />,
  glass: <path d="M7 4h10l-1 8.2a4 4 0 0 1-8 0zM12 16.2V20M8.5 20h7" />,
  target: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="0.9" fill="currentColor" />
    </>
  ),
  spark: <path d="M12 3.5l1.9 5.2 5.1 1.9-5.1 1.9L12 17.7l-1.9-5.2L5 10.6l5.1-1.9z" />,
};

export function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {PATHS[name] ?? PATHS.spark}
    </svg>
  );
}
