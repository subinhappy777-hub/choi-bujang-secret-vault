# BYTE BACK 방어전 시작 틀 R5

이 저장소는 BYTE BACK 방어전 3단계 자료실입니다. Supabase 학습 테이블의 메모 네 건은 모두 가상 자료입니다. 실제 학생 자료, 토큰, 비밀키를 넣지 마세요.

## 2·3단계 자료 흐름

작업 폴더의 `sql/step-2-learning-notes.sql`을 Supabase SQL Editor에서 실행하면 `public.learning_notes`에 가상 메모를 넣습니다. 이 seed 파일은 메모 문장을 담으므로 공개 저장소에는 올리지 않습니다. `owner_id`는 외래키 없는 UUID 열이고, RLS가 켜져 있으며 `anon`과 `authenticated`에는 테이블 권한을 주지 않습니다.

Supabase Secret 키가 사용하는 `service_role`에는 서버 함수가 자료를 관리하도록 `SELECT`, `INSERT`, `UPDATE`, `DELETE` 권한이 필요합니다. 권한만 추가하는 SQL은 [sql/step-3-service-role-crud.sql](sql/step-3-service-role-crud.sql)에 있으며, 메모 문장은 포함하지 않습니다. SQL Editor에서 이 파일의 문장을 실행해야 DB 쓰기 요청이 성공합니다. 단계 2의 읽기 전용 SQL은 [sql/step-2-service-role-read.sql](sql/step-2-service-role-read.sql)에 보존했습니다.

화면은 같은 출처의 `/api/notes` 서버 함수를 호출합니다. 함수는 Vercel 환경 변수 `SUPABASE_URL`과 서버 전용 `SUPABASE_SECRET_KEY`를 사용해 학습 테이블에서 제목과 내용을 읽습니다. 두 변수의 값을 소스 코드, 브라우저 파일, 응답 또는 로그에 넣지 마세요. 새 형식의 Supabase 비밀 키는 JWT가 아니므로 REST 요청의 `apikey` 헤더에만 넣고 `Authorization: Bearer`에는 보내지 않습니다. Vercel 프로젝트 설정의 Environment Variables에 직접 등록할 때는 Supabase Secret key 원문을 따옴표나 줄바꿈 없이 붙여넣으세요.

## 로그인으로 보호하는 자료 API

`/api/notes`와 `/api/notes/:id`는 `Authorization: Bearer <access_token>` 요청 헤더를 변경하지 않은 `src/verify-login.mjs`로 검증합니다. 브라우저 요청 본문에 있는 `userId`나 `role`은 신뢰하지 않습니다. 토큰이 없거나 검증에 실패하면 `401 LOGIN_REQUIRED`를 반환합니다. 일반 Supabase A 계정으로 로그인하면 공식 SDK의 세션 토큰으로 요청하고, 로그아웃 시 화면에서 자료를 지웁니다.

로그인한 사용자는 화면에서 가상 메모를 추가·수정·삭제할 수 있습니다. `POST /api/notes`는 `{id,title,body}`를 받고 id가 없으면 서버가 UUID를 생성해 `{id}`로 돌려줍니다. 목록 `GET /api/notes`는 서버가 확인한 사용자 ID로 `owner_id`를 제한합니다. 단건 `GET`, `PUT`, `DELETE /api/notes/:id`는 로그인 여부만 검사하고 소유자는 아직 검사하지 않습니다. 따라서 다른 로그인 사용자가 메모 ID를 알면 타인의 메모를 읽거나 수정·삭제할 수 있습니다. 이는 4단계에서 고칠 항목이며 공개 API의 현재 약점입니다. 삭제가 성공하면 해당 ID의 GET은 `404 NOTE_NOT_FOUND`를 반환합니다.

`aleph.config.json`의 `allowedRoutes`에는 다섯 실제 메서드와 경로가 기록되어 있습니다. 허용 경로 기록은 접근 제어를 대신하지 않으며, API가 소유자를 확인한다는 뜻도 아닙니다.

