// Classic script: report startup failures even if the module's CDN imports fail.
const sceneStartup = (() => {
  const entry = document.querySelector('script[type="module"]');
  const status = document.getElementById('startup-status');
  const controls = document.querySelectorAll('.controls :disabled');

  function moduleFailed() {
    status.textContent = '장면 모듈을 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 새로고침해 주세요.';
  }

  function initializationFailed() {
    status.textContent = '장면을 시작하지 못했습니다. 브라우저의 WebGL 지원을 확인한 뒤 새로고침해 주세요.';
  }

  entry.addEventListener('error', moduleFailed);
  window.addEventListener('error', initializationFailed);

  return {
    ready() {
      entry.removeEventListener('error', moduleFailed);
      window.removeEventListener('error', initializationFailed);
      status.hidden = true;
      for (const control of controls) control.disabled = false;
    }
  };
})();
