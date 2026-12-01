# kospi-in-the-class
중·고등학생 수업용 모의투자 게임 — 코스피 인 더 클래스 (Kahoot 방식, 뉴스 4라운드)

[사이트 열기](https://sunlighttt8.github.io/kospi-in-the-class/) · [Claude 인계 문서](docs/CLAUDE_HANDOFF.txt)

## 코드와 데이터 관리

| 위치 | 역할 |
| --- | --- |
| `index.html` | 현행 v4 앱 전체: 화면, 스타일, 게임 로직, 기업·기사·수익률 데이터 |
| `main` 브랜치 | 최신 소스 기준. 예전 archive 파일로 덮어쓰지 않기 |
| GitHub Pages | 정적 사이트 배포. 저장소 반영과 Pages 배포 완료는 별도로 확인 |
| Supabase | 방·학생·투자 내역 및 권한 규칙 저장. Git에는 학생 데이터를 저장하지 않음 |
| `supabase/` | 초기 스키마, 후속 v3 SQL, 운영 스키마 메타데이터 |
| `archive/2026-11-24/` | 초기 이전 작업의 원본·수정본·테스트·배포 스크립트 기록 |
| `scripts/check.mjs` | 읽기 전용 구문·설정 점검 및 선택적 배포본 일치 확인 |

별도 프런트엔드 빌드 단계는 없습니다. Supabase JS 2.45.4를 CDN에서 로드합니다.
로컬 확인은 정적 HTTP 서버로 이 폴더를 열면 됩니다. 예: `python -m http.server 8000`.
로컬 앱도 `CFG`의 실제 Supabase에 요청하므로 게임을 진행하면 운영 DB에 테스트 기록이 생깁니다.

## 현재 백엔드

- 프로젝트: `kospi-in-the-class` / `jfooezuqzskkjyfbthej` (서울)
- API: `https://jfooezuqzskkjyfbthej.supabase.co`
- [Supabase 대시보드](https://supabase.com/dashboard/project/jfooezuqzskkjyfbthej)
- `CFG.key`는 프런트엔드 공개키입니다. GitHub PAT나 Supabase secret/service_role 키를 이 파일에 넣지 마세요.
- 게임 소유권은 `x-game-token`, 방 접근은 `x-room-code`와 RLS로 검사합니다. 최신 앱은 기기 토큰과 복귀 정보를 localStorage에 저장합니다.

## 검증

Node.js 24에서 다음 읽기 전용 점검을 사용할 수 있습니다.

```sh
node scripts/check.mjs
node scripts/check.mjs --live
```

이 검사는 JavaScript 구문과 연결 설정, 스키마 기록, 배포본 일치를 확인합니다.
모바일 화면, 수업 전체 흐름, 재입장, 타이머, 동시 접속 및 보안 전반의 검증을 대체하지 않습니다.
초기 버전의 실제 API 통합 테스트 내역은 archive README에 따로 기록했습니다.

## 데이터베이스 재구성 주의

`2026-11-24-initial.sql`은 최초 적용 원문이며 멱등 스크립트가 아닙니다. 이미 실행 중인 프로젝트에 재실행하지 마세요.
`2026-11-24-v3.sql`은 후속 변경입니다. 새 빈 DB를 구성할 때 초기 스키마가 먼저 필요합니다.

2026-12-01 읽기 전용 조회에서는 실제 DB에 v3 기능이 있지만 migration 이력에는 초기 항목만 보였고, 일부 실제 권한은 두 SQL에 온전히 기록되어 있지 않았습니다.
따라서 두 파일만 실행하면 운영 상태가 완벽히 재현된다고 가정하지 마세요. `snapshots/2026-12-01-schema.json`과 대조하여 필요한 최소 권한 변경을 migration으로 정리·검증해야 합니다.
스냅샷은 스키마 메타데이터이며 완전한 pg_dump나 사용자 데이터 백업이 아닙니다.

원래 Supabase 계정의 학생·게임 기록은 이 대화에서 이관하지 않았습니다. 데이터 이전에는 원본 접근 또는 별도 백업이 필요합니다.

## 수정·배포 흐름

작업 전 `git pull --ff-only`, 변경 확인 후 필요한 검증, commit, `git push origin main` 순서로 관리합니다.
기존 원격 변경을 보존하고 강제 push를 사용하지 않습니다. 게시 후 Pages 배포 상태와 실제 사이트를 확인합니다.
public 저장소이므로 인증값·학생 기록·운영 게임 토큰은 커밋하지 않습니다.
