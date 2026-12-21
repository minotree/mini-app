# 모두의 비트 Android 진행표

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
