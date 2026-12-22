# 모두의 비트 Android

- 앱 ID는 `com.minotree.workoutmetronome`이다. Google Play 첫 업로드 기준은 `versionCode 1`, `versionName 1.0.0`, 대상 API 36, 최소 API 24다. 후속 Play 업로드에서는 `android/app/build.gradle`의 `versionCode`를 높인다.
- `metronome-core`와 `metronome-ui`의 운동 계산·화면과 웹 오디오·저장·운동 복구를 공유한다. Capacitor는 진동을 담당한다. Android에는 실내·실외 환경 선택, 위치 권한, GPS, 날씨 조회가 없다.
- 홈의 언어 선택 아래에 실제 표시 언어에 맞는 Android 개인정보처리방침 링크를 표시한다. Capacitor는 외부 주소를 Android에 전달해 브라우저를 열고 앱 WebView를 유지한다. [한국어 방침](https://mnuappstudio.com/privacy/beat/android/) · [영어 방침](https://mnuappstudio.com/en/privacy/beat/android/)
- Play 공개 배포 전 공개 개인정보처리방침, 데이터 보안 신고 및 앱 콘텐츠 항목을 출시 버전에 맞춰 준비한다. [Google Play 앱 콘텐츠](https://support.google.com/googleplay/android-developer/answer/9859455)
- SDK 36, JDK 21, 저장소의 Node·pnpm 버전을 사용한다. Gradle Wrapper를 사용하며 Android SDK는 `ANDROID_HOME`으로 찾는다. 공식 기준은 [Capacitor Android](https://capacitorjs.com/docs/v8/android)와 [Play 대상 API 요구사항](https://support.google.com/googleplay/android-developer/answer/11926878)을 따른다.

| Key | Value |
| --- | --- |
| 실행 위치 | `D:\DEV\mini-apps` |
| 개발 서버 | `pnpm.cmd dev:metronome:android` |
| 타입 검사 | `pnpm.cmd --filter @mini-apps/workout-metronome-mobile typecheck` |
| 공유 운동 로직 단위 검사 | `pnpm.cmd --filter @mini-apps/metronome-core test` |
| 웹 빌드 및 동기화 | `pnpm.cmd --filter @mini-apps/workout-metronome-mobile android:sync` |
| 서명 AAB 빌드 | `pnpm.cmd build:aab:metronome` |
| AAB 경로 | `apps/workout-metronome-mobile/android/app/build/outputs/bundle/release/app-release.aab` |

첫 업로드에 사용하는 키는 `.signing/upload.jks`에, 암호는 동일 Windows 사용자 프로필에서만 읽을 수 있는 DPAPI 파일 `.signing/upload-password.dpapi`에 보관한다. 업데이트도 같은 업로드 키로 서명한다. 다른 PC로 옮길 때는 키와 암호를 보안 저장소에 백업하고 복원한다. 키와 암호 파일은 Git에서 제외한다. Google Play App Signing 사용 및 콘솔 업로드는 사용자 승인 후 진행한다. [Android 앱 서명](https://developer.android.com/studio/publish/app-signing)
