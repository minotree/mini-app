# 모두의 비트 Android 진행표

## WebView 호환성 수정 Release 1.0.1 (2026-12-25)

- 사용자 실기기 검사에서 Xiaomi Mi A1(Android 9, API 28, WebView 101)과 Galaxy A23(Android 14, API 34, WebView 159)가 동일 Debug APK로 각각 10개 항목을 통과했다. 인터벌·칼로리·세부 설정과 도움말, 입력값 변경, 일반·인터벌 운동, 화면 잠금 재생, 한영 전환을 확인했다.
- 실행 위치 `D:\DEV\mini-apps`에서 메트로놈 단위 검사 39개와 타입 검사를 통과했다. 실행 위치 `D:\DEV\mini-apps\apps\workout-metronome-mobile`에서 `pnpm.cmd run build`, `pnpm.cmd exec cap sync android`를 실행했다. 실행 위치 `D:\DEV\mini-apps\apps\workout-metronome-mobile\android`에서 기존 서명 설정으로 `.\gradlew.bat --offline --no-daemon bundleRelease`를 실행했다.
- 이전 AAB는 `artifacts/beat-release-1.0.0-backup-20261225-221127/app-release.aab`에 복사하고 해시를 대조했다. 새 AAB는 동일 인증서로 서명됐으며, bundletool로 `com.minotree.workoutmetronome` 1.0.1(2), targetSdk 36, minSdk 24와 위치·진동 권한 부재를 확인했다. 실기기에서 사용한 Debug APK와 Release AAB의 웹 자산 해시도 일치했다.
- 산출물은 `android/app/build/outputs/bundle/release/app-release.aab`, 3,250,463바이트, SHA-256 `D5008AB340E12089839F7F8409BB2AB10FC017EA695960706542F9B9FB1DBFBA`다.
- 사용자 확인으로 Google Play 내부 테스트에 1.0.1(versionCode 2) 배포를 완료했다. Xiaomi Mi A1(Android 9, WebView 101)에서 내부 테스트 빌드가 정상 동작했다. Galaxy A23(Android 14, WebView 159)의 Release 추가 검증은 사용자 결정으로 생략했다. 정식 출시 제출은 미진행이다.

## 설정 펼침 WebView 호환성 (2026-12-25)

- 호환성 수정 검증용 Debug APK는 `artifacts/beat-webview-compat-debug-20261225-215740/outputs/apk/debug/app-debug.apk`에 별도로 보관했다. 크기 4,304,292바이트, SHA-256 `6176C46604BF59F4D275CECC9EBFEC660B57BEBBDB01C1078FC4D56A8BABE456`이다. 기존 APK 해시를 보존했다.
- 실행 위치 `D:\DEV\mini-apps\apps\workout-metronome-mobile`에서 `pnpm.cmd run build`와 `pnpm.cmd exec cap sync android`를 통과했다. 실행 위치 `D:\DEV\mini-apps\apps\workout-metronome-mobile\android`에서 Gradle `:app:assembleDebug`를 별도 출력 경로로 실행했다. APK 서명·패키지·버전·권한과 웹 자산 해시를 검증했다. ADB에는 Galaxy A23(Android 14, WebView 159.0.8154.107)만 연결돼 있었고 APK는 설치하지 않았다.

- 인터벌과 칼로리 추정 메뉴에서 네이티브 `details`의 `toggle` 이벤트를 본문 표시와 연결했다.
- 웹 빌드를 통과했다. 실행 위치 `D:\DEV\mini-apps`에서 `pnpm.cmd test:browser:metronome`으로 `:has()`와 `display: contents` 미지원 모의 환경의 열기·닫기, 본문 포커스, 도움말 분리 및 기존 운동 흐름을 확인했다. 동일 Debug APK의 두 실기기 결과와 Play 내부 테스트 결과는 위 Release 기록에 정리했다.

## Android 진동 제거 (2026-12-25)

- 진동 설정과 Capacitor Haptics 의존성을 제거했다. 실행 위치 `D:\DEV\mini-apps`에서 타입 검사·웹 빌드·`pnpm.cmd test:browser:metronome`을 통과했다. 기존 진동 설정값과 운동 복구 키를 보존한다.
- 실행 위치 `D:\DEV\mini-apps`에서 `pnpm.cmd --filter @mini-apps/workout-metronome-mobile exec cap sync android`로 Gradle 플러그인 등록을 갱신했다. 실행 위치 `D:\DEV\mini-apps\apps\workout-metronome-mobile\android`에서 Gradle `:app:assembleDebug`를 별도 출력 경로로 실행해 기존 APK 해시를 보존했다.
- Debug 병합 매니페스트와 새 APK에 `android.permission.VIBRATE`가 없고, APK의 DEX와 플러그인 레지스트리에 Haptics가 없음을 확인했다. Galaxy A23 실기기 검증을 완료했다(사용자 확인).