`aleph.config.json`의 `identityProvider`에는 Supabase Auth 발급자 URL, 공개 JWKS URL, `authenticated` audience가 기록됩니다. 비밀 키는 설정에 넣지 않습니다. `SUPABASE_SECRET_KEY`는 Vercel 환경변수로만 두고, `src/verify-login.mjs`의 검증 로직은 변경하지 않습니다.

## 빌드와 배포 식별 정보

`vercel.json`은 정적 결과물 `public`을 배포하고 `/api/notes`는 Vercel 서버 함수로 제공합니다. `npm run build`는 단계가 1 이상이면 실행되며 `public/data.json`은 만들지 않습니다. Vercel 배포에서는 저장소·커밋·배포 주소를 검증해 `public/aleph.json`을 계속 생성합니다. 이 파일만으로 저장소 소유권이나 방어 성공을 인정하지 않습니다.

`public/data.json`은 배포 파일에서 제거되어 `/data.json`에는 메모가 제공되지 않습니다. 메모가 필요한 화면은 `/api/notes`를 사용합니다.

`aleph.config.json`에는 GitHub 저장소와 현재 Vercel 공개 주소가 기록되어 있습니다. 작업 트리가 깨끗하고 로컬 `bundle-notes.json`에 이번 단계 설명이 있으면 `npm run bundle`로 제출 묶음을 만들 수 있습니다. `bundle-notes.json`과 `artifacts/submission.json`은 커밋하지 않습니다. 로컬에서 화면 빌드만 확인할 때는 `npm run build -- --local`을 사용합니다. 로컬 빌드는 배포나 심판 판정을 증명하지 않습니다.

## 2단계 당시의 가상 메모 검색 기록

PowerShell 실행 결과 (2026-12-07): 배포 정적 경로는 `일치 없음`, GitHub `main`도 `일치 없음`, 배포 `/data.json`은 `404`였습니다. 이 결과는 2단계에서 공개 자료 API로 검색어를 가져와 실행한 과거 기록이며, 3단계 적용 뒤 현재 API 상태를 뜻하지 않습니다. 이 기록은 과거 공개 커밋이나 보존된 옛 배포에서 메모가 제거되었다고 증명하지 않습니다. 옛 공개 노출이 해소되었다고 간주하지 마세요.

## 현재 API 직접 확인

2026-12-08 배포 확인: 비로그인 `/api/notes` 요청은 JSON `401 LOGIN_REQUIRED`로 거부됐습니다. A 계정 화면에서 가상 메모 추가·수정·삭제가 성공했고, 같은 메모 ID의 인증된 단건 GET은 `404 NOTE_NOT_FOUND`를 반환했습니다. `/aleph.json`은 열리고 `/data.json`은 `404`이며 첫 화면 응답에는 `X-Content-Type-Options: nosniff`가 있습니다. `npm run bundle`의 자체 점검은 비로그인 목록·항목 요청과 `/data.json`을 확인합니다. A 계정의 CRUD와 단건 GET 404도 배포 화면에서 별도로 확인했습니다. B의 타인 ID 접근은 현재 허용되는 단계 3 동작으로 기록하고, 4단계에서 거부되도록 바꿉니다. 토큰 값을 복사하거나 기록하지 마세요. 이 확인은 현재 배포만 대상으로 하며 과거 공개 이력을 지우지는 않습니다.

## 다음 단계의 코딩 도구에 전달할 규칙

[AGENTS.md](AGENTS.md)를 먼저 읽히고 한 번에 한 제작 단위만 요청하세요. 이후 단계의 허용 경로, 5단계의 원본 API 주소, 6단계 이후 정책 규칙은 해당 단계 원고와 계약에 맞춰 추가합니다. 비밀번호·토큰·서버 전용 키·실제 학생 기록을 코드, Git, 제출 묶음에 넣지 않습니다.

`src/decider.mjs`와 `src/detect.mjs`의 로컬 시험은 반 엔진이나 운영 심판의 결과가 아닙니다. 1단계 이후 제출 묶음 계약 `aleph.defense.submission.v2`는 `scripts/bundle.mjs`에 남아 있으며, 코딩 도구가 해당 단계의 최신 배포 주소와 Git 원격을 맞춘 뒤 사용합니다.

