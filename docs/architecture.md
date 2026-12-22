# 구조 결정

## 메트로놈 Android (2026-12-21)

`apps/workout-metronome-mobile`은 공통 `metronome-core`, `metronome-ui`, `metronome-ui/web`를 소비한다. Capacitor 진입점, Android 진동, 앱 ID·서명·번들 설정은 모바일 패키지가 관리한다. React는 Vite에서 앱 버전으로 해석한다. Android·PWA는 기본 웹 어댑터로 Web Audio, 설정 저장, 운동 복구, 화면 유지 및 Media Session을 처리한다. 토스 어댑터만 위치·날씨를 제공한다.

## 2026-12-04 — 폴더 구분과 배포 후속 작업

현재의 평면 구조를 유지한다. `apps/<프로젝트>-<플랫폼>`은 플랫폼 진입점·SDK·고유 화면·빌드 설정, `packages/<프로젝트>-<역할>`은 같은 제품의 공통 로직·UI를 담당한다. 프로젝트별 중첩 폴더로 이동하거나 기존 메트로놈 이름을 변경하지 않았다.

Cloudflare의 기존 Worker·공개 주소·GitHub 연결·빌드/배포 명령은 유지한다. 필요한 후속 설정은 HUD Worker에 `packages/hud-core/*`, `packages/hud-ui/*`, 메트로놈 Worker에 `packages/metronome-core/*`, `packages/metronome-ui/*` 감시 경로를 기존 목록에 추가하는 것이다. 공유 소스를 아직 쓰지 않는 Golf는 이번 공유 전환으로 감시 경로를 바꿀 필요가 없다. 실제 대시보드 변경은 미수행이며 사용자 승인 후 확인한다. 이 설정은 토스 업로드·Android 배포와 별개다.

## 2026-12-04 — 메트로놈은 토스 구현을 기준으로 공유

사용자 결정에 따라 기존 토스 메트로놈의 규칙·화면·스타일을 `metronome-core`·`metronome-ui`로 추출하고 PWA도 소비하도록 전환했다. 아래 첫 전환 계획의 메트로놈 기능 차이 유지 방침을 대체한다. 워밍업·쿨다운·칼로리 설정·템포 증감·완료 화면·운동 복구가 공통 제품 기준이다.

`metronome-core`는 순수 설정 검증·인터벌·칼로리·좌표 거리/참고 속도 추정·날씨 응답 파싱·운동 스냅샷 복구와 저장·광고·위치 데이터 계약을 소유한다. `metronome-ui`는 공통 화면·상태·스타일을 소유하고 `MetronomePlatform`을 주입받는다. `metronome-ui/web`는 양쪽 WebView에서 실제 사용하는 Web Audio 합성음·오디오 세션·Screen Wake Lock·기상 조회·브라우저 저장·Media Session 어댑터다. SDK 의존성은 없다. 향후 Android는 필요한 메서드를 네이티브 어댑터로 교체한다.

토스 앱의 `platform.ts`만 SDK 위치·햅틱·완료 광고를 연결한다. TDS 버튼은 공통 화면에 주입하고 Provider도 토스 진입점에 남긴다. PWA는 일반 HTML 버튼과 브라우저 GPS·진동을 쓰며 토스 광고·TDS를 포함하지 않는다. 기존 PWA Media Session 제어는 유지하고 토스에는 새로 활성화하지 않았다. React 19/18을 각각 사용하며 peer 선언·Vite dedupe로 앱의 React를 사용한다.

PWA 설정 키 `mini-apps.workout-metronome.settings.v1`과 토스 설정·운동 키를 유지한다. PWA 운동 키는 `mini-apps.workout-metronome.runtime.v1`이다. 기존 PWA 설정에서 없는 워밍업·쿨다운은 토스 기본값(각 사용·5분)으로 채운다. 따라서 저장된 인터벌도 총 시간이 늘어날 수 있으며 시작 전 화면에 총 시간을 표시한다. 사용자 인터벌의 빠른 구간 최소값은 토스와 같은 10초다. 종료 예정 시각 복구는 동일한 순수 함수로 처리한다.

PWA와 토스의 실제 속도 입력 방식은 그대로 다르다. 날씨는 사용자 선택 뒤에만 반올림 좌표를 전송하며 표시 중 약 30분마다 갱신한다. 기존 MET 숫자·출처 링크와 합성음·CSS 추를 재사용했으며 외부 음원·이미지·의존성은 추가하지 않았다. TDS는 토스 배포물에만 둔다. 기존 자료·권리 근거는 토스 진행표의 2026-11-03/04 기록을 따른다.