## 표시 언어별 개인정보처리방침 링크 (2026-12-22)

- 공통 다국어 모듈이 결정한 표시 언어로 Android 방침 주소를 선택한다. 로컬 홈페이지의 한국어·영어 경로는 HTTP 200이며, 공개 주소는 한국어 HTTP 200과 영어 HTTP 404다. Android 실기기의 외부 브라우저 전환은 미검증이다.
- 실행 위치 `D:\DEV\mini-apps`에서 Android 웹 빌드·공통 코어 단위 검사·`pnpm.cmd test:browser:metronome`·`git diff --check`를 통과했다. Android 웹에서 수동·시스템 표시 언어에 따른 주소 전환, 새로고침 및 기존 운동 복구를 확인했다.

## 체중 표시 자릿수 (2026-12-22)

- 공통 체중 입력의 한 자리 표시를 적용했다. 단위를 바꿔도 저장한 원본과 칼로리 계산 정밀도를 유지하며, 기존 저장값은 그대로 읽는다.
- 실행 위치 `D:\DEV\mini-apps`에서 타입 검사·웹 빌드·공통 코어 단위 검사·`pnpm.cmd test:browser:metronome`·`git diff --check`를 통과했다. Chrome의 Android 웹 화면에서 한국어·영어, 직접 입력, 단위 전환, 새로고침, 경계값과 칼로리 결과를 확인했다. Android 실기기는 미검증이다.

## 개인정보처리방침 링크 (2026-12-22)

