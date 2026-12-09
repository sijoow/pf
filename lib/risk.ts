// 공개 글에 있으면 안 되는 것을 찾는다. 저장할 때와 실제 사이트를 만들 때 검사한다.
const RULES: [string, RegExp][] = [
  ["서버 주소", /\b\d{1,3}(?:\.\d{1,3}){3}\b|[\w.-]*\b(?:ftp|openhost)\.cafe24\.com|[\w.-]+\.(?:mongodb\.net|cloudtype\.app)/gi],
  ["전화번호", /(?<![\d.])0\d{1,2}[-. ]?\d{3,4}[-. ]?\d{4}(?!\d)/g],
  ["이메일", /[\w.%+-]+@[\w-]+\.[\w.]+/g],
  ["비밀 키", /mongodb(?:\+srv)?:\/\/|sk-[\w-]{16,}|AKIA[0-9A-Z]{12,}|AIza[\w-]{20,}|ntn_\w{20,}|gh[pousr]_\w{20,}/g],
];

export function findRisk(data: unknown): string[] {
  const text = JSON.stringify(data, (k, v) => (k === "src" || k === "aliases" ? undefined : v)) ?? "";
  return RULES.flatMap(([name, re]) => [...new Set(text.match(re) ?? [])].map((m) => `${name} 「${m}」`));
}
