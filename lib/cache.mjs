// 수집 결과를 Vercel Blob 한 곳에 덮어써 보관한다.
import { BlobNotFoundError, head } from '@vercel/blob';

export const CACHE_PATH = 'exhibitions.json';

// Blob 에 저장한 JSON 의 최신본을 읽는다. 하루 한 번 도는 수집 작업 전용.
// 부를 때마다 head() 가 무료 한도를 쓰므로, 화면에서는 아래 readBlobCached 를 쓴다.
// - 파일이 아직 없거나(첫 수집 전) 토큰이 없으면(로컬) null.
// - 그 밖의 실패(네트워크, Blob 장애, 깨진 JSON)는 던진다.
//   예전에는 모든 실패를 null 로 삼켰는데, 그러면 아카이브를 잠깐 못 읽은 날
//   수집 작업이 '아카이브 없음'으로 알고 덮어써 지난 전시 기록이 통째로 사라지고,
//   화면에서는 지난 전시 페이지가 404 가 됐다. 실패를 '없음'과 구분해야 둘 다 막힌다.
export async function readBlob(path) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
  let url;
  try {
    ({ url } = await head(path));
  } catch (err) {
    if (err instanceof BlobNotFoundError) return null;
    throw err;
  }
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`blob ${path} ${res.status}`);
  return res.json();
}

// 화면용 읽기. head() 없이 공개 주소를 바로 받아 Blob CDN 사본을 쓴다.
// Blob 무료 한도(월 단순 작업 1만 건)는 head() 와 CDN 에 없는 파일 읽기만 센다. 예전에는 화면을 그릴 때마다
// head() 와 본문 읽기를 파일마다 해서 2026-12 에 한도를 넘겼고, 저장소가 정지돼 사이트 전체가 503 이 됐다.
export async function readBlobCached(path) {
  const id = process.env.BLOB_STORE_ID;
  if (!id) return null;
  const host = id.replace(/^store_/, '').toLowerCase();
  const res = await fetch(`https://${host}.public.blob.vercel-storage.com/${path}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`blob ${path} ${res.status}`);
  return res.json();
}