공통 패키지 소스의 Cloudflare 감시 경로 추가는 별도 승인·확인 항목이다. 기존 토스 기기·출시 완료 기록은 보존하되 이 리팩터링 빌드의 실기기·광고·화면 잠금 검증 완료로 간주하지 않는다.

## 2026-12-04 — 같은 제품의 플랫폼 간 로직·UI 공유

사용자 요청으로 기존 UI 독립 구현 방침을 변경한다. 이후 결정은 아래의 과거 독립 구현 기록보다 우선한다. 플랫폼별 실행 앱은 유지하되, 같은 제품의 순수 도메인과 React 화면·흐름·스타일을 제품별 workspace 패키지로 공유한다.

현재 의존성은 `hud-pwa`·`hud-toss` → `hud-ui` → `hud-core`다. 각 앱의 `platform.ts`가 위치·저장을 구현하고 `HudPlatform`으로 주입한다. 공통 화면은 브라우저·토스 SDK를 직접 호출하지 않는다. PWA의 기존 GPS API와 토스의 좌표 기반 속도 추정은 유지하며, 토스 전용 종료·확대 UI는 옵션·스타일 확장으로 유지한다. React는 peer dependency이며 Vite dedupe로 각 앱의 React 19/18을 사용한다. 공개 TS 소스는 앱 빌드에 포함한다.

HUD의 기존 `src/hud.ts`는 공개 패키지 재export로 남겨 기존 앱 단위 검사를 소비자 회귀 검사로 유지한다. 공통 계산 자체의 검사는 `hud-core`가 소유한다. 저장 설정은 초기 상태에서 읽어 마운트 시 기본값으로 덮어쓰지 않으며 저장 실패를 화면에 알린다.

전환 순서는 HUD 공통 로직·화면 → 메트로놈의 기능 차이 정리와 공통 로직·화면 → Golf 카메라·음성 경계 분리 → 실제 Android 개발이다. 메트로놈 토스에만 존재하는 워밍업·쿨다운·칼로리는 PWA에 자동 추가하거나 삭제하지 않고 공통 모델과 지원 옵션으로 분리한다. Golf의 자동 영상 분석은 미구현이며 공유 구조 전환과 별개의 과제다.

모바일은 Capacitor를 통해 공통 React UI를 사용하고 Ionic 전면 재작성을 기본으로 하지 않는다. 위치·카메라·오디오·백그라운드 등은 지원 여부를 플랫폼별로 구현·검증한다. 현재 모바일 패키지는 만들지 않았다.

Cloudflare Build watch에는 공유 소스 경로가 아직 없으므로 HUD Worker에 `packages/hud-core/*`, `packages/hud-ui/*`를 추가하는 후속 설정 확인이 필요하다. 이번 작업에서 계정·감시 설정·배포는 변경하지 않는다.

