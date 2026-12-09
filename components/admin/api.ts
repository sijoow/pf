export async function call<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const r = await fetch(url, {
    method,
    headers: body && !(body instanceof Blob) ? { "Content-Type": "application/json" } : undefined,
    body: body instanceof Blob ? body : body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((data as { error?: string }).error ?? `저장하지 못했습니다(${r.status}).`);
  return data as T;
}

export const uid = () => Math.random().toString(36).slice(2, 8);

export const ASK_PUBLIC =
  "공개로 바꾸면 다음에 push할 때 누구나 볼 수 있습니다.\n\n확인하셨나요?\n· 회사 화면이면 공개 허락을 받았다\n· 고객 이름·전화번호·매출·거래처가 안 보인다\n· 서버 주소, 비밀번호, 키가 안 보인다";
