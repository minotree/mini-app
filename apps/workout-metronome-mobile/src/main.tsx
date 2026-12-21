import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MetronomeApp } from '@mini-apps/metronome-ui';
import '@mini-apps/metronome-ui/styles.css';
import { platform } from './platform';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MetronomeApp platform={platform} settingsFooter={
      <details className="field">
        <summary>개인정보 처리 안내</summary>
        <p>모두의 비트는 위치 권한을 허용한 경우 실외 운동 중 현재 속도를 기기에서 계산합니다. 위치 기록을 저장하지 않습니다.</p>
        <p>날씨 조회를 선택하면 예보를 제공하는 MET Norway에 소수점 둘째 자리로 반올림한 좌표와 접속 IP가 전달됩니다.</p>
        <p>운동 설정, 선택한 몸무게 및 운동 복구 정보는 기기에 저장됩니다. Android 설정에서 위치 권한을 철회하거나 앱 데이터를 삭제할 수 있습니다.</p>
      </details>
    } />
  </StrictMode>,
);
