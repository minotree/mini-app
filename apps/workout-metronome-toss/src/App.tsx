import { Button } from '@toss/tds-mobile';
import { MetronomeApp, type ActionButtonProps } from '@mini-apps/metronome-ui';
import { platform } from './platform';

const TossButton = ({ display, variant, onClick, disabled, children }: ActionButtonProps) =>
  <Button display={display} variant={variant} onClick={onClick} disabled={disabled}>{children}</Button>;

export function App() {
  return <MetronomeApp platform={platform} Button={TossButton}
    backgroundNotice="화면 잠금·앱 전환 시 소리 재생은 기기와 토스 환경에 따라 중단될 수 있습니다." />;
}
