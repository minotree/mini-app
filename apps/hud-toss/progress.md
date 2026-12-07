# HUD 토스 미니앱 진행표

## 정사각형 로고 v2 아이콘 교체 (2026-12-07)

- 사용자가 심사 지적 수정용으로 지정한 `assets/store/app-icon-original-v2.png`(1254×1254 RGB PNG)에서 `app-icon-600.png`를 600×600 RGB PNG로 교체했다. 기존 Pillow 12.1.1 LANCZOS로 정사각형 비율을 유지해 축소했으며 둥근 마스크·여백·투명도를 추가하지 않았다. 신규 패키지는 설치하지 않았다.
- 검증 실행 위치 `D:\DEV\mini-apps`: Python/Pillow로 PNG 구조·실제 크기·RGB 형식과 네 모서리 픽셀을 확인했다. 좌상·우상·좌하·우하 순서 RGB는 `(0,0,0)`, `(0,0,0)`, `(1,3,2)`, `(1,3,1)`로 배경이 끝까지 채워져 있으며 흰색 여백·투명 모서리가 없다. `git diff --check` 통과.
- 두 원본은 모두 보존하고 작업 전후 SHA256 일치를 확인했다. 기존 원본 `28ebbe8d4b2dce0f36f39df5ba01a6a3a7aa0a36d6848b6293f1306f12e61950`, v2 원본 `036dc1e786d801819baaf365c94bc3efff5bb012c46786f88bfbd6db8e489714`. 출처·권리 근거는 사용자의 저장소 원본 지정 및 아이콘 가공 요청(2026-12-07)이며 외부 자료·AI 이미지 생성은 사용하지 않았다. 원본 최초 제작·제3자 권리 증빙은 별도 제공되지 않았다.
- 토스 소스·설정·종료 심사 수정은 유지했다. `.ait`는 재생성하지 않았고 기존 번들 SHA256 `AE67673CF0F323BDFD92955A822AA9C045C6891A544CD1DFF88962B58551B5FC`도 일치한다. 커밋·푸시·콘솔 업로드·배포는 하지 않았다. 콘솔 및 실제 토스 앱의 새 로고 표시는 미검증이다. PWA 아이콘 교체 결과는 [PWA 진행표](../hud-pwa/progress.md)의 v2 기록을 따른다.

## 심사 수정 반영 신규 제출용 번들 생성 (2026-12-07)

- 사용자 승인 범위에 따라 실행 위치 `D:\DEV\mini-apps`에서 `pnpm.cmd build:ait:hud`를 실행했다. 타입 검사·Vite 웹 빌드·`ait build`가 완료됐으며 외부 명령의 `$LASTEXITCODE`와 실행 프로세스 종료 코드는 모두 `0`이다. 기존 소스·설정은 변경하지 않았다.
- `apps-in-toss.config.ts`의 appName은 `moduihud`로 확인했다. 빌드 출력 파일도 `moduihud.ait`이며 출력 deploymentId는 `01a24f99-b8b2-7687-a827-272908737bb3`이다. 이는 로컬 빌드 식별자이며 콘솔 업로드 결과가 아니다.
- 산출물: `D:\DEV\mini-apps\apps\hud-toss\moduihud.ait`, 크기 `73,278 bytes`, 이번 빌드 기록 시각(LastWriteTime) `2026-12-07 17:23:24 KST`. 기존 파일을 덮어써 파일시스템 최초 생성 시각(CreationTime)은 `2026-11-04 13:35:02 KST`로 유지된다.
- SHA256: `AE67673CF0F323BDFD92955A822AA9C045C6891A544CD1DFF88962B58551B5FC`. 같은 실행 위치에서 `Get-Item -LiteralPath apps/hud-toss/moduihud.ait`와 `Get-FileHash -LiteralPath apps/hud-toss/moduihud.ait -Algorithm SHA256`으로 확인했다. `git diff --check` 통과(기존 파일의 LF→CRLF 안내만 출력).
- 이전 심사 수정의 종료·재개 동작을 포함한 로컬 제출 파일 생성까지 완료했다. 신규 번들의 토스 실기기 검증은 미실행이며 콘솔 등록 appName 대조는 이번에 수행하지 않았다. Git 커밋·푸시·콘솔 업로드·재검토 요청·PWA 배포는 하지 않았다. 이전 작업의 변경 파일과 원본 이미지는 보존했다.

