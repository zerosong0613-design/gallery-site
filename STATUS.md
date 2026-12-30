# STATUS — 오늘전시 (gallery-site)

마지막 확인: 2026-12-31 (KST)

## 지금 상태

- 사이트: https://oneul-jeonsi.vercel.app — `main`에 커밋이 들어갈 때마다 Vercel이 배포한다.
- 매일 수집: 05:00 KST Vercel Cron(`vercel.json` → `api/collect.js`)이 GitHub API로 「전시 수집」 워크플로(`.github/workflows/collect.yml`)를 `workflow_dispatch`로 시작 → `public/data`를 갱신해 `main`에 커밋 → Vercel 배포.
- 워크플로 자체 예약(05:17·05:47·06:23·09:41 KST)은 보조. 그날 이미 수집했으면 건너뛴다. 실제로는 몇 시간씩 늦게 돈다.
- 공공데이터 API는 서울 지역 Vercel 함수(`api/cultureinfo.js`)를 거쳐 받는다. 워크플로가 `CULTUREINFO_PROXY_URL`과 저장소 Secrets의 `CRON_SECRET`을 넘긴다. Secrets에 `CRON_SECRET`이 없으면 예전처럼 바로 부른다.
- 재시도: 코드 받아오기 2분·5분 쉬고 3회, `npm ci`·올리기 1분 간격 3회, 수집 3분·5분 쉬고 3회.
- Vercel Blob이 무료 한도 초과로 정지된 상태다. 화면은 배포에 포함된 `public/data` 사본으로 그리고, 사본에 없는 지난 전시 일부 페이지는 503이 난다(`lib/site.mjs` `loadData`).

## 확인 방법

- 사이트 맨 아래 「YYYY.MM.DD 수집.」이 오늘(KST)인지 본다. 기본 주소가 캐시본이면 `?d=날짜`를 붙여 다시 읽는다.
- GitHub Actions 「전시 수집」의 최근 실행 결과와 `전시 목록 갱신 (날짜)` 커밋을 본다.
- 수집 날짜는 `public/common.js`의 `seoulDate`가 서울 시간으로 바꿔 찍는다.

## 정해진 결정과 이유

- 수집 시작을 Vercel Cron으로 옮김(PR #18): GitHub 예약이 제시각에 돌지 않거나 건너뛰었다(2026-12-13~15).
- 재시도 추가(PR #21, #22): 12-19 GitHub 접속 실패·503으로 코드 받아오기에서, 12-22 공공데이터포털 API(apis.data.go.kr) 접속 시간 초과로 수집에서 멈췄다.
- Vercel 환경변수 필요: `GITHUB_DISPATCH_TOKEN`(이 저장소만, Actions 읽기·쓰기 fine-grained 토큰), `CRON_SECRET`.
- 운영(2026-12-26): 일시 오류로 수집이 멈추면 소유자가 Actions의 「전시 수집」 실행 화면에서 Re-run jobs를 누른다. Claude GitHub 앱은 Actions 실행·재실행 권한이 없다(403). 코드 수정은 PR까지 하고, 합치기는 소유자 승인 뒤에 한다(합치면 배포된다).
- 공공데이터 API를 서울 Vercel 함수로 중계(2026-12-31): 12-22·12-31에 GitHub 서버에서 apis.data.go.kr 접속이 계속 시간 초과됐는데, 같은 날 한국 폰에서는 응답이 왔다(해외 접속 차단으로 봄).
- 저장소 Secrets 필요: `CULTUREINFO_SERVICE_KEY`, `CRON_SECRET`(Vercel과 같은 값).
- Blob이 실패하는 동안에도 화면 함수가 10분마다 배포 사본을 다시 읽는다(2026-12-28): 12-28에 05:09 수집·배포는 정상이었는데, 한 인스턴스가 어제 사본을 잡은 뒤 계속 그것만 보여 줘 맨 아래 수집 날짜가 하루 늦게 나왔다.
- Blob 정지(2026-12-25): 그대로 두고 2027-01-08, 01-22에 정지가 풀렸는지 확인한다. 그때까지 Blob 없이 돌리도록 바꾸지 않는다.

## 시도했지만 쓰지 않은 방법

- "수집 날짜가 UTC로 찍혀 하루 밀린다"는 가설: 틀림. 날짜는 이미 서울 시간이고, 실제로는 수집이 돌지 않았다.
- Claude가 `workflow_dispatch`·재실행으로 직접 수집 시작: 권한 없음(403).
- GitHub 예약만으로 매일 수집: 제시각에 돌지 않아 쓰지 않는다.

## 남은 일

- 2027-01-08, 01-22에 Blob 정지가 풀렸는지 확인.
- 코드 받아오기·수집 재시도는 아직 실제 장애에서 쓰인 적이 없다. 다음 실패 때 로그로 확인.
