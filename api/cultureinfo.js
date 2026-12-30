// 공공데이터포털 문화정보 API 중계. GitHub Actions(해외 서버)에서 apis.data.go.kr 로 바로 가면
// 접속이 막히는 날이 있어(2026-12-22, 12-31 연결 시간 초과), 서울 지역(icn1)에서 도는 이 함수가 대신 받아 준다.
// 아무나 쓰지 못하게 CRON_SECRET 을 Bearer 로 받는다. 인증키는 이 함수가 Vercel 환경변수에서 붙인다.
const ENDPOINT = 'https://apis.data.go.kr/B553457/cultureinfo';
const ALLOWED = new Set(['/realm2', '/detail2']);

function serviceKey() {
  const key = process.env.CULTUREINFO_SERVICE_KEY;
  if (!key) return null;
  return /%[0-9A-Fa-f]{2}/.test(key) ? key : encodeURIComponent(key);
}

export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 });
  }
  const url = new URL(request.url);
  const path = url.searchParams.get('path');
  if (!ALLOWED.has(path)) return new Response('Bad path', { status: 400 });
  const key = serviceKey();
  if (!key) return new Response('CULTUREINFO_SERVICE_KEY missing', { status: 500 });

  const params = new URLSearchParams(url.searchParams);
  params.delete('path');
  params.delete('serviceKey');
  const query = [...params].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  try {
    const res = await fetch(`${ENDPOINT}${path}?serviceKey=${key}${query ? `&${query}` : ''}`, {
      signal: AbortSignal.timeout(20_000),
    });
    return new Response(await res.text(), {
      status: res.status,
      headers: { 'content-type': res.headers.get('content-type') ?? 'application/xml; charset=utf-8', 'cache-control': 'no-store' },
    });
  } catch (err) {
    console.error('cultureinfo proxy failed:', err);
    return new Response(`upstream failed: ${err.message}`, { status: 502 });
  }
}
