# HUD 토스 미니앱 작업 지침

루트 [AGENTS.md](../../AGENTS.md)의 공통 정책을 따른다. `@mini-apps/hud-core`의 계산·설정 규칙과 `@mini-apps/hud-ui`의 화면·상태·스타일을 HUD PWA와 공유한다. 토스 위치 권한·구독 및 저장 구현은 `src/platform.ts`가 소유한다. PWA 소스를 경계 밖 경로로 import하지 않는다. 토스 전용 종료 흐름·확대 미리보기는 공통 화면의 옵션과 `toss.css`로 유지한다.

| Key | Value |
| --- | --- |
| 앱 ID | `apps-in-toss.config.ts`의 `moduihud`는 임시값이다. 토스 콘솔 등록 후 발급된 appName으로 교체해야 콘솔 업로드를 진행할 수 있다. |
| 안전 흐름 | 안전 고지 확인 뒤에만 토스 위치 구독을 시작한다. 운전 중 조작하지 않으며 기기를 안전하게 고정한다. |
| 위치·속도 | `Device.subscribeLocation`의 연속 좌표로 GPS 참고 속도를 계산한다. 두 위치 사이 시간·정확도·이상 속도를 검사하고, EMA·3km/h 미만 0 처리와 10km/h 이상 설정 숨김을 적용한다. 위치는 서버로 보내지 않는다. |
| 표시 설정 | 180도 표시 보정과 반사 모드, 색상·크기·두께를 로컬 저장한다. 잠금·백그라운드 위치 지속과 실제 운전 중 성능은 보장하지 않는다. |
| 종료 흐름 | 10km/h 미만에서만 설정 영역의 `HUD 사용 종료`를 제공한다. 확인 화면 진입 시 위치 구독·화면 유지 요청을 해제한다. 초록색 주 버튼 `종료하기`는 플랫폼 어댑터의 SDK `Screen.close()`를 호출하고, 테두리 보조 버튼 `계속 이용하기`는 기존 설정으로 HUD를 재개한다. 종료 요청 중 중복 호출·재개를 막고 실패 시 재시도 안내를 제공한다. PWA의 기존 종료 흐름은 유지한다. |
| 전면 광고 위치 | 향후 종료 조작 뒤 위치 구독을 해제하고 종료 화면으로 전환되는 시점에 세션당 최대 1회만 검토한다. 시작·권한 요청·주행·설정·오류 중에는 표시하지 않으며, 광고 실패나 미지원 상태가 종료 화면 진입을 막지 않아야 한다. 운영 광고 ID가 확정되기 전에는 SDK를 연결하지 않는다. |
| 실행 위치 | `D:\DEV\mini-apps` |
| 개발 서버 | `pnpm.cmd dev:hud:toss` → `http://127.0.0.1:5183/` |
| 타입 검사 | `pnpm.cmd --filter @mini-apps/hud-toss typecheck` |
| 단위 검사 | `pnpm.cmd --filter @mini-apps/hud-toss test` |
| 빌드 | `pnpm.cmd --filter @mini-apps/hud-toss build` |
| 웹 빌드 / `.ait` 생성 | `pnpm.cmd build:hud:toss`, `pnpm.cmd build:ait:hud` |
| 출시 경계 | Devtools·토스 실기기·콘솔 업로드·검수·출시는 각각 별도 확인한다. 커밋·푸시·업로드·배포는 사용자 명시 승인 후 진행한다. |

## 토스 콘솔 `.ait` 업로드

- HUD 사용 중 플랫폼 어댑터의 Screen Wake Lock을 요청하고 복귀 시 재요청·종료 시 해제한다. 미지원·실패·시스템 해제 상태를 표시한다. GPS 입력 3km/h 미만은 EMA보다 우선해 0으로 초기화한다. 화면 유지와 실제 정차 판정은 토스 iOS·Android에서 각각 검증한다.

| Key | Value |
| --- | --- |
| 실행 위치 | `D:\DEV\mini-apps\apps\hud-toss` |
| 업로드 전 조건 | 콘솔에서 발급된 실제 appName으로 `moduihud`를 교체하고 최신 `.ait` 파일명·생성 시각을 확인한다. appName 확정 전에는 업로드하지 않는다. |
| 최초 인증 | 토스 콘솔에서 API 키를 발급받아 `npx ait token add`로 로컬 프로필에 등록한다. API 키를 명령 인수·문서·Git에 남기지 않는다. |
| 콘솔 업로드 | 사용자 명시 승인 후 `npx ait deploy`를 실행한다. [토스 공식 CLI 안내](https://developers-apps-in-toss.toss.im/guide/operation/toss.md) |
| 업로드 뒤 검사 | 새 QR/테스트 스킴의 `deploymentId`로 토스 실기기에서 확인한다. 업로드는 검수 요청이나 출시가 아니다. |

