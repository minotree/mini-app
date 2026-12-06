# HUD PWA 진행표

## 종료·재시작·운행 크기 미리보기 적용 (2026-12-06)

- 사용자 요청으로 PWA에서도 공통 UI의 사용 종료·같은 설정으로 재시작·안전 안내 복귀와 글자 크기 슬라이더 포커스 중 운행 화면 미리보기를 활성화했다. 종료 시 위치 구독·화면 유지를 해제하며 저장한 표시 설정은 유지한다. 10km/h 이상에서는 종료를 포함한 설정 메뉴를 숨긴다.
- 기존 토스 스타일의 종료 화면·미리보기·운행 숫자 확대 규칙을 공통 스타일로 옮겼다. 토스의 기존 import 경로는 유지한다.
- 실행 위치 `D:\DEV\mini-apps`: `pnpm.cmd --filter @mini-apps/hud-pwa test`(6개), 양 앱의 `pnpm.cmd --filter @mini-apps/hud-pwa build`·`pnpm.cmd --filter @mini-apps/hud-toss build`, `pnpm.cmd test:browser:hud`, `git diff --check` 통과. Chrome 모사 검사에서 양 앱의 미리보기 스타일·종료·구독/화면 유지 해제·재시작을 확인했다. 실제 모바일 터치·설치 PWA·서비스 워커 갱신은 미검증이며 커밋·푸시·배포하지 않았다.

## 화면 유지·정차 속도 보완 (2026-12-06)

- 공통 UI에서 HUD 화면에 한해 플랫폼 어댑터의 Screen Wake Lock을 요청한다. 화면 복귀 시 재요청하고 종료·화면 정리 시 해제한다. 늦게 도착한 요청도 정리하며 요청 중·유지 중·해제·사용 불가를 표시한다. 미지원 환경도 HUD는 계속 사용할 수 있다.
- 공통 속도 보정은 입력 3km/h 미만이면 이전 EMA 값을 버리고 0으로 초기화한다. 정차 입력에도 반올림 잔여값 1km/h가 남던 문제를 수정했다. GPS 갱신 자체가 없거나 오차가 3km/h 이상이면 정차를 확정할 수 없다.
- 실행 위치 `D:\DEV\mini-apps`: `pnpm.cmd --filter @mini-apps/hud-core test`(5개), `pnpm.cmd --filter @mini-apps/hud-pwa test`(6개), `pnpm.cmd --filter @mini-apps/hud-ui typecheck`, `pnpm.cmd --filter @mini-apps/hud-pwa build`, `pnpm.cmd test:browser:hud`, `git diff --check` 통과. 서비스 워커·precache 5개 생성 확인. 브라우저에서는 화면 유지 API를 모사해 요청·해제·복귀를 확인했다.
- 참고: [MDN Screen Wake Lock](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API)(2026-12-06 확인). API 동작 근거로 참고했으며 외부 코드·콘텐츠·라이브러리는 추가하지 않았다.
- 미검증: iPhone·Android 화면 자동 잠금 방지, 시스템 절전·화면 복귀, 실제 주행 후 정차 GPS·신호 소실, 설치 PWA·서비스 워커 갱신. 커밋·푸시·배포는 수행하지 않았다.

## 공통 로직·화면 전환 (2026-12-04)

- `hud-core`의 계산·설정 검증과 `hud-ui`의 React 화면·상태·기본 스타일을 HUD 토스와 공유한다. `platform.ts`는 브라우저 위치 구독·설정 저장을 소유한다. 기존 안전 흐름·위치 API·화면 옵션은 유지했다.
- 초기 설정을 지연 초기화로 읽어 기본값 덮어쓰기를 방지하며, 저장 실패 시 현재 화면 적용 상태를 안내한다.
- 실행 위치 `D:\DEV\mini-apps`: `pnpm.cmd typecheck`, `pnpm.cmd test` 중 PWA 6개·공통 core 4개, `pnpm.cmd build`를 통과했다. PWA 빌드에서 `sw.js`·Workbox 및 precache 5개 항목 생성을 확인했다.
- 같은 실행 위치의 `pnpm.cmd test:browser:hud`로 Chrome headless의 React 19 실행·안전 동의 전 위치 미요청·기존 설정 유지·속도 표시·10km/h 메뉴 숨김·복귀·설정 저장을 확인했다. 위치는 모사했으며 실제 GPS·모바일 화면·설치·서비스 워커 활성화·업데이트는 미검증이다.
- HUD Worker의 공유 소스 감시 경로 추가가 필요하다. 커밋·푸시·배포·Cloudflare 설정 변경은 수행하지 않았다.

## 현재 상태 (2026-11-03)

- 구현: 안전 고지, 위치 권한·오류 복구, GPS 속도 표시(EMA·저속 0 처리), 반사·180도 보정, 로컬 표시 설정, 주행 중 메뉴 잠금과 반응형 가로 레이아웃을 구현했다.
- 배포: `mini-apps-hud` Workers Static Assets의 GitHub `main` 자동 배포 연결이 완료됐다. 커스텀 도메인은 없다.
- 최근 자동 검증: 기존 변경에서 단위 검사·타입 검사·PWA 프로덕션 빌드·`git diff --check`를 통과했다. 이번 문서 구조 변경에서는 코드를 변경하지 않아 재실행하지 않았다.

## 미검증 및 다음 작업

- 실제 휴대폰에서 위치 권한 허용·거부, GPS 속도, 10km/h 메뉴 숨김·복귀, 가로/세로 표시와 로컬 설정을 확인한다.
- 실제 차량의 안전한 정차 환경에서 거치 방향, 180도 보정·반사 모드 조합, GPS 수신 품질을 확인한다.
- 배포 URL에서 로드, PWA 설치, 서비스 워커 갱신·캐시 동작을 확인한다.

## 이력 요약

- 2026-11-01: HUD React/Vite PWA와 속도 변환·EMA·저속 처리·표시 설정·오류 복구를 추가했다. 이후 180도 보정, 가로 설정 패널, 주행 상태 중앙 정렬 및 10km/h 메뉴 자동 숨김을 보완했다.
- 2026-11-01: Workers Static Assets 설정과 GitHub Workers Builds 자동 배포를 구성했다. Cloudflare Build `147e1f46`은 Ready로 완료됐으나, 실제 휴대폰 검증은 남아 있다.
- 분리 전의 상세 작업 기록은 루트 [progress.md](../../progress.md)에 보존되어 있다. 이후 HUD 변경은 이 파일에만 상세 기록한다.