## 검토 지적에 따른 종료·계속 이용하기 수정 (2026-12-07)

- 종료 확인 화면의 초록색 주 버튼을 `종료하기`, 테두리 보조 버튼을 `계속 이용하기`로 변경했다. 주 버튼은 `platform.closeApp`으로 실제 미니앱 종료를 요청한다. 보조 버튼은 안전 안내로 돌아가지 않고 기존 설정으로 HUD를 재개한다. 종료 요청 중 두 버튼을 비활성화하고 동기 중복 호출도 차단하며, 실패 시 종료 화면에서 재시도·토스 상단 닫기 안내를 표시한다. 광고는 추가하지 않았다.
- 설치된 `@apps-in-toss/web-framework/package.json`의 3.9.0과 `dist/index.d.cts`·`dist/index.js`를 확인했다. 어댑터에서 `Screen.close(): Promise<void>`를 사용하며 같은 SDK의 `closeView`는 deprecated다. [공식 Screen.close 문서](https://developers-apps-in-toss.toss.im/documentation/sdk/domains-api/screen/screen.close)는 현재 화면을 닫아 서비스를 종료하는 용도와 WebView import 예제를 제공한다(2026-12-07 확인). 공식 문서는 동작 확인 근거로 참조했으며 외부 코드·이미지·패키지는 추가하지 않았다.
- `hud-core`의 플랫폼 계약에 선택형 `closeApp`만 추가하고 `hud-ui`는 해당 기능이 제공될 때 종료·재개 버튼을 사용한다. SDK 호출은 토스 어댑터에만 둔다. PWA 어댑터는 변경하지 않아 기존 `같은 설정으로 다시 시작`·`안전 안내 다시 보기`를 유지한다. 위치 권한·속도 계산·설정 저장은 유지했다.
- 검증 실행 위치 `D:\DEV\mini-apps`: `pnpm.cmd --filter @mini-apps/hud-toss typecheck`, `pnpm.cmd --filter @mini-apps/hud-toss test`(10개), `pnpm.cmd --filter @mini-apps/hud-toss build`, `pnpm.cmd --filter @mini-apps/hud-pwa typecheck`, `pnpm.cmd --filter @mini-apps/hud-pwa test`(6개), `pnpm.cmd --filter @mini-apps/hud-pwa build`, `pnpm.cmd --filter @mini-apps/hud-core typecheck`, `pnpm.cmd --filter @mini-apps/hud-ui typecheck`, `pnpm.cmd --filter @mini-apps/hud-core test`(5개), `git diff --check` 통과. PWA 서비스 워커·Workbox·precache 8개 생성 확인.
- 같은 실행 위치에서 `pnpm.cmd dev:hud:toss`·`pnpm.cmd dev:hud`를 실행하고 `pnpm.cmd test:browser:hud`로 Chrome headless React 18/19 회귀 검사를 통과했다. 샌드박스 내 Chrome 디버깅 연결은 `Runtime.enable`에서 종료되어 검사 실패했고, 승인된 외부 실행으로 통과했다. 모의 종료 API 호출·실패 안내·연속 클릭 방지, 확인 화면의 위치 구독·화면 유지 해제, 재개 시 각각 한 번 복구와 설정 유지, 권한 동의 전 위치 미요청·속도별 설정 잠금, 뒤늦게 완료된 화면 유지 요청 해제를 확인했다. 단위 검사에서 SDK 위임·실패 전파·구독 해제 후 재구독도 확인했다.
- 미검증: 토스 Devtools 수동 조작, 실제 iOS/Android 토스 앱의 `Screen.close()` 종료·복귀 및 실제 위치/화면 유지 해제·복구, 설치 PWA 서비스 워커 업데이트. `.ait` 재생성·커밋·푸시·콘솔 업로드·재검토 요청·배포는 하지 않았다. 앞선 로고 변경 및 사용자 원본 파일은 보존했다.

## 공통 앱 로고 600px 파일 준비 (2026-12-07)

- 사용자 지정 `assets/store/app-icon-original.png`(1254×1254 RGB PNG)는 보존하고 같은 폴더에 `app-icon-600.png`(600×600 RGB PNG)를 생성했다. 기존 Pillow 12.1.1의 LANCZOS로 비율을 유지해 축소했으며 신규 패키지는 설치하지 않았다.
- 검증 실행 위치 `D:\DEV\mini-apps`: Pillow로 실제 크기·PNG 디코딩을 확인하고 원본 SHA-256의 작업 전후 일치를 확인했다. `git diff --check` 통과. 원본 해시·사용 요청에 근거한 출처/권리 기록과 PWA 적용·검증은 [PWA 진행표](../hud-pwa/progress.md)의 같은 날짜 기록을 따른다.
- 토스 소스·SDK 설정은 수정하지 않았고 재빌드·`.ait` 생성·콘솔 로고 등록·업로드·실기기 검증은 수행하지 않았다. 이번 결과는 콘솔 등록용 이미지 준비이며 런타임 로고 변경이나 출시 완료를 뜻하지 않는다. 커밋·푸시·배포하지 않았다.


## 최신 번들 생성 (2026-12-06)

- 사용자 요청으로 실행 위치 `D:\DEV\mini-apps`에서 `pnpm.cmd build:ait:hud`를 실행해 타입 검사·웹 빌드·`.ait` 생성을 완료했다. 최신 화면 유지·정차 0 처리·공통 스타일 변경을 포함한 산출물은 `apps/hud-toss/moduihud.ait`다. 빌드 출력 deploymentId는 `01a24bdd-52a2-7028-9830-4a7ae4ba151f`이며 콘솔 업로드 결과 ID는 아니다.
- 현재 appName `moduihud`는 여전히 임시값으로 기록돼 있다. 실제 콘솔 등록값 확인 전 업로드하지 않는다. 콘솔 값이 다르면 설정 수정 후 다시 생성해야 한다. 광고는 미포함이며 업로드·검수·출시·실기기 검증·커밋·푸시는 수행하지 않았다.

## PWA 기능 통일에 따른 공통 스타일 이동 (2026-12-06)

- PWA에도 종료·재시작·운행 크기 미리보기를 적용하면서 기존 토스 스타일 규칙을 공통 스타일로 옮겼다. 기존 토스 CSS import 경로는 호환용으로 유지한다. 토스 기능·화면 규칙은 유지하며 검증 기록은 [PWA 진행표](../hud-pwa/progress.md)의 같은 날짜 항목을 따른다.

## 화면 유지·정차 속도 보완 (2026-12-06)

- PWA와 같은 공통 화면 유지 수명주기와 3km/h 미만 정차 입력 우선 처리를 적용했다. 토스 `platform.ts`가 WebView의 화면 유지 API를 주입하며 SDK 권한·위치 구독 설정은 유지했다. 공통 변경·참고 문서는 [PWA 진행표](../hud-pwa/progress.md)의 같은 날짜 기록을 따른다.
- 실행 위치 `D:\DEV\mini-apps`: `pnpm.cmd --filter @mini-apps/hud-toss test`(8개), `pnpm.cmd --filter @mini-apps/hud-ui typecheck`, `pnpm.cmd --filter @mini-apps/hud-toss build`, `pnpm.cmd test:browser:hud`, `git diff --check` 통과. Chrome React 18 화면에서 화면 유지 요청·해제·복귀, 종료 해제·재시작·요청 실패·종료 뒤 늦게 도착한 요청 해제를 모사 확인했다. 속도 어댑터 검사에서도 이동 뒤 0 입력의 즉시 0 표시를 확인했다.
- 미검증: 토스 Devtools·iPhone/Android의 실제 화면 유지 API 지원·절전·정차 GPS. 토스 위치 오차로 정차 중 속도가 튈 수 있어 실기기 검증이 필요하다. `.ait` 생성·콘솔 업로드·커밋·푸시·출시는 수행하지 않았다.

## 공통 로직·화면 전환 (2026-12-04)

- `hud-core`·`hud-ui`로 계산·설정 규칙과 React 화면·상태·공통 스타일을 HUD PWA와 공유한다. 토스 전용 종료 흐름·글자 크기 포커스 미리보기·자릿수 확대·한글 줄바꿈은 옵션과 스타일 확장으로 유지했다. `platform.ts`는 기존 권한 요청·위치 구독·저장을 담당한다.
- 실행 위치 `D:\DEV\mini-apps`: `pnpm.cmd typecheck`, `pnpm.cmd test` 중 토스 8개·공통 core 4개, `pnpm.cmd build`를 통과했다. 권한 응답 전 화면 이탈 시 구독 방지·권한 거부·속도 보정·구독 해제 회귀 검사를 추가했다.
- 같은 실행 위치의 `pnpm.cmd test:browser:hud`로 Chrome headless + 개발 서버의 React 18 실행, 안전 동의·설정 유지·속도·메뉴 잠금·포커스 미리보기·종료 구독 해제·재시작을 확인했다. 위치·권한 입력은 모사했으며 실제 토스 브리지·실기기 GPS·모바일 화면은 미검증이다.
- SDK·권한 설정·임시 appName·광고를 변경하지 않았다. `.ait` 생성·업로드·출시·커밋·푸시는 수행하지 않았다.

## 현재 상태 (2026-11-04)

- 정차 화면에 운행용 확대 크기를 상시 적용하자 최대 크기에서 숫자가 상단 GPS 제목까지 침범하는 것을 확인했다. 정차 시에는 기존 안내 배치로 복원하고, 글자 크기 슬라이더에 포커스가 있는 동안만 GPS 제목·상태 문구를 숨긴 실제 운행 크기 미리보기를 표시하도록 변경했다. 포커스가 빠지면 정차 안내 화면으로 돌아온다. 앱 타입 검사·단위 검사 5개·Vite 빌드와 `git diff --check`가 통과했으며 슬라이더 포커스·터치 해제 동작은 Devtools·실기기에서 재확인해야 한다.
- 사용자 제공 Devtools 화면에서 글자 크기를 크게 설정하면 확대된 속도 숫자가 `km/h` 영역과 겹치는 것을 확인했다. 숫자의 확대 기준점을 아래쪽으로 고정해 숫자가 위로 커지고 단위 영역을 침범하지 않도록 조정했다. 앱 타입 검사·단위 검사 5개·Vite 빌드와 `git diff --check`가 통과했으며 최대 크기의 실제 간격은 Devtools·실기기에서 재확인해야 한다.
- 정차 중 글자 크기 슬라이더를 조절할 때 운행 화면의 실제 숫자 크기를 예상할 수 있도록 정차 미리보기에도 운행 화면과 같은 자릿수별 확대 규칙을 적용했다. 정차 중에는 설정 메뉴와 GPS 상태 문구를 유지하고, 10km/h 이상에서만 숫자·단위 전용 화면으로 바뀐다. 앱 타입 검사·단위 검사 5개·Vite 빌드와 `git diff --check`가 통과했으며 슬라이더별 미리보기 크기는 토스 Devtools·실기기에서 재확인해야 한다.
- 10km/h 이상 운행 상태에서는 설정 메뉴뿐 아니라 `GPS 참고 속도`, 정확도, 주행 상태 문구도 숨기고 속도 숫자와 `km/h`만 중앙에 크게 표시하도록 변경했다. 한 자리·두 자리·세 자리 속도별 크기를 나눠 화면 밖 잘림을 줄이며 기존 색상·두께·크기 배율·반사·180도 설정은 유지한다. 앱 타입 검사·단위 검사 5개·Vite 빌드와 `git diff --check`가 통과했으며 실제 운행 상태 화면 크기는 토스 Devtools·실기기에서 재확인해야 한다.
- 사용자 제공 iPhone 토스 화면에서 안전 안내 제목과 본문의 한글 단어가 음절 중간에서 줄바꿈되는 것을 확인했다. 안전 안내·종료 안내 카드에 한글 단어 단위 줄바꿈을 적용하고, 긴 연속 문자열은 카드 밖으로 넘치지 않도록 보조 줄바꿈을 유지했다. 앱 타입 검사·단위 검사 5개·Vite 빌드와 `git diff --check`가 통과했으며 실제 iPhone 토스 화면은 새 빌드로 재확인해야 한다.
- HUD PWA의 안전 고지·속도 표시·설정 흐름을 독립 React/Toss 패키지로 옮겼다. PWA 소스에 대한 경계 밖 import는 없다.
- 토스 SDK `Device.subscribeLocation`으로 연속 위치 좌표를 받아 이동 거리와 시간으로 GPS 참고 속도를 추정한다. 좌표 정확도가 50m를 넘거나 시간 간격이 2~30초 밖이거나 속도가 비정상적이면 속도를 표시하지 않는다. 위치 좌표는 서버로 보내지 않는다.
- 10km/h 미만의 설정 영역에 `HUD 사용 종료`를 추가했다. 종료하면 HUD 화면을 벗어나 위치 구독 정리가 실행되고, 종료 화면에서 같은 설정으로 다시 시작하거나 안전 안내를 다시 볼 수 있다. 향후 전면 광고는 이 종료 전환에서 세션당 최대 1회만 검토하며 운영 광고 ID가 없어 현재 광고 호출은 구현하지 않았다.
- 안전 고지 확인 뒤 [토스 공식 권한 요청 API](https://developers-apps-in-toss.toss.im/documentation/sdk/domains-api/permissions/requestpermission)로 위치 권한을 요청하고 허용된 경우에만 [위치 구독 API](https://developers-apps-in-toss.toss.im/documentation/sdk/domains-api/device/device.subscribelocation)를 시작한다. 구독 해제 함수를 화면 정리 때 호출한다(2026-11-04 확인).
- `moduihud`는 아직 콘솔 appName 확인 전 임시값이다. 실제 콘솔 등록값으로 교체하기 전에는 업로드하지 않는다.
- PowerShell 토스 콘솔 업로드 절차를 문서화했다. 앱 폴더에서 `npx ait token add`로 최초 인증하고, 실제 appName·최신 `.ait` 확인과 사용자 명시 승인 뒤 `npx ait deploy`를 실행한다. 문서만 추가했으며 실제 인증·업로드는 수행하지 않았다.
- `pnpm.cmd --filter @mini-apps/hud-toss typecheck`, `test`(5개), `build`를 실행해 통과했다. `pnpm.cmd install --frozen-lockfile --offline`도 새 패키지를 포함한 6개 workspace 대상으로 통과했다. 개발 서버 `http://127.0.0.1:5183/`는 HTTP 200을 반환했다. Devtools 화면 조작과 `.ait` 생성은 아직 미실행이며 `.ait`는 appName 확정 뒤 생성한다.
- 브라우저 Devtools 조작, iPhone/Android 토스 실기기 GPS·권한 거부·정차/이동·화면 회전·반사·차량 거치, 콘솔 업로드·검수·출시는 미검증이다. 운전 중 조작 금지 문구의 법률 검토도 출시 전 필요하다.

## 다음 작업

- 실제 콘솔 appName과 위치 권한 구성을 확인하고 실기기에서 속도·안전 잠금·설정 저장을 검증한다.
