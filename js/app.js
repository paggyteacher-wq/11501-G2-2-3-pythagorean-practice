/**
 * 《畢氏幾何工坊：直角三角形密碼》主控制引擎
 * 負責：流程狀態機、智慧錯答診斷、計時器、彩帶慶祝、教師儀表板與 CSV/列印報表匯出
 */

let currentStage = 'intro'; // 'intro' | 'stage1' | 'stage2' | 'boss' | 'summary'
let questionIndex = 0;
let hypotenuseSelected = false;
let hypWrongStreak = 0;
let hintLevel = 0; // 0: 隱藏, 1: 第一層觀念提示, 2: 第二層列式提示
let isSubmitting = false;

let timeLeftSeconds = 28 * 60;
let timerPaused = false;
let timerInterval = null;

// 序幕狀態
let introScene = 1;
let introAutoTimer = null;
let introTilesMerged = false;

const STORAGE_KEY = 'pythagorean_workshop_prod_v1';

const stats = {
  studentName: '',
  solvedIds: {},
  remedialCount: 0,
  hintCount: 0,
  mythA: 0,
  mythB: 0,
  mythC: 0,
  bossUnlocked: false,
  stageSeconds: { intro: 0, stage1: 0, stage2: 0, boss: 0 },
  logs: [] // { time, qId, title, input, outcome }
};

/* ==================== 儲存與還原 ==================== */
function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      timeLeftSeconds,
      stats
    }));
  } catch (e) {}
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (data && data.stats) {
      Object.assign(stats, data.stats);
      if (typeof data.timeLeftSeconds === 'number' && data.timeLeftSeconds > 0) {
        timeLeftSeconds = data.timeLeftSeconds;
      }
      const nameInput = document.getElementById('student-name-input');
      if (nameInput && stats.studentName) nameInput.value = stats.studentName;
    }
  } catch (e) {}
}

function resetAllProgress() {
  if (!confirm('確定要清除所有作答紀錄與計時器，重新開始嗎？')) return;
  try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
  stats.studentName = '';
  stats.solvedIds = {};
  stats.remedialCount = 0;
  stats.hintCount = 0;
  stats.mythA = 0;
  stats.mythB = 0;
  stats.mythC = 0;
  stats.bossUnlocked = false;
  stats.stageSeconds = { intro: 0, stage1: 0, stage2: 0, boss: 0 };
  stats.logs = [];
  timeLeftSeconds = 28 * 60;
  const nameInput = document.getElementById('student-name-input');
  if (nameInput) nameInput.value = '';
  updateTimerDisplay();
  toggleTeacherModal(false);
  jumpStage('intro');
}

/* ==================== 計時器與音效控制 ==================== */
function formatSec(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function updateTimerDisplay() {
  const el = document.getElementById('timer-display');
  el.textContent = formatSec(timeLeftSeconds);
  el.classList.toggle('urgent', timeLeftSeconds < 180);
}

function startGlobalTimer() {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    if (timerPaused) return;
    if (timeLeftSeconds > 0) {
      timeLeftSeconds--;
      updateTimerDisplay();
    }
    if (stats.stageSeconds[currentStage] !== undefined) {
      stats.stageSeconds[currentStage]++;
    }
  }, 1000);
}

function toggleTimerPause() {
  timerPaused = !timerPaused;
  document.getElementById('timer-icon').textContent = timerPaused ? '⏸' : '⏱';
  SoundFX.click();
}

function toggleSoundMute() {
  const muted = SoundFX.toggleMute();
  document.getElementById('sound-toggle-btn').textContent = muted ? '🔇' : '🔊';
  if (!muted) SoundFX.click();
}

