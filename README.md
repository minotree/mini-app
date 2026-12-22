# mini-apps

작은 단일 목적 앱을 pnpm workspace로 관리한다. 같은 제품의 PWA·토스·Capacitor 기반 모바일 앱은 공통 비즈니스 로직과 React 화면을 최대한 재사용하고, 권한·SDK·빌드·배포는 플랫폼별로 분리한다. HUD PWA·토스는 `packages/hud-core`·`packages/hud-ui`를 사용하고, 메트로놈 PWA·토스·Android는 `packages/metronome-core`·`packages/metronome-ui`를 사용한다. 전환 기준은 [구조 결정](docs/architecture.md)을 따른다.

현재 앱은 `apps/hud-pwa`의 스마트폰 HUD PWA, `apps/hud-toss`의 HUD 토스 미니앱, `apps/golf-pwa`의 런치 분석 MVP, `apps/workout-metronome-pwa`의 운동용 메트로놈 PWA, `apps/workout-metronome-toss`의 토스 미니앱이다. 메트로놈은 BPM 조절, 추 움직임, 운동 타이머, 인터벌 및 칼로리 추정을 제공한다. 실내·실외 환경 선택과 GPS·날씨는 토스 미니앱에서 제공한다.

## 시작

```powershell
pnpm.cmd install
pnpm.cmd dev:hud
pnpm.cmd dev:hud:toss
pnpm.cmd dev:metronome
pnpm.cmd dev:metronome:toss
```

HUD PWA 개발 서버는 `http://127.0.0.1:5173`, HUD 토스 Devtools는 `http://127.0.0.1:5183`, 메트로놈 PWA는 `http://127.0.0.1:5181`, 메트로놈 토스 Devtools는 `http://127.0.0.1:5182`에서 열린다. 각 명령은 별도로 실행한다.

HUD 공통 화면의 브라우저 회귀 검사는 두 HUD 개발 서버를 실행한 상태에서 저장소 루트 `D:\DEV\mini-apps`의 `pnpm.cmd test:browser:hud`로 수행한다. 설치된 Chrome을 headless로 실행하며 위치 입력은 모사한다. 실제 GPS·토스 기기 검사를 대체하지 않는다.

메트로놈도 PWA·토스·Android 웹 개발 서버를 실행한 뒤 같은 실행 위치에서 `pnpm.cmd test:browser:metronome`으로 검사한다. 토스 기준 홈·운동·완료 화면, 워밍업·쿨다운·칼로리·운동 복구를 확인하며 TDS·광고는 토스에만 포함한다. 기존 PWA 설정은 같은 저장 키에서 읽고 누락된 새 항목은 토스 기본값으로 채운다.

```powershell
pnpm.cmd typecheck
pnpm.cmd build
pnpm.cmd preview:hud
pnpm.cmd build:ait:hud
pnpm.cmd preview:metronome
pnpm.cmd build:ait:metronome
pnpm.cmd build:ait:metronome:test
pnpm.cmd build:ait:metronome:live
```

메트로놈 토스 `.ait`는 일반 명령에서 광고를 넣지 않는다. 광고 QR 테스트는 `:test`, 운영 광고가 포함된 출시 후보 생성은 `:live`를 사용한다. 생성만으로 업로드·출시되지는 않는다.

## 메트로놈 Android

`apps/workout-metronome-mobile`은 PWA·토스와 운동 로직 및 React 화면을 공유한다. 저장소 루트 `D:\DEV\mini-apps`에서 `pnpm.cmd dev:metronome:android`로 웹 화면을 실행하고 `pnpm.cmd build:aab:metronome`으로 서명된 Google Play용 AAB를 생성한다. 로컬 업로드 키와 실행 환경은 [Android 앱 지침](apps/workout-metronome-mobile/AGENTS.md)을 따른다.

## Cloudflare Workers 배포 준비

HUD PWA는 Cloudflare Workers Static Assets로 `apps/hud-pwa/dist`를 배포한다. GitHub `main` 브랜치가 Cloudflare Workers Builds에 연결되어 있으므로, `main`에 push하면 Cloudflare가 자동 빌드·배포한다. 커스텀 도메인 연결은 아직 하지 않았다.

```powershell
# Cloudflare Workers 런타임으로 로컬 미리보기
pnpm.cmd dev:cloudflare:hud

# Git 연동과 별도로 직접 배포할 때만 사용
pnpm.cmd deploy:cloudflare:hud
```

`wrangler.jsonc`의 `name`을 배포 전 계정에서 사용할 Worker 이름으로 확인한다. 환경 변수·비밀값은 현재 필요하지 않으며, 필요해질 경우 `.env`나 클라이언트 번들에 넣지 않고 Cloudflare Secrets로 관리한다.

Golf는 `mini-apps-golf` Static Assets Worker가 GitHub 저장소에 연결되어 있고 배포 이력이 있다(2026-11-03 사용자 제공 Cloudflare 대시보드 화면 기준). 공개 주소는 `https://mini-apps-golf.minotree0902.workers.dev`다. 운동 메트로놈은 `mini-apps-workout-metronome` Worker의 GitHub Workers Builds production 연결을 완료했으며 `https://mini-apps-workout-metronome.minotree0902.workers.dev`에서 제공한다. 메트로놈의 로컬 Cloudflare 미리보기와 승인 후 직접 배포 명령은 `pnpm.cmd dev:cloudflare:metronome`, `pnpm.cmd deploy:cloudflare:metronome`이다.

## 안전 및 개인정보

HUD는 참고용 화면일 뿐 운전 보조 장치가 아니다. 운전 중 조작하지 말고, 기기는 시야·에어백·차량 조작을 방해하지 않도록 안전하게 고정해야 한다. 화면을 위로 두고 스마트폰의 물리적 상단이 운전자 쪽을 향하게 배치하면 HUD의 기본 180도 표시 보정을 사용하고 반사 모드를 별도로 켠다. 정차 상태에서 전면 유리의 글자 방향이 바르게 읽히는지 확인한다. 속도가 10km/h 이상이면 설정 메뉴를 자동으로 숨긴다. 이 방향은 GPS 수신 품질을 보장하지 않으며, 위치 정보는 현재 브라우저 세션에서 속도 표시를 위해서만 사용하고 서버로 보내지 않는다.

PWA 설치, 서비스 워커 갱신, 실제 기기 GPS, 화면 회전, 토스 및 네이티브 앱 검증은 아직 완료되지 않았다. 공통 규칙과 전체 현황은 [AGENTS.md](AGENTS.md), [progress.md](progress.md)를, 앱별 상세 기준과 이력은 각 앱 폴더의 `AGENTS.md`, `progress.md`를 참고한다.

실행·검사·Git·Cloudflare 자동 배포 명령은 [docs/development.md](docs/development.md)에 정리한다.

