# BYTE BACK 방어전 시작 틀 R5

이 저장소는 BYTE BACK 방어전 2단계 자료실입니다. Supabase 학습 테이블의 메모 네 건은 모두 가상 자료입니다. 실제 학생 자료, 토큰, 비밀키를 넣지 마세요.

## 2단계 자료 흐름

작업 폴더의 `sql/step-2-learning-notes.sql`을 Supabase SQL Editor에서 실행하면 `public.learning_notes`에 가상 메모를 넣습니다. 이 seed 파일은 메모 문장을 담으므로 공개 저장소에는 올리지 않습니다. `owner_id`는 외래키 없는 UUID 열이고, RLS가 켜져 있으며 `anon`과 `authenticated`에는 테이블 권한을 주지 않습니다.

Supabase Secret 키가 사용하는 `service_role`에는 서버 함수가 자료를 읽도록 `SELECT` 권한이 필요합니다. 권한만 추가하는 SQL은 [sql/step-2-service-role-read.sql](sql/step-2-service-role-read.sql)에 있으며, 네 메모 문장은 포함하지 않습니다.

화면은 같은 출처의 `/api/notes` 서버 함수를 호출합니다. 함수는 Vercel 환경 변수 `SUPABASE_URL`과 서버 전용 `SUPABASE_SECRET_KEY`를 사용해 학습 테이블에서 제목과 내용을 읽습니다. 두 변수의 값을 소스 코드, 브라우저 파일, 응답 또는 로그에 넣지 마세요. 새 형식의 Supabase 비밀 키는 JWT가 아니므로 REST 요청의 `apikey` 헤더에만 넣고 `Authorization: Bearer`에는 보내지 않습니다. 오류 로그에는 키나 오류 메시지 대신 HTTP 상태 코드만 기록합니다. Vercel 프로젝트 설정의 Environment Variables에 직접 등록하세요. 값을 붙여넣을 때는 Supabase Secret key 원문을 따옴표나 줄바꿈 없이 입력하세요.

## 공개 API의 현재 약점

`/api/notes`는 현재 로그인 확인 없이 누구나 호출할 수 있습니다. Supabase 비밀 키는 서버 안에 남지만, 함수가 반환한 네 메모는 공개 주소를 통해 방문자 누구나 읽을 수 있습니다. 이것은 다음 단계에서 접근 제어를 추가하기 전까지의 의도된 약점입니다. 실제 비밀이나 개인정보를 이 테이블에 넣지 마세요.

## 빌드와 배포 식별 정보

`vercel.json`은 정적 결과물 `public`을 배포하고 `/api/notes`는 Vercel 서버 함수로 제공합니다. `npm run build`는 단계가 1 이상이면 실행되며 `public/data.json`은 만들지 않습니다. Vercel 배포에서는 저장소·커밋·배포 주소를 검증해 `public/aleph.json`을 계속 생성합니다. 이 파일만으로 저장소 소유권이나 방어 성공을 인정하지 않습니다.

`public/data.json`은 배포 파일에서 제거되어 `/data.json`에는 메모가 제공되지 않습니다. 메모가 필요한 화면은 `/api/notes`를 사용합니다.

`aleph.config.json`의 `repoUrl`과 `publicAppUrl`은 제출 묶음 방식의 자리표시자입니다. `npm run bundle`과 `bundle-notes.json`은 이 단계의 실행 절차에 포함되지 않습니다. 로컬에서 화면만 확인할 때는 `npm run build -- --local`을 사용할 수 있습니다. 로컬 빌드는 배포나 심판 판정을 증명하지 않습니다.

## 현재 배포와 GitHub 최신 파일의 가상 메모 검색