/* ==================== 序幕歷史微動畫 ==================== */
const INTRO_CAPTIONS = {
  1: {
    ind: '第 1 / 3 幕：古埃及 3-4-5 結繩術',
    text: '「4000 年前，古埃及測量師用打了 12 個等距繩結的繩子，拉出 3-4-5 三角形，精準定出農地的 90° 直角！」',
    pct: 33
  },
  2: {
    ind: '第 2 / 3 幕：畢達哥拉斯地磚與《周髀算經》',
    text: '「點擊『驗證面積流動』，親眼見證兩股正方形（9 格 + 16 格）如何剛好填滿斜邊正方形（25 格）！」',
    pct: 68
  },
  3: {
    ind: '第 3 / 3 幕：幾何工坊任務啟動',
    text: '「輸入班級座號（選填）後即可開始挑戰：8 題基礎偵測 → 6 題空間闖關 → 3 題隱藏 BOSS！」',
    pct: 100
  }
};

function renderIntroTileDemo() {
  const wrap = document.getElementById('intro-tile-demo');
  if (!wrap) return;
  const merged = introTilesMerged;
  // 繪製 5x5 斜邊格子，點擊後 9 藍格 + 16 綠格填滿 25 格
  let cells = '';
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const idx = r * 5 + c;
      const fill = merged ? (idx < 9 ? '#38bdf8' : '#34d399') : 'rgba(251,191,36,0.18)';
      const stroke = merged ? '#0f172a' : '#fbbf24';
      cells += `<rect x="${155 + c * 22}" y="${28 + r * 22}" width="20" height="20" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="1.2" style="transition: fill 0.45s ease ${idx * 18}ms;" />`;
    }
  }
  wrap.innerHTML = `
    <svg viewBox="0 0 300 225" style="width:100%;max-width:310px;margin:0 auto;">
      <!-- a² (3x3 = 9 格) -->
      <rect x="28" y="45" width="54" height="54" rx="5" fill="#38bdf8" opacity="${merged ? 0.35 : 0.95}" stroke="#e0f2fe" stroke-width="2" />
      <text x="55" y="77" text-anchor="middle" fill="#0f172a" font-weight="bold" font-size="13">a² = 9</text>
      <!-- + 號 -->
      <text x="55" y="120" text-anchor="middle" fill="#fcd34d" font-weight="bold" font-size="16">＋</text>
      <!-- b² (4x4 = 16 格) -->
      <rect x="20" y="130" width="70" height="70" rx="5" fill="#34d399" opacity="${merged ? 0.35 : 0.95}" stroke="#d1fae5" stroke-width="2" />
      <text x="55" y="170" text-anchor="middle" fill="#0f172a" font-weight="bold" font-size="13">b² = 16</text>
      <!-- 箭頭 -->
      <text x="122" y="118" text-anchor="middle" fill="#fbbf24" font-weight="bold" font-size="22">${merged ? '＝' : '➔'}</text>
      <!-- c² (5x5 = 25 格) -->
      ${cells}
      <text x="210" y="162" text-anchor="middle" fill="#fde68a" font-weight="bold" font-size="14">c² = 25 格</text>
      <text x="210" y="182" text-anchor="middle" fill="#94a3b8" font-size="11.5">${merged ? '9 藍格 + 16 綠格 = 25 格！' : '點擊下方按鈕填滿斜邊正方形'}</text>
    </svg>
    <button class="btn btn-amber" style="margin-top:6px;padding:7px 14px;font-size:12.5px;" onclick="toggleIntroTileMerge()">
      ${merged ? '↺ 還原面積塊' : '▶ 播放面積流動驗證 (9 + 16 = 25)'}
    </button>
  `;
}

function toggleIntroTileMerge() {
  introTilesMerged = !introTilesMerged;
  SoundFX.hypOk();
  renderIntroTileDemo();
}

