// Vercel Cron 이 하루 한 번 호출한다.
// 1) GitHub Actions 의 '전시 수집' 워크플로를 실행시킨다. GitHub 예약 실행은 늦거나 건너뛰는 날이 있어 여기서 깨운다.
// 2) 수집 결과를 Blob 에 덮어쓰고, 끝난 전시는 아카이브에 쌓는다.
import { put } from '@vercel/blob';
import { ARCHIVE_PATH, mergeArchive } from '../lib/archive.mjs';
import { CACHE_PATH, readBlob } from '../lib/cache.mjs';
import { collect } from '../lib/cultureinfo.mjs';

const putJson = (path, data) => put(path, JSON.stringify(data), {
  access: 'public',
  addRandomSuffix: false,
  allowOverwrite: true,
  contentType: 'application/json; charset=utf-8',
  cacheControlMaxAge: 3600,
});

// GitHub 에 워크플로 실행을 요청한다. 토큰은 이 저장소만, Actions 읽기·쓰기 권한만 가진 fine-grained 토큰.
// 토큰이 없으면 건너뛴다. 실패해도 아래 Blob 수집은 그대로 한다.
const REPO = 'zerosong0613-design/gallery-site';
const WORKFLOW = 'collect.yml';

async function dispatchWorkflow() {
  const token = process.env.GITHUB_DISPATCH_TOKEN;
  if (!token) return 'skipped (no GITHUB_DISPATCH_TOKEN)';
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${WORKFLOW}/dispatches`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
        'user-agent': 'oneul-jeonsi-cron',
      },
      body: JSON.stringify({ ref: 'main' }),
    });
    // 성공하면 204 (본문 없음).
    if (res.ok) return 'ok';
    return `failed ${res.status}: ${(await res.text()).slice(0, 200)}`;
  } catch (err) {
    return `failed: ${err.message}`;
  }
}

export async function GET(request) {
  // Vercel Cron 은 CRON_SECRET 을 Bearer 토큰으로 보낸다. 값이 없으면 아무도 호출할 수 없게 닫아 둔다.
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  const dispatch = await dispatchWorkflow();
  console.log('github workflow dispatch:', dispatch);

  try {
    const { from, to, failed, data } = await collect();

    // 덮어쓰기 전에 직전 수집본을 아카이브에 합친다. 어제까지 하던 전시가 여기서 남는다.
    // 읽기에 실패하면 readBlob 이 던지고, 아래 catch 로 가서 아무것도 덮어쓰지 않는다.
    // (실패를 '아카이브 없음'으로 치고 쓰면 그동안 쌓은 지난 전시가 통째로 지워진다.)
    const [previous, archive] = await Promise.all([readBlob(CACHE_PATH), readBlob(ARCHIVE_PATH)]);
    // Blob 이 정지됐던 동안의 기록은 저장소 사본(public/data/archive.json)에만 있다. 못 읽으면 다음 날 합친다.
    const bundled = await fetch(new URL('/data/archive.json', request.url)).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const nextArchive = mergeArchive(archive, previous, bundled, data);

    // 아카이브를 먼저 쓴다. 수집본 쓰기가 실패해도 기록은 남게.
    await putJson(ARCHIVE_PATH, nextArchive);
    const blob = await putJson(CACHE_PATH, data);

    const summary = {
      ok: true, dispatch, from, to,
      exhibitions: data.exhibitions.length,
      venues: data.venues.length,
      archived: nextArchive.exhibitions.length,
      detailFailed: failed,
    };
    console.log('collected', JSON.stringify(summary), blob.pathname);
    return Response.json(summary);
  } catch (err) {
    console.error(err);
    // 실패하면 기존 Blob 을 그대로 둔다.
    return Response.json({ ok: false, dispatch, error: err.message }, { status: 500 });
  }
}
