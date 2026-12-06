import { HudApp } from '@mini-apps/hud-ui';
import { platform } from './platform';

export function App() {
  return <HudApp platform={platform} allowFinish previewOnResize locationNotice="위치 정보는 이 기기에서 현재 속도를 표시할 때만 사용하며 서버로 전송하지 않습니다." />;
}