function showIntroScene(num, autoAdvance = true) {
  if (introAutoTimer) clearTimeout(introAutoTimer);
  introScene = Math.max(1, Math.min(3, num));
  [1, 2, 3].forEach(i => {
    document.getElementById(`scene-${i}`).classList.toggle('hidden', i !== introScene);
  });
  if (introScene === 2) renderIntroTileDemo();

  const info = INTRO_CAPTIONS[introScene];
  document.getElementById('intro-scene-indicator').textContent = info.ind;
  document.getElementById('intro-caption').textContent = info.text;
  document.getElementById('intro-progress-bar').style.width = `${info.pct}%`;

  if (autoAdvance && introScene < 3) {
    introAutoTimer = setTimeout(() => {
      if (currentStage === 'intro') showIntroScene(introScene + 1, true);
    }, 14000);
  }
}

function stepIntro(delta) {
  SoundFX.click();
  showIntroScene(introScene + delta, false);
}

function restartIntro() {
  SoundFX.click();
  introTilesMerged = false;
  showIntroScene(1, true);
}

function saveStudentName() {
  const el = document.getElementById('student-name-input');
  if (el) {
    stats.studentName = el.value.trim();
    saveProgress();
  }
}

/* ==================== 階段切換 ==================== */
function updateNavBadges(stage) {
  const order = ['intro', 'stage1', 'stage2', 'boss'];
  const idx = order.indexOf(stage);
  order.forEach((s, i) => {
    const el = document.getElementById(`nav-badge-${s}`);
    if (!el) return;
    el.classList.toggle('active', s === stage);
    el.classList.toggle('done', idx > i);
  });
}

function jumpStage(stage) {
  toggleTeacherModal(false);
  if (introAutoTimer) clearTimeout(introAutoTimer);
  if (stage === 'intro') {
    currentStage = 'intro';
    document.getElementById('view-intro').classList.remove('hidden');
    document.getElementById('view-workspace').classList.add('hidden');
    document.getElementById('view-summary').classList.add('hidden');
    document.getElementById('header-subtitle').textContent = '序幕：跨越千年的直角密碼';
    updateNavBadges('intro');
    showIntroScene(1, false);
  } else if (stage === 'stage1') {
    startStage1();
  } else if (stage === 'stage2') {
    startStage2();
  } else if (stage === 'boss') {
    startBossStage();
  }
}

function enterWorkspace(stage, subtitle) {
  saveStudentName();
  if (introAutoTimer) clearTimeout(introAutoTimer);
  currentStage = stage;
  questionIndex = 0;
  document.getElementById('view-intro').classList.add('hidden');
  document.getElementById('view-summary').classList.add('hidden');
  document.getElementById('view-workspace').classList.remove('hidden');
  document.getElementById('header-subtitle').textContent = subtitle;
  updateNavBadges(stage);
  renderCurrentQuestion();
  saveProgress();
}

function startStage1() { SoundFX.click(); enterWorkspace('stage1', '第一階段：基礎暖身與斜邊偵測'); }
function startStage2() { SoundFX.click(); enterWorkspace('stage2', '第二階段：空間與座標大挑戰'); }
function startBossStage() { SoundFX.click(); enterWorkspace('boss', '隱藏關卡：歐幾里得終極試煉'); }

function getActiveList() {
  if (currentStage === 'stage1') return STAGE1_QUESTIONS;
  if (currentStage === 'stage2') return STAGE2_QUESTIONS;
  return BOSS_QUESTIONS;
}

