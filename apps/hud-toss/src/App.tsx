import { HudApp } from '@mini-apps/hud-ui';
import { platform } from './platform';

export function App() {
  return <HudApp platform={platform}
    locationNotice="토스 위치 권한을 요청합니다. 위치 좌표는 이 기기에서 참고 속도를 계산할 때만 사용하며 서버로 전송하지 않습니다."
    allowFinish previewOnResize speedLabel="GPS 참고 속도" waitingMessage="GPS 신호와 이동 속도를 확인하는 중입니다." />;
}