토스 위치 구독 계약은 2026-12-04 [공식 문서](https://developers-apps-in-toss.toss.im/documentation/sdk/domains-api/device/device.subscribelocation)로 확인했다. SDK·권한 설정·광고·appName은 변경하지 않는다. 외부 라이브러리·이미지·음원은 새로 추가하지 않았으며 기존 저장소 코드를 재구성했다.

## 2026-11-03 — 모두의 비트 토스 미니앱 분리

`apps/workout-metronome-toss`는 비게임 앱 `moduibeat`의 독립 React/Vite·Apps in Toss SDK·TDS 패키지다. PWA의 UI·라우팅·브라우저 위치 감시를 import하지 않는다. 현재 공통 계약 패키지는 만들지 않고 계산 규칙을 토스 패키지에 독립 보유한다. 실외 위치는 토스 SDK의 지속 위치 구독으로 받고 SDK가 속도를 반환하지 않으므로 좌표·시각·정확도에서 참고 속도를 계산한다. 로컬 빌드·`.ait` 생성과 토스 실기기·콘솔 업로드·출시는 분리한다. 토스 패키지는 기존 Cloudflare PWA Worker의 정적 자산이 아니다.

## 2026-11-03 — 앱별 운영 문서 소유권

루트 `AGENTS.md`와 `progress.md`는 workspace 공통 정책·전체 상태·교차 앱 결정을 관리한다. 각 PWA 패키지는 자기 제품 범위와 브라우저·배포 제약을 `apps/<app>/AGENTS.md`에, 구현 이력·자동 검사·실기기 미검증 항목을 `apps/<app>/progress.md`에 기록한다. 같은 상세 내용을 루트와 앱에 중복하지 않고, 새 앱도 패키지 생성 시 두 문서를 함께 만든다.

## 2026-11-01 — 앱별 독립 PWA에서 시작

`apps/*`의 각 패키지는 하나의 미니앱과 하나의 플랫폼 어댑터를 소유한다. 첫 패키지는 `@mini-apps/hud-pwa`다. 아직 두 앱이 공유하는 검증 규칙이나 데이터 계약이 없으므로 공통 패키지를 미리 만들지 않는다.

HUD는 PWA 단계에서 브라우저 Geolocation API만 사용한다. 지도, 제한속도, 단속 카메라, 사용자 계정, 원격 저장소의 필요성과 제공자 조건은 미확정이므로 Supabase·V-World·Vercel을 연결하지 않는다. Cloudflare는 정적 PWA 호스팅 설정만 두고 Worker 런타임 코드·계정·도메인·원격 데이터는 연결하지 않는다.

## 2026-11-01 — Cloudflare Workers Static Assets 배포 준비

HUD PWA의 Vite 빌드 결과 `apps/hud-pwa/dist`는 `wrangler.jsonc`의 Workers Static Assets로 제공한다. 이는 별도 Worker 런타임 코드나 저장소를 추가하지 않고 정적 PWA를 배포하기 위한 선택이다. SPA fallback을 명시해 향후 클라이언트 라우트를 새로고침해도 `index.html`을 제공할 수 있게 한다. 계정 인증, Worker 생성, 도메인 연결, `wrangler deploy`는 사용자 명시 승인 후에만 수행한다.

## 2026-11-02 — PWA의 기본 배포 경로

모든 PWA는 별도 Cloudflare Workers Static Assets Worker를 기본 배포 경로로 사용한다. 각 앱은 자기 `dist`만 제공하는 `wrangler.jsonc`와 고유 Worker 이름을 소유하고, GitHub `main` push에 연결된 Workers Builds가 앱별 빌드·배포를 수행한다. Worker 런타임 코드, 원격 데이터, 커스텀 도메인과 비밀값은 필요가 확정될 때만 추가한다.

새 Worker 이름은 `workers.dev` 기본 URL을 짧게 유지하도록 앱의 짧은 영문 슬러그를 우선 사용한다. 예를 들어 `metronome` Worker는 `metronome.<account>.workers.dev` 형식의 주소를 사용한다.

## 2026-11-01 — HUD 기본 거치 방향

현재 HUD PWA는 화면을 위로 두고 스마트폰의 물리적 상단이 운전자 쪽을 향하는 거치를 기본 안내로 사용한다. 시스템이 180도 가로 회전을 제공하지 않는 기기에서도 이 거치 방향을 지원하도록 HUD 표시 자체에 기본 180도 보정을 둔다. 180도 보정과 좌우 반사 모드는 별개의 변환이며, 정차 중 반사 결과를 보고 각각 조정한다. 스마트폰의 GNSS 안테나 위치·수신 방향은 기종별로 다르므로 이 방향을 GPS 정확도 보장으로 표현하지 않는다.

## 2026-11-01 — 가로 HUD 설정 패널

가로 화면의 560 CSS px 이상 너비에서는 HUD 속도 표시를 중앙에 유지하고 설정 패널을 오른쪽 세로 영역에 배치한다. 좁은 가로 화면에서는 본문 폭을 보존하기 위해 하단 메뉴 배치를 유지한다. 속도 10km/h 이상에서는 설정 패널을 숨기는 기존 안전 규칙이 우선한다.

메뉴가 숨겨진 주행 상태에서는 방향·직전 메뉴 위치와 무관하게 HUD가 전체 가용 화면의 중앙을 사용한다.

## 2026-11-02 — 운동 메트로놈 PWA의 로컬 리듬 처리

`apps/workout-metronome-pwa`는 독립 React/Vite PWA로 구현한다. BPM 계산·설정 검증·로컬 저장은 앱 안에 두며, 외부 데이터·인증·서버는 사용하지 않는다. 기본 시각 피드백은 CSS로 구현한 메트로놈 추의 왕복 움직임이고, 소리는 Web Audio API로 합성한 짧은 비트여서 별도 음원 자산을 필요로 하지 않는다. 진동은 Vibration API 지원 기기에서만 선택적으로 수행한다.

정밀 백그라운드 재생, 사용자 문구 음성화, 사전 생성 응원 MP3 및 Cloudflare 정적 배포는 별도 요구사항이 확정될 때 추가한다.

## 2026-11-02 — 운동 메트로놈 Cloudflare Static Assets 배포 준비

메트로놈 PWA의 `dist`는 `apps/workout-metronome-pwa/wrangler.jsonc`의 Workers Static Assets로 제공하도록 준비했다. SPA fallback을 설정했으며 별도 Worker 런타임 코드·비밀값·원격 데이터는 추가하지 않는다. `mini-apps-workout-metronome` Worker의 생성, 계정 인증, GitHub Workers Builds 연결과 실제 배포는 사용자 승인 후에만 수행한다.