/* ==================== 題目渲染與漸進提示 ==================== */
function renderCurrentQuestion() {
  const list = getActiveList();
  const q = list[questionIndex];
  isSubmitting = false;
  hypWrongStreak = 0;
  hintLevel = 0;
  SVGRenderer.resetForQuestion();

  document.getElementById('submit-btn').disabled = false;
  document.getElementById('answer-input').value = '';
  document.getElementById('answer-unit').textContent = q.unit || '';
  document.getElementById('feedback-banner').classList.add('hidden');

  const hintBox = document.getElementById('hint-box');
  hintBox.classList.add('hidden');
  hintBox.innerHTML = '';
  document.getElementById('hint-toggle-btn').textContent = '💡 提示 1（觀念方向）';

  const pill = document.getElementById('stage-pill');
  if (currentStage === 'stage1') {
    pill.className = 'badge badge-indigo';
    pill.textContent = '第一階段：基礎暖身';
  } else if (currentStage === 'stage2') {
    pill.className = 'badge badge-emerald';
    pill.textContent = '第二階段：空間闖關';
  } else {
    pill.className = 'badge badge-boss';
    pill.textContent = '⚔️ 隱藏關卡：BOSS 試煉';
  }

  document.getElementById('question-counter').textContent = `第 ${questionIndex + 1} / ${list.length} 題`;
  document.getElementById('question-title').textContent = q.title;
  document.getElementById('question-desc').textContent = q.desc;

  const pct = Math.round((questionIndex / list.length) * 100);
  document.getElementById('stage-progress-text').textContent = `${pct}%`;
  document.getElementById('stage-progress-bar').style.width = `${pct}%`;

  const stepBadge = document.getElementById('stage1-step-badge');
  if (currentStage === 'stage1' && q.svgType === 'right-triangle') {
    hypotenuseSelected = false;
    stepBadge.classList.remove('hidden');
    stepBadge.className = 'badge badge-amber';
    stepBadge.textContent = '步驟 1：請在圖上點擊「斜邊」';
  } else {
    hypotenuseSelected = true;
    stepBadge.classList.add('hidden');
  }

  rerenderCurrentSVG();
}

function rerenderCurrentSVG() {
  const q = getActiveList()[questionIndex];
  if (q) SVGRenderer.render(q, { hypotenuseSelected });
}
window.rerenderCurrentSVG = rerenderCurrentSVG;

function nextHint() {
  const q = getActiveList()[questionIndex];
  const box = document.getElementById('hint-box');
  const btn = document.getElementById('hint-toggle-btn');
  SoundFX.click();

  if (hintLevel === 0) {
    hintLevel = 1;
    stats.hintCount++;
    box.innerHTML = `<div>💡 <strong>提示 1：</strong>${q.hints[0]}</div>`;
    box.classList.remove('hidden');
    btn.textContent = '💡 再看提示 2（列式方向）';
  } else if (hintLevel === 1) {
    hintLevel = 2;
    stats.hintCount++;
    box.innerHTML = `
      <div>💡 <strong>提示 1：</strong>${q.hints[0]}</div>
      <div style="margin-top:6px;padding-top:6px;border-top:1px dashed #fcd34d;">🧩 <strong>提示 2：</strong>${q.hints[1]}</div>
    `;
    btn.textContent = '收合提示';
  } else {
    hintLevel = 0;
    box.classList.add('hidden');
    btn.textContent = '💡 提示 1（觀念方向）';
  }
  saveProgress();
}

/* ==================== 第一階段斜邊偵測 ==================== */
function handleSideClick(type) {
  if (currentStage !== 'stage1') return;
  const badge = document.getElementById('stage1-step-badge');
  const q = getActiveList()[questionIndex];

  if (type === 'hyp') {
    hypotenuseSelected = true;
    hypWrongStreak = 0;
    SoundFX.hypOk();
    rerenderCurrentSVG();
    badge.className = 'badge badge-emerald';
    badge.textContent = '✓ 斜邊確認！步驟 2：請在右側計算數值';
  } else {
    stats.mythB++;
    hypWrongStreak++;
    SoundFX.hypWrong();
    logAttempt(q, '點擊到股', '迷思 B：找錯斜邊');
    badge.className = 'badge badge-rose';
    badge.textContent = '✗ 這條是「股」喔！找 90° 直角正對面的邊';

    // 連續點錯 2 次自動開啟「旋轉羅盤＋直角雷射」迷思急救站 B
    if (hypWrongStreak >= 2) {
      hypWrongStreak = 0;
      stats.remedialCount++;
      RemedialLab.open('B');
    }
    saveProgress();
  }
}

