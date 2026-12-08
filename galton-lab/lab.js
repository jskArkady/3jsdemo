import {rows} from './panel.js';

const status = document.getElementById('startup-status');
try {
  await import(rows === 14 ? './board-14.js' : './board.js');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.getElementById('pause').click();
  }
  status.hidden = true;
} catch (error) {
  console.error(error);
  status.textContent = error instanceof TypeError
    ? '장면 모듈을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.'
    : '장면을 시작하지 못했습니다. 브라우저의 WebGL 지원을 확인해 주세요.';
  document.getElementById('run-state').textContent = '시작 실패';
  document.querySelectorAll('.controls button').forEach(button => { button.disabled = true; });
}
