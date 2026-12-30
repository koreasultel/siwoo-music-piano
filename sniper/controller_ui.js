import { RemoteSyncController } from './remote_sync.js';

export function mountPhoneController(initialRoomCode) {
  document.body.classList.add('controller-mode');
  const root = document.getElementById('controllerRoot');
  root.classList.remove('hidden');

  // Hide main 3D game layers to save phone battery & keep 60fps tactile responsiveness
  const mainApp = document.getElementById('gameApp');
  if (mainApp) mainApp.classList.add('hidden');

  root.innerHTML = `
    <div class="ctrl-shell">
      <header class="ctrl-topbar">
        <div class="ctrl-brand">
          <span class="ctrl-dot" id="ctrlStatusDot"></span>
          <div>
            <div class="ctrl-title">SNIPER CONTROLLER</div>
            <div class="ctrl-sub" id="ctrlStatusText">TV 연결 준비 중...</div>
          </div>
        </div>

        <div class="ctrl-telemetry">
          <div class="ctrl-pill"><span>방</span><strong id="ctrlRoomBadge">${initialRoomCode || '----'}</strong></div>
          <div class="ctrl-pill"><span>지연</span><strong id="ctrlLatency">--ms</strong></div>
          <div class="ctrl-pill"><span>점수</span><strong id="ctrlScore">0</strong></div>
          <div class="ctrl-pill"><span>탄약</span><strong id="ctrlAmmo">5/5</strong></div>
          <div class="ctrl-pill"><span>배율</span><strong id="ctrlZoomBadge">1x</strong></div>
        </div>

        <div class="ctrl-remote-bar">
          <button class="ctrl-mini-btn" id="ctrlStagePrev" title="이전 스테이지">◀ 코스</button>
          <button class="ctrl-mini-btn" id="ctrlStageNext" title="다음 스테이지">코스 ▶</button>
          <button class="ctrl-mini-btn primary" id="ctrlStartBtn">▶ 시작/재도전</button>
          <button class="ctrl-mini-btn" id="ctrlHomeBtn">🏠 홈</button>
        </div>
      </header>

      <main class="ctrl-deck">
        <section class="ctrl-left">
          <div class="ctrl-touchpad" id="ctrlTouchpad">
            <div class="ctrl-pad-grid"></div>
            <div class="ctrl-pad-crosshair"></div>
            <div class="ctrl-pad-dot" id="ctrlPadDot"></div>
            <div class="ctrl-pad-stage-pill" id="ctrlStageName">🌲 에메랄드 소나무 숲</div>
            <div class="ctrl-pad-label">
              <div class="ctrl-pad-title">정밀 조준 터치패드</div>
              <div class="ctrl-pad-hint">손가락 드래그로 TV 스코프 이동</div>
            </div>
            <div class="ctrl-hit-toast hidden" id="ctrlHitToast">🎯 HIT!</div>
          </div>

          <div class="ctrl-gyro-bar">
            <button class="ctrl-chip-btn" id="ctrlGyroBtn">📡 자이로 OFF</button>
            <button class="ctrl-chip-btn" id="ctrlZeroBtn">🎯 영점 재설정</button>
            <label class="ctrl-sens-wrap">
              <span>감도 <strong id="ctrlSensVal">1.2x</strong></span>
              <input type="range" id="ctrlSensSlider" min="0.5" max="2.5" step="0.1" value="1.2" />
            </label>
          </div>
        </section>

        <section class="ctrl-right">
          <div class="ctrl-aux-grid">
            <button class="ctrl-action-btn zoom" id="ctrlZoomBtn">
              <span class="ico">🔍</span>
              <span class="lbl">줌 배율</span>
              <span class="sub" id="ctrlZoomBtnSub">1x / 4x / 8x</span>
            </button>
            <button class="ctrl-action-btn breath" id="ctrlBreathBtn">
              <span class="ico">🫁</span>
              <span class="lbl">숨 참기</span>
              <span class="sub">3초 슬로우모션</span>
            </button>
            <button class="ctrl-action-btn reload" id="ctrlReloadBtn">
              <span class="ico">🔄</span>
              <span class="lbl">볼트 장전</span>
              <span class="sub" id="ctrlReloadSub">탄창 5/5</span>
            </button>
            <button class="ctrl-action-btn room" id="ctrlReconnectBtn">
              <span class="ico">📶</span>
              <span class="lbl">방 변경</span>
              <span class="sub" id="ctrlRoomSub">#${initialRoomCode || '입력'}</span>
            </button>
          </div>

          <button class="ctrl-fire-btn" id="ctrlFireBtn">
            <span class="fire-ring"></span>
            <span class="fire-ico">💥</span>
            <span class="fire-main">발 사 (FIRE)</span>
            <span class="fire-sub">방아쇠 · 진동 반동</span>
          </button>
        </section>
      </main>

      <div class="ctrl-room-modal hidden" id="ctrlRoomModal">
        <div class="ctrl-room-card">
          <h3>TV 4자리 방 번호 입력</h3>
          <input type="tel" maxlength="4" id="ctrlRoomInput" placeholder="예: 4821" value="${initialRoomCode || ''}" />
          <div class="ctrl-room-actions">
            <button class="ctrl-mini-btn" id="ctrlRoomCancel">닫기</button>
            <button class="ctrl-mini-btn primary" id="ctrlRoomJoin">TV 연결</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const elDot = document.getElementById('ctrlStatusDot');
  const elStatus = document.getElementById('ctrlStatusText');
  const elRoomBadge = document.getElementById('ctrlRoomBadge');
  const elRoomSub = document.getElementById('ctrlRoomSub');
  const elLatency = document.getElementById('ctrlLatency');
  const elStage = document.getElementById('ctrlStageName');
  const elScore = document.getElementById('ctrlScore');
  const elAmmo = document.getElementById('ctrlAmmo');
  const elZoomBadge = document.getElementById('ctrlZoomBadge');
  const elZoomSub = document.getElementById('ctrlZoomBtnSub');
  const elReloadSub = document.getElementById('ctrlReloadSub');
  const elPad = document.getElementById('ctrlTouchpad');
  const elPadDot = document.getElementById('ctrlPadDot');
  const elHitToast = document.getElementById('ctrlHitToast');
  const elGyroBtn = document.getElementById('ctrlGyroBtn');
  const elZeroBtn = document.getElementById('ctrlZeroBtn');
  const elSensSlider = document.getElementById('ctrlSensSlider');
  const elSensVal = document.getElementById('ctrlSensVal');
  const elFireBtn = document.getElementById('ctrlFireBtn');
  const elZoomBtn = document.getElementById('ctrlZoomBtn');
  const elBreathBtn = document.getElementById('ctrlBreathBtn');
  const elReloadBtn = document.getElementById('ctrlReloadBtn');
  const elRoomModal = document.getElementById('ctrlRoomModal');
  const elRoomInput = document.getElementById('ctrlRoomInput');

  let sensitivity = 1.2;
  let gyroEnabled = false;
  let gyroZero = null;
  let lastGyro = null;
  let breathHolding = false;
  let toastTimer = null;

  const vibrate = (pattern) => {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (_) {}
  };

  const sync = new RemoteSyncController({
    onStatus: ({ text, connected, roomCode }) => {
      elStatus.textContent = text;
      elDot.classList.toggle('connected', !!connected);
      if (roomCode) {
        elRoomBadge.textContent = roomCode;
        elRoomSub.textContent = '#' + roomCode;
      }
    },
    onLatency: (ms) => {
      elLatency.textContent = `${ms}ms`;
    },
    onState: (state) => {
      if (state.type === 'hud') {
        if (state.stageName) elStage.textContent = state.stageName;
        if (typeof state.score === 'number') elScore.textContent = state.score.toLocaleString();
        if (typeof state.ammo === 'number') {
          const txt = `${state.ammo}/${state.magSize || 5}`;
          elAmmo.textContent = txt;
          elReloadSub.textContent = state.reloading ? '장전 중...' : `탄창 ${txt}`;
        }
        if (typeof state.zoom === 'number') {
          elZoomBadge.textContent = `${state.zoom}x`;
          elZoomSub.textContent = `현재 ${state.zoom}x`;
        }
      } else if (state.type === 'hit') {
        vibrate(state.isCrit ? [50, 30, 120] : [40]);
        elHitToast.textContent = state.isCrit
          ? `✨ CRITICAL! ${state.speciesName} +${state.points}`
          : `🎯 HIT! ${state.speciesName} +${state.points}`;
        elHitToast.classList.remove('hidden');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => elHitToast.classList.add('hidden'), 1400);
      }
    }
  });

  if (initialRoomCode && initialRoomCode.length === 4) {
    sync.connect(initialRoomCode);
  } else {
    elRoomModal.classList.remove('hidden');
  }

  // Touchpad / Pointer drag precision aim
  let activePointerId = null;
  let lastX = 0;
  let lastY = 0;

  const updateDot = (clientX, clientY) => {
    const rect = elPad.getBoundingClientRect();
    const rx = Math.max(8, Math.min(rect.width - 8, clientX - rect.left));
    const ry = Math.max(8, Math.min(rect.height - 8, clientY - rect.top));
    elPadDot.style.left = `${rx}px`;
    elPadDot.style.top = `${ry}px`;
    elPadDot.classList.add('active');
  };

  elPad.addEventListener('pointerdown', (e) => {
    activePointerId = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    try {
      elPad.setPointerCapture(e.pointerId);
    } catch (_) {}
    updateDot(e.clientX, e.clientY);
  });

  elPad.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activePointerId) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    updateDot(e.clientX, e.clientY);
    if (Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2) {
      sync.send({
        type: 'aim',
        dx: dx * 0.0042 * sensitivity,
        dy: dy * 0.0042 * sensitivity
      });
    }
  });

  const endDrag = (e) => {
    if (e.pointerId !== activePointerId) return;
    activePointerId = null;
    elPadDot.classList.remove('active');
  };
  elPad.addEventListener('pointerup', endDrag);
  elPad.addEventListener('pointercancel', endDrag);

  // Gyroscope aim (iOS permission + Android direct)
  const onDeviceOrientation = (ev) => {
    if (!gyroEnabled) return;
    const alpha = ev.alpha ?? 0;
    const beta = ev.beta ?? 0;
    const gamma = ev.gamma ?? 0;
    if (!gyroZero) {
      gyroZero = { alpha, beta, gamma };
      lastGyro = { alpha, beta, gamma };
      return;
    }
    let dAlpha = alpha - lastGyro.alpha;
    if (dAlpha > 180) dAlpha -= 360;
    if (dAlpha < -180) dAlpha += 360;
    const dBeta = beta - lastGyro.beta;
    lastGyro = { alpha, beta, gamma };
    // Landscape phone tilt: alpha -> yaw, beta/gamma -> pitch
    const isLandscape = window.innerWidth > window.innerHeight;
    const dx = -dAlpha * 0.015 * sensitivity;
    const dy = -(isLandscape ? (gamma - (gyroZero.gamma || 0)) * 0.0008 + dBeta * 0.012 : dBeta * 0.014) * sensitivity;
    if (Math.abs(dx) > 0.0005 || Math.abs(dy) > 0.0005) {
      sync.send({ type: 'aim', dx, dy });
    }
  };
  window.addEventListener('deviceorientation', onDeviceOrientation);

  elGyroBtn.addEventListener('click', async () => {
    if (!gyroEnabled) {
      try {
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
          const perm = await DeviceOrientationEvent.requestPermission();
          if (perm !== 'granted') {
            elStatus.textContent = '자이로 권한이 거부되었습니다 (터치패드 사용 가능)';
            return;
          }
        }
      } catch (_) {}
      gyroEnabled = true;
      gyroZero = null;
      elGyroBtn.textContent = '📡 자이로 ON';
      elGyroBtn.classList.add('active');
      vibrate(25);
    } else {
      gyroEnabled = false;
      elGyroBtn.textContent = '📡 자이로 OFF';
      elGyroBtn.classList.remove('active');
    }
  });

  elZeroBtn.addEventListener('click', () => {
    gyroZero = null;
    lastGyro = null;
    vibrate(20);
    sync.send({ type: 'recenter' });
  });

  elSensSlider.addEventListener('input', () => {
    sensitivity = parseFloat(elSensSlider.value) || 1.2;
    elSensVal.textContent = `${sensitivity.toFixed(1)}x`;
  });

  // Tactile buttons
  elFireBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    elFireBtn.classList.add('pressed');
    vibrate([45, 25, 90]);
    sync.send({ type: 'fire' });
    setTimeout(() => elFireBtn.classList.remove('pressed'), 160);
  });

  elZoomBtn.addEventListener('click', () => {
    vibrate(20);
    sync.send({ type: 'zoom' });
  });

  const setBreath = (on) => {
    if (breathHolding === on) return;
    breathHolding = on;
    elBreathBtn.classList.toggle('active', on);
    if (on) vibrate(18);
    sync.send({ type: 'breath', active: on });
  };
  elBreathBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    setBreath(true);
  });
  elBreathBtn.addEventListener('pointerup', () => setBreath(false));
  elBreathBtn.addEventListener('pointerleave', () => setBreath(false));
  elBreathBtn.addEventListener('pointercancel', () => setBreath(false));

  elReloadBtn.addEventListener('click', () => {
    vibrate([25, 40, 25]);
    sync.send({ type: 'reload' });
  });

  // TV Remote navigation controls
  document.getElementById('ctrlStagePrev').addEventListener('click', () => {
    vibrate(15);
    sync.send({ type: 'stage_delta', delta: -1 });
  });
  document.getElementById('ctrlStageNext').addEventListener('click', () => {
    vibrate(15);
    sync.send({ type: 'stage_delta', delta: 1 });
  });
  document.getElementById('ctrlStartBtn').addEventListener('click', () => {
    vibrate(30);
    sync.send({ type: 'start_or_restart' });
  });
  document.getElementById('ctrlHomeBtn').addEventListener('click', () => {
    vibrate(15);
    sync.send({ type: 'go_home' });
  });

  // Room switch modal
  document.getElementById('ctrlReconnectBtn').addEventListener('click', () => {
    elRoomModal.classList.remove('hidden');
    elRoomInput.focus();
  });
  document.getElementById('ctrlRoomCancel').addEventListener('click', () => {
    elRoomModal.classList.add('hidden');
  });
  document.getElementById('ctrlRoomJoin').addEventListener('click', () => {
    const code = elRoomInput.value.replace(/\D/g, '').slice(0, 4);
    if (code.length === 4) {
      elRoomModal.classList.add('hidden');
      sync.connect(code);
    }
  });

  // Expose testing hook for automated E2E controller validation
  window.SIWOO_CONTROLLER = {
    sync,
    sendAim: (dx, dy) => sync.send({ type: 'aim', dx, dy }),
    sendZoom: () => sync.send({ type: 'zoom' }),
    sendFire: () => sync.send({ type: 'fire' }),
    sendBreath: (active) => sync.send({ type: 'breath', active }),
    sendReload: () => sync.send({ type: 'reload' }),
    sendStart: () => sync.send({ type: 'start_or_restart' }),
    isConnected: () => sync.connected
  };

  return sync;
}