/* ==================== 虛擬鍵盤與輸入正規化 ==================== */
function appendKey(ch) {
  SoundFX.click();
  const input = document.getElementById('answer-input');
  input.value += ch;
  input.focus();
}
function backspaceKey() {
  SoundFX.click();
  const input = document.getElementById('answer-input');
  input.value = input.value.slice(0, -1);
  input.focus();
}
function clearInput() {
  const input = document.getElementById('answer-input');
  input.value = '';
  input.focus();
}

function normalizeInput(str) {
  return str
    .replace(/[０-９．／＊]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/\s+/g, '')
    .replace(/PI|Pi|pI/g, 'pi')
    .replace(/×/g, '*');
}

function logAttempt(q, input, outcome) {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  stats.logs.push({
    time: `${hh}:${mm}:${ss}`,
    qId: q.id,
    title: q.title,
    input,
    outcome
  });
}

/* ==================== 答案送出與智慧錯答診斷 ==================== */
function submitAnswer() {
  if (isSubmitting) return;
  const q = getActiveList()[questionIndex];
  const raw = normalizeInput(document.getElementById('answer-input').value);
  const fb = document.getElementById('feedback-banner');

  if (!raw) {
    fb.className = 'feedback warn';
    fb.textContent = '請先輸入計算結果再送出喔！';
    fb.classList.remove('hidden');
    return;
  }

  if (currentStage === 'stage1' && !hypotenuseSelected) {
    fb.className = 'feedback warn';
    fb.textContent = '請先在左側三角形上點擊「斜邊」確認位置！';
    fb.classList.remove('hidden');
    return;
  }

  // 1. 正確答案
  if (q.answers.includes(raw)) {
    isSubmitting = true;
    document.getElementById('submit-btn').disabled = true;
    stats.solvedIds[q.id] = true;
    logAttempt(q, raw, '✓ 答對');
    saveProgress();
    SoundFX.correct();

    fb.className = 'feedback ok';
    fb.textContent = `🎉 完全正確！（解析：${q.solution}）`;
    fb.classList.remove('hidden');

    setTimeout(() => advanceQuestion(), 1250);
    return;
  }

  // 2. 常見半途正確值溫馨提醒
  if (q.nearMiss && q.nearMiss[raw]) {
    SoundFX.hypWrong();
    logAttempt(q, raw, '半途答案提醒');
    saveProgress();
    fb.className = 'feedback warn';
    fb.textContent = `💡 ${q.nearMiss[raw]}`;
    fb.classList.remove('hidden');
    return;
  }

  // 3. 智慧觸發對應迷思急救站
  stats.remedialCount++;
  if (q.unsimplified && q.unsimplified.includes(raw)) {
    stats.mythC++;
    logAttempt(q, raw, '迷思 C：根式未化簡');
    RemedialLab.open('C', `你算出的 ${raw} 數值正確，但還要化為最簡根式（或提出平方數開出整數）喔！用下方轉盤練習一下：`);
  } else if (q.forgotSqrt && q.forgotSqrt.includes(raw)) {
    stats.mythC++;
    logAttempt(q, raw, '迷思 C：忘記開根號');
    RemedialLab.open('C', `${raw} 是正方形的「面積（邊長的平方）」，別忘了加上根號 √ 才是邊長！`);
  } else if (q.wrongAdd && q.wrongAdd.includes(raw)) {
    stats.mythA++;
    logAttempt(q, raw, '迷思 A：求股誤用加法');
    RemedialLab.open('A', '偵測到你把兩邊平方「相加」了！這題已知斜邊求股長，請先用下方面積塊體驗「減法驗證」！');
  } else {
    if (q.mythType === 'A') {
      stats.mythA++;
      logAttempt(q, raw, '迷思 A：求股減法概念');
    } else if (q.mythType === 'B') {
      stats.mythB++;
      logAttempt(q, raw, '迷思 B：斜邊定位');
    } else {
      stats.mythC++;
      logAttempt(q, raw, '迷思 C：根式計算');
    }
    RemedialLab.open(q.mythType);
  }
  saveProgress();
}