- 펼치기형 안내를 공통 한국어·영어 링크로 교체했다. [Android 공식 방침](https://mnuappstudio.com/privacy/beat/android/)과 홈페이지 canonical URL이 일치했고 공개 주소는 HTTP 200을 반환했다.
- 실행 위치 `D:\DEV\mini-apps`에서 Android 타입 검사·웹 빌드와 공통 코어 단위 검사를 통과했다. Chrome의 Android 웹 화면에서 320·375·390·440px의 링크 배치, 키보드 초점, 터치 영역 및 운동 상태 보존을 확인했다.
- 설치된 Capacitor 소스에서 외부 URL이 Android `ACTION_VIEW`로 전달되는 경로를 확인했다. Android 실기기의 외부 브라우저 전환과 복귀는 미검증이다.
- Android 웹 콘솔 오류·경고와 DevTools Issues는 없었다. 실행 위치 `D:\DEV\mini-apps`에서 `pnpm.cmd test:browser:metronome`과 `git diff --check`를 통과했다. 공개 방침 본문에는 현재 앱에서 제거된 실외 위치·날씨 기능 안내가 남아 있다.

## 설정 화면 접근성 (2026-12-21)

- 인터벌과 칼로리 추정의 도움말을 설정 접기 버튼에서 분리하고 설정 입력에 고유한 `id`와 `name`을 부여했다. Chrome Android 웹 화면에서 접근성 2건과 폼 8건이 0건으로 줄었다. 한국어·영어 키보드 조작과 320·390·900px에서 도움말 배치를 확인했다.
- 실행 위치 `D:\DEV\mini-apps`에서 Android 웹 빌드와 `git diff --check`를 통과했다. 네이티브 패키지 생성과 기기 검증은 이번 작업 범위 밖이다.

## 몸무게 kg/lb 선택 (2026-12-21)

- 칼로리 추정 설정에서 몸무게 단위를 선택한다. 기본값은 kg이고 언어와 별도로 저장한다. 표시값은 저장된 `weightKg`로부터 계산하고 새 입력만 kg으로 변환해 저장한다. 기존 20~300kg 범위와 MET 계산식을 사용한다.
- 실행 위치 `D:\DEV\mini-apps`에서 `pnpm.cmd test:browser:metronome`을 통과했다. Android 웹에서 320px 한국어·영어 화면, 입력 범위, 반복 전환 시 원본값 보존 및 재실행 후 단위 복구를 확인했다.
- 실행 위치 `D:\DEV\mini-apps\apps\workout-metronome-mobile`에서 `pnpm.cmd exec cap copy android`로 최신 웹 자산을 반영했다. 실행 위치 `D:\DEV\mini-apps\apps\workout-metronome-mobile\android`에서 `.\gradlew.bat :app:assembleDebug --offline`을 통과했다. 에뮬레이터·실기기 입력은 미검증이다.

## 글로벌 버전 한국어·영어 지원 (2026-12-21)

- 기기 언어의 한국어 환경에는 한국어, 그 외 환경에는 영어를 표시한다. 설정에서 시스템 기본값·한국어·English를 즉시 선택할 수 있다. 언어는 별도 로컬 키에 저장하며 기존 설정과 운동 복구 데이터를 재사용한다.
- 앱 내 개인정보 안내와 런처 이름에 한국어·영어를 적용했다. 런처 이름은 Android 시스템 언어를 따른다.
- 실행 위치 `D:\DEV\mini-apps`에서 Android 웹 빌드·타입 검사와 `pnpm.cmd test:browser:metronome`을 통과했다. Chrome에서 320px 영어 화면, 언어 자동 감지·수동 변경·재실행, 일시정지된 운동 보존과 이어하기를 확인했다. 실행 위치 `D:\DEV\mini-apps\apps\workout-metronome-mobile\android`에서 `.\gradlew.bat :app:processDebugResources --offline`을 통과했다.
- Android 기기에서 런처 이름과 WebView 표시를 직접 확인하는 작업 및 최종 Release AAB는 후속 단계다.
- 실행 위치 `D:\DEV\mini-apps\apps\workout-metronome-mobile`에서 `pnpm.cmd exec cap copy android`를 실행하고, 실행 위치 `D:\DEV\mini-apps\apps\workout-metronome-mobile\android`에서 `.\gradlew.bat :app:assembleDebug --offline`을 통과했다. 디버그 APK에서 앱 ID, 버전 1.0.0 (1), 기본·한국어 런처 이름을 확인했다.

## 글로벌 버전 기능 간소화 (2026-12-21)

- 액티비티 선택과 MET 계산을 유지하고 운동 환경 토글, GPS 속도, 위치 권한과 구독, 날씨 조회 및 관련 앱 내 안내를 제거했다. 기존 설정·운동 복구 키를 유지한다.
- 실행 위치 `D:\DEV\mini-apps`에서 `pnpm.cmd --filter @mini-apps/workout-metronome-mobile build`, `pnpm.cmd test:browser:metronome` 통과. Android 웹에서 기존 `environment: 'outdoor'` 설정의 복구, BPM·진동 호출·인터벌·완료 화면 및 위치 접근·날씨 API 호출 0건을 확인했다.
- 실행 위치 `D:\DEV\mini-apps\apps\workout-metronome-mobile`에서 `pnpm.cmd exec cap sync android`를 실행했다. 실행 위치 `D:\DEV\mini-apps\apps\workout-metronome-mobile\android`에서 `.\gradlew.bat --offline --no-daemon :app:processReleaseMainManifest`와 `.\gradlew.bat --offline --no-daemon -q :app:dependencies --configuration releaseRuntimeClasspath`를 실행했다. 릴리스 병합 매니페스트와 의존성에서 위치 권한·GPS 기능·Geolocation 모듈이 제거됐고 Haptics가 남았다.
- 새 Android 설치 및 실기기 검증, 최종 Release AAB 생성은 후속 단계다.

## 시스템 바 가독성 수정 (2026-12-21)

- Android Activity 테마의 창 배경을 앱 상단 양쪽 가장자리와 같은 `#1E2840`으로 지정했다. `viewport-fit=contain`, Capacitor의 안전 영역 처리와 시스템 바 아이콘 스타일을 유지했다.
- 실행 위치 `D:\DEV\mini-apps`에서 `pnpm.cmd build:aab:metronome`과 `git diff --check`를 통과했다. 번들 구조, 기존 업로드 인증서 및 버전 `1.0.0 (1)`을 확인했다. 새 AAB SHA-256은 `C4104284AF280A712E62D9F413DFAB8C0E4F8C20846EE28C55759E0DFFA7CD3E`다.
- AAB에서 생성한 테스트 APK를 `emulator-5554`(API 37, 1080×2400)에 덮어 설치했다. 밝은·어두운 시스템 테마 각각에서 앱을 다시 열어 운동 화면을 확인했다. 두 테마에서 상태 표시줄과 제스처 내비게이션 바 배경은 `#1E2840`, 제스처 막대는 `#EDEEF0`이었다. 상태 표시줄의 흰색 아이콘과 제목·설정 버튼 간격을 확인했고, 에뮬레이터 테마는 원래의 밝은 테마로 복원했다. 3버튼 내비게이션 및 Android 실기기는 이번 검증 범위 밖이다.

## 상태 표시줄 겹침 수정 (2026-12-21)

- Android 전용 `index.html`에서 `viewport-fit=contain`을 사용해 Capacitor의 네이티브 여백을 적용했다.
- 실행 위치 `D:\DEV\mini-apps`에서 `pnpm.cmd build:aab:metronome` 및 `git diff --check` 통과. AAB 구조 검사와 HTML 반영을 확인했다. 기존 업로드 인증서, 앱 ID `com.minotree.workoutmetronome`, 버전 `1.0.0 (1)`을 유지했다. 새 AAB SHA-256은 `E4926C0B7DE39E5BC51CD6F8A719AD4D1A41EC2E7C98BDC8FE030269B816E2E2`다.
- 새 AAB에서 생성한 테스트 APK를 `emulator-5554`(API 37, 세로 1080×2400)에 덮어 설치했다. 상단 상태 표시줄 경계 y=63px 아래에 메인 제목(y=89px), 운동 화면 제목(y=107px)과 설정 버튼(y=89px)이 표시됐다. 하단 시작 버튼과 내비게이션 바 사이에 25px 여백이 있었고 설정 본문 스크롤, 시작 버튼 고정, 인터벌 진행, 일시정지, 설정 복귀를 확인했다.
- 같은 에뮬레이터의 밝은 시스템 테마에서 상태 표시줄 배경과 흰색 아이콘의 대비가 낮았다. 이번 변경 범위는 Android 뷰포트 설정이다. Android 실기기 및 Play Console 업로드는 미검증이다.

## Google Play 첫 AAB (2026-12-21)

- Capacitor Android 패키지를 만들고 PWA·토스의 공통 React 화면, BPM·인터벌·운동 타이머·칼로리·운동 복구, Web Audio 및 날씨를 연결했다. 위치 권한·GPS·진동은 네이티브 플러그인에서 처리한다. 설정에 위치·날씨 데이터 처리 안내를 넣었다.
- 신규 Google Play 등록용 앱 ID `com.minotree.workoutmetronome`, 버전 `1.0.0 (1)`, 대상 API 36, 최소 API 24를 사용했다. Android 런처의 밀도별 이미지는 기존 PWA·토스 로고를 System.Drawing으로 변환했다. 원본의 AI 생성 및 상표 검토 상태는 [토스 진행표](../workout-metronome-toss/progress.md)의 2026-11-04 기록을 따른다.
- 2026-12-21 설치본 manifest에서 Capacitor Android·Core·CLI 8.7.1, Geolocation 8.2.6, Haptics 8.0.2의 MIT 라이선스 표기를 확인했다. [Capacitor Android](https://capacitorjs.com/docs/v8/android), [Geolocation](https://capacitorjs.com/docs/v8/apis/geolocation), [Haptics](https://capacitorjs.com/docs/v8/apis/haptics)
- 실행 위치 `D:\DEV\mini-apps`에서 `pnpm.cmd typecheck`, `pnpm.cmd --filter @mini-apps/metronome-core test`, `pnpm.cmd --filter '@mini-apps/workout-metronome-*' --if-present test`를 통과했다. 메트로놈 코어 14개, PWA 10개, 토스 11개 테스트가 통과했다. `pnpm.cmd --filter @mini-apps/workout-metronome-pwa build`로 서비스 워커 생성을 확인했고, `pnpm.cmd --filter @mini-apps/workout-metronome-toss build`도 통과했다.
- 같은 위치에서 `pnpm.cmd dev:metronome:android`로 실행한 모바일 웹 화면을 Chrome에서 열어 운동 시작과 설정 복귀를 검사했다. 최종 AAB에서 테스트 APK를 생성해 Android API 37 에뮬레이터에 설치하고, 앱 시작과 홈에서 운동 화면 전환을 확인했다.
- 같은 위치에서 `pnpm.cmd build:aab:metronome`으로 서명 번들을 생성했다. bundletool 구조 검사, manifest 확인, 업로드 인증서와 번들 491개 항목의 서명 검증, `git diff --check`를 통과했다. 산출물은 `android/app/build/outputs/bundle/release/app-release.aab`이며 SHA-256은 `66CBAB959674971C22E6ECCE8D39DD13A113236D4ECC213ABC75B939403B941C`이다.
- Android 실기기 GPS·진동·화면 잠금 상태의 오디오, 공개 개인정보처리방침 URL 및 데이터 보안 신고, Play Console 등록·업로드·출시는 아직 진행하지 않았다.