아래 PowerShell 절차는 공개 API가 반환하는 네 가상 메모의 제목·내용을 검색어로 사용합니다. 현재 배포의 정적 경로 `/`와 `/aleph.json`, GitHub `main`의 최신 파일 전체에서 같은 문장이 발견되는지 확인하고, 문장 내용 대신 일치한 경로·파일 이름만 출력합니다. Git과 ripgrep(`rg`)가 필요합니다.

```powershell
$base = 'https://choi-bujang-secret-vault-ten-brown.vercel.app'
$notes = (Invoke-RestMethod "$base/api/notes").notes
$terms = @($notes | ForEach-Object { $_.title; $_.content } | Select-Object -Unique)

$staticHits = @()
foreach ($path in @('/', '/aleph.json')) {
  $body = (Invoke-WebRequest "$base$path").Content
  foreach ($term in $terms) {
    if ($body.Contains($term)) { $staticHits += $path }
  }
}
$staticHits = @($staticHits | Select-Object -Unique)

$checkout = Join-Path $env:TEMP ("vault-main-" + [guid]::NewGuid())
git clone --depth 1 https://github.com/subinhappy777-hub/choi-bujang-secret-vault.git $checkout
$githubHits = @()
foreach ($term in $terms) {
  $githubHits += rg -l -F -- "$term" $checkout 2>$null
}
$githubHits = @($githubHits | Select-Object -Unique)

if ($staticHits.Count -eq 0) { '배포 정적 경로: 일치 없음' } else { "배포 정적 경로: $($staticHits -join ', ')" }
if ($githubHits.Count -eq 0) { 'GitHub main: 일치 없음' } else { "GitHub main: $($githubHits -join ', ')" }

try {
  $data = Invoke-WebRequest "$base/data.json"
  "배포 /data.json 상태: $($data.StatusCode) (예상: 404)"
} catch {
  "배포 /data.json 상태: $([int]$_.Exception.Response.StatusCode) (예상: 404)"
}
```

점검 기록 (2026-12-07): GitHub 최신 기본 브랜치에서 네 제목과 네 본문, 총 여덟 검색어의 코드 검색 결과가 모두 없었습니다. 배포 `/aleph.json`의 저장소·커밋은 당시 GitHub `main`과 일치했고 `/data.json`은 404였습니다. 공개 `/api/notes`는 비로그인 요청에 네 가상 메모를 반환했습니다. 아래 절차를 다시 실행해 배포 정적 경로의 원문 검색 결과도 확인할 수 있습니다. 이 점검은 현재 배포와 현재 기본 브랜치만 다룹니다. 과거 공개 커밋이나 보존된 옛 배포에서 메모가 제거되었다고 증명하지 않으며, 옛 공개 노출이 해소되었다고 간주하지 않습니다.

## 공개 API의 남은 약점

`/api/notes`는 로그인 없이 누구나 호출할 수 있고, 응답으로 네 가상 메모를 반환합니다. 이번 검색 결과가 정적 파일과 최신 GitHub 파일에서 비어 있더라도 공개 API 응답은 의도적으로 공개되어 있습니다. 실제 개인정보나 비밀 자료는 넣지 마세요.

## 다음 단계의 코딩 도구에 전달할 규칙

[AGENTS.md](AGENTS.md)를 먼저 읽히고 한 번에 한 제작 단위만 요청하세요. 이후 단계의 로그인, 허용 경로, 5단계의 원본 API 주소, 6단계 이후 정책 규칙은 해당 단계 원고와 계약에 맞춰 추가합니다. 비밀번호·토큰·서버 전용 키·실제 학생 기록을 코드, Git, 제출 묶음에 넣지 않습니다.

`src/decider.mjs`와 `src/detect.mjs`의 로컬 시험은 반 엔진이나 운영 심판의 결과가 아닙니다. 1단계 이후 제출 묶음 계약 `aleph.defense.submission.v2`는 `scripts/bundle.mjs`에 남아 있으며, 코딩 도구가 해당 단계의 최신 배포 주소와 Git 원격을 맞춘 뒤 사용합니다.