function closeRemedialModal() {
  document.getElementById('remedial-modal').classList.add('hidden');
  SoundFX.click();
  clearInput();
}

function advanceQuestion() {
  const list = getActiveList();
  if (questionIndex + 1 < list.length) {
    questionIndex++;
    renderCurrentQuestion();
  } else {
    showStageComplete();
  }
}

/* ==================== 階段過關與彩帶慶祝 ==================== */
function showStageComplete() {
  document.getElementById('view-workspace').classList.add('hidden');
  const sumView = document.getElementById('view-summary');
  const icon = document.getElementById('summary-icon');
  const title = document.getElementById('summary-title');
  const sub = document.getElementById('summary-subtitle');
  const actions = document.getElementById('summary-actions');
  sumView.classList.remove('hidden');

  SoundFX.stageClear();
  launchConfetti();

  if (currentStage === 'stage1') {
    icon.textContent = '🎯';
    title.textContent = '第一階段過關：斜邊偵測大師！';
    sub.textContent = '你已熟練直角三角形的斜邊辨識與最簡根式運算，接下來進入第二階段《空間與座標大挑戰》！';
    actions.innerHTML = `<button class="btn btn-primary" style="padding:13px 28px;font-size:16px;" onclick="startStage2()">進入第二階段闖關 →</button>`;
  } else if (currentStage === 'stage2') {
    stats.bossUnlocked = true;
    saveProgress();
    icon.textContent = '⚡';
    title.textContent = '第二階段全破！金色 BOSS 傳送門已開啟！';
    sub.textContent = '太強了！你已通過所有基礎與空間應用關卡，解鎖隱藏高階關卡《歐幾里得終極試煉》！';
    actions.innerHTML = `<button class="btn btn-amber animate-glow" style="padding:14px 30px;font-size:16.5px;" onclick="startBossStage()">⚔️ 挑戰 BOSS 隱藏關卡</button>`;
  } else {
    icon.textContent = '👑';
    const who = stats.studentName ? `${stats.studentName}，` : '';
    title.textContent = '傳奇誕生：畢氏幾何宗師！';
    const solvedCount = Object.keys(stats.solvedIds).length;
    sub.textContent = `${who}恭喜你完成 ${solvedCount} / 17 道幾何試煉！總計觸發 ${stats.remedialCount} 次迷思急救站，成功征服畢氏定理！`;
    actions.innerHTML = `
      <button class="btn btn-primary" style="padding:12px 24px;" onclick="toggleTeacherModal(true)">📊 檢視學習診斷報表</button>
      <button class="btn btn-emerald" style="padding:12px 24px;" onclick="exportCSVReport()">⬇ 下載 CSV 學習紀錄</button>
      <button class="btn btn-soft" style="padding:12px 20px;" onclick="jumpStage('intro')">回到首頁</button>
    `;
  }
}

function launchConfetti() {
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colors = ['#f59e0b', '#4f46e5', '#10b981', '#ef4444', '#38bdf8', '#a855f7'];
  const pieces = Array.from({ length: 85 }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * 140,
    w: 7 + Math.random() * 6,
    h: 5 + Math.random() * 5,
    vx: (Math.random() - 0.5) * 4,
    vy: 2.5 + Math.random() * 4,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.2,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));

  let frame = 0;
  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    frame++;
    if (frame < 110) {
      requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  tick();
}

