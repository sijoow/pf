// 사진 위치는 모두 사진 크기에 대한 % 값이다
export type Mark = { x: number; y: number; w: number; h: number; text: string };
export type Screen = { src: string; w: number; h: number; alt: string; marks: Mark[]; video?: string }; // video 가 있으면 src 는 재생 전 그림이다
export type Step = { id: string; title: string; text: string; pc?: Screen; phone?: Screen; checks?: string[] };
export type Chapter = { id: string; title: string; lead?: string; private?: boolean; steps: Step[] };
export type Section = { heading: string; paragraphs: string[] };
export type Cover = { src: string; w: number; h: number; alt: string };

export type Project = {
  slug: string;
  aliases: string[]; // 예전 주소(Notion id). 새 주소로 넘겨 준다
  order: number; // 작을수록 앞
  private?: boolean; // true 면 내 컴퓨터에서만 보인다
  title: string;
  summary: string;
  status: string;
  role: string;
  company: string;
  category: string[];
  stack: string[];
  startDate: string | null;
  endDate: string | null;
  demo: string | null;
  problem: string;
  solution: string;
  result: string;
  learned: string;
  sections: Section[];
  cover?: Cover;
  chapters: Chapter[];
};

export const STATUSES = ["라이브 중", "유지보수", "완료", "진행중", "기획중", "보류"];