/* ==================== 教師儀表板與報表匯出 ==================== */
function toggleTeacherModal(show) {
  const modal = document.getElementById('teacher-modal');
  if (show) {
    const solvedCount = Object.keys(stats.solvedIds).length;
    document.getElementById('stat-student').textContent = stats.studentName || '未填寫';
    document.getElementById('stat-solved').textContent = `${solvedCount} / 17`;
    document.getElementById('stat-remedial').textContent = `${stats.remedialCount} 次`;
    document.getElementById('stat-boss').textContent = stats.bossUnlocked ? '已解鎖 ✓' : '尚未解鎖';

    const totalMyth = Math.max(1, stats.mythA + stats.mythB + stats.mythC);
    document.getElementById('stat-myth-a').textContent = `${stats.mythA} 次`;
    document.getElementById('bar-myth-a').style.width = `${(stats.mythA / totalMyth) * 100}%`;
    document.getElementById('stat-myth-b').textContent = `${stats.mythB} 次`;
    document.getElementById('bar-myth-b').style.width = `${(stats.mythB / totalMyth) * 100}%`;
    document.getElementById('stat-myth-c').textContent = `${stats.mythC} 次`;
    document.getElementById('bar-myth-c').style.width = `${(stats.mythC / totalMyth) * 100}%`;

    const t = stats.stageSeconds;
    document.getElementById('stat-times').innerHTML = `
      <strong>⏱ 各階段耗時：</strong>
      序幕 ${formatSec(t.intro)} ｜ 第一階段 ${formatSec(t.stage1)} ｜ 第二階段 ${formatSec(t.stage2)} ｜ BOSS ${formatSec(t.boss)}
      　｜　<strong>💡 提示使用：</strong>${stats.hintCount} 次
    `;

    const tbody = document.getElementById('attempt-log-body');
    if (stats.logs.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:#94a3b8;padding:14px;">尚無作答紀錄</td></tr>';
    } else {
      tbody.innerHTML = stats.logs.slice().reverse().map(row => `
        <tr>
          <td class="font-math">${row.time}</td>
          <td>${row.qId} ${row.title}</td>
          <td class="font-math">${row.input}</td>
          <td style="font-weight:700;color:${row.outcome.startsWith('✓') ? '#059669' : '#be123c'};">${row.outcome}</td>
        </tr>
      `).join('');
    }

    modal.classList.remove('hidden');
  } else {
    modal.classList.add('hidden');
  }
}

function previewRemedial(type) {
  toggleTeacherModal(false);
  RemedialLab.open(type);
}

function exportCSVReport() {
  const esc = v => `"${String(v).replace(/"/g, '""')}"`;
  const solvedCount = Object.keys(stats.solvedIds).length;
  const lines = [
    ['學生姓名/座號', stats.studentName || '未填寫'],
    ['完成題數', `${solvedCount} / 17`],
    ['迷思急救總次數', stats.remedialCount],
    ['迷思A(求股誤加)', stats.mythA],
    ['迷思B(找錯斜邊)', stats.mythB],
    ['迷思C(開根號/化簡)', stats.mythC],
    ['提示使用次數', stats.hintCount],
    ['各階段耗時', `序幕 ${formatSec(stats.stageSeconds.intro)} / 階段一 ${formatSec(stats.stageSeconds.stage1)} / 階段二 ${formatSec(stats.stageSeconds.stage2)} / BOSS ${formatSec(stats.stageSeconds.boss)}`],
    [],
    ['時間', '題號', '題目名稱', '學生輸入', '診斷結果']
  ];
  stats.logs.forEach(r => lines.push([r.time, r.qId, r.title, r.input, r.outcome]));

  const csvContent = '\uFEFF' + lines.map(row => row.map(esc).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = (stats.studentName || '學生').replace(/[\\/:*?"<>|]/g, '_');
  a.href = url;
  a.download = `畢氏幾何工坊_學習報表_${safeName}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function printReport() {
  window.print();
}

/* ==================== 啟動初始化 ==================== */
document.getElementById('answer-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') submitAnswer();
});

window.addEventListener('DOMContentLoaded', () => {
  loadProgress();
  updateTimerDisplay();
  document.getElementById('sound-toggle-btn').textContent = SoundFX.isMuted() ? '🔇' : '🔊';
  startGlobalTimer();
  showIntroScene(1, true);
});
