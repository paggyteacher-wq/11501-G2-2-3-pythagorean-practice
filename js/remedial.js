/**
 * 動態迷思急救站：三大互動視覺診斷實驗室
 * - 類型 A：面積塊減法驗證器（破除盲用加法迷思）
 * - 類型 B：手動旋轉羅盤 ＋ 直角雷射線（破除找錯斜邊迷思）
 * - 類型 C：面積邊長對照尺 ＋ 平方數拆解轉盤（破除忘記開根號／未化簡迷思）
 */
const RemedialLab = (() => {
  let labASubtracted = false;
  let labBRot = 135;
  let labBLaser = false;
  let labCTargetIdx = 0;
  let labCSolved = false;

  const RADICAL_EXAMPLES = [
    { n: 20, sq: 4, out: 2, rem: 5 },
    { n: 18, sq: 9, out: 3, rem: 2 },
    { n: 8,  sq: 4, out: 2, rem: 2 },
    { n: 50, sq: 25, out: 5, rem: 2 }
  ];

  function open(type, customNote = '') {
    const modal = document.getElementById('remedial-modal');
    const title = document.getElementById('remedial-title');
    const desc = document.getElementById('remedial-desc');
    const box = document.getElementById('remedial-interactive-box');

    SoundFX.remedial();

    if (type === 'A') {
      labASubtracted = false;
      title.textContent = '迷思急救站 A：求股長要用「減法」！';
      desc.textContent = customNote || '斜邊上的大正方形面積（c²）等於兩股正方形面積的和（a² + b²）。已知斜邊與其中一股時，請點擊下方按鈕親手做一次「面積減法」驗證！';
      renderLabA(box);
    } else if (type === 'B') {
      labBRot = 135;
      labBLaser = false;
      title.textContent = '迷思急救站 B：旋轉羅盤與直角雷射';
      desc.textContent = customNote || '不管三角形怎麼倒立或斜放，永遠先找「90° 直角記號」！拖動下方羅盤轉正圖形，並發射直角雷射線鎖定斜邊。';
      renderLabB(box);
    } else {
      labCTargetIdx = Math.floor(Math.random() * RADICAL_EXAMPLES.length);
      labCSolved = false;
      title.textContent = '迷思急救站 C：面積變邊長 ＆ 平方數拆解轉盤';
      desc.textContent = customNote || 'a² + b² 算出來的是「正方形面積」，必須開根號 √ 才是邊長；若根號內含有完全平方數（4、9、16、25），還要提出化簡！';
      renderLabC(box);
    }

    modal.classList.remove('hidden');
  }

  /* ===== 實驗室 A：面積塊減法驗證 ===== */
  function renderLabA(box) {
    let cells = '';
    for (let i = 0; i < 25; i++) {
      const cls = labASubtracted ? (i < 9 ? 'grid-cell removed' : 'grid-cell remaining') : 'grid-cell';
      cells += `<div class="${cls}"></div>`;
    }
    box.innerHTML = `
      <div style="font-size:13px;font-weight:800;color:#475569;">
        斜邊 c = 5（大正方形面積 <span class="font-math" style="color:#d97706;">c² = 25 格</span>），已知一股 a = 3（<span class="font-math" style="color:#2563eb;">a² = 9 格</span>）
      </div>
      <div class="grid-5x5">${cells}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
        <button class="btn ${labASubtracted ? 'btn-soft' : 'btn-primary'}" onclick="RemedialLab.toggleLabA()">
          ${labASubtracted ? '↺ 還原 25 格大正方形' : '➖ 扣除已知股面積 a²（移走 9 格）'}
        </button>
      </div>
      <div class="font-math" style="font-size:15px;font-weight:900;color:${labASubtracted ? '#059669' : '#64748b'};">
        ${labASubtracted
          ? '✓ 剩餘面積 = 25 - 9 = 16 格 → 另一股邊長 b = √16 = 4！'
          : '點擊上方按鈕，觀察從 25 格扣除 9 格後剩下幾格？'}
      </div>
    `;
  }

  /* ===== 實驗室 B：旋轉羅盤 + 直角雷射 ===== */
  function renderLabB(box) {
    box.innerHTML = `
      <svg viewBox="0 0 300 190" style="width:100%;max-width:300px;">
        <g transform="rotate(${labBRot} 150 95)">
          <polygon points="95,140 95,55 215,140" fill="#e0e7ff" stroke="#334155" stroke-width="3" />
          <polyline points="95,124 111,124 111,140" fill="none" stroke="#ef4444" stroke-width="3" />
          <line x1="95" y1="55" x2="215" y2="140" stroke="${labBLaser ? '#10b981' : '#4f46e5'}" stroke-width="${labBLaser ? 7 : 3.5}" stroke-linecap="round" />
          ${labBLaser ? `
            <line x1="98" y1="137" x2="155" y2="97" stroke="#ef4444" stroke-width="3.5" stroke-linecap="round" class="laser-beam" />
            <circle cx="155" cy="97" r="6" fill="#ef4444" />
            <text x="172" y="88" fill="#059669" font-weight="bold" font-size="14" transform="rotate(${-labBRot} 172 88)">斜邊 c!</text>
          ` : ''}
        </g>
      </svg>
      <div class="svg-inline-controls" style="margin-top:0;">
        <span>🧭 旋轉羅盤：</span>
        <input class="range-slider" type="range" min="0" max="360" step="5" value="${labBRot}" oninput="RemedialLab.setLabBRot(parseInt(this.value,10))" />
        <span class="font-math">${labBRot}°</span>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
        <button class="btn btn-soft" onclick="RemedialLab.setLabBRot(0)">一鍵轉正 (0°)</button>
        <button class="btn btn-primary" onclick="RemedialLab.fireLaser()">🔫 發射直角雷射線</button>
      </div>
    `;
  }

  /* ===== 實驗室 C：平方數拆解轉盤 ===== */
  function renderLabC(box) {
    const ex = RADICAL_EXAMPLES[labCTargetIdx];
    const choices = [4, 9, 16, 25];
    const btns = choices.map(sq => `
      <button class="btn ${labCSolved && sq === ex.sq ? 'btn-emerald' : 'btn-tool'}"
              style="padding:8px 14px;font-size:14px;"
              onclick="RemedialLab.pickSquareFactor(${sq})">
        ÷ ${sq}（${Math.sqrt(sq)}²）
      </button>
    `).join('');

    box.innerHTML = `
      <div style="font-size:13px;font-weight:700;color:#475569;">
        試試看！請選出能整除 <strong class="font-math" style="color:#0f172a;font-size:16px;">${ex.n}</strong> 的「完全平方數」，把數字提出根號外：
      </div>
      <div class="font-math" style="font-size:24px;font-weight:900;color:#4f46e5;">
        ${labCSolved
          ? `√${ex.n} ＝ √(${ex.sq} × ${ex.rem}) ＝ <span style="color:#059669;">${ex.out}√${ex.rem}</span>`
          : `√${ex.n} ＝ √( ? × ? )`}
      </div>
      <div class="factor-wheel">${btns}</div>
      <div id="lab-c-msg" style="font-size:13px;font-weight:700;color:${labCSolved ? '#059669' : '#64748b'};">
        ${labCSolved ? `✓ 太棒了！完全平方數 ${ex.sq} 跳出根號外變成 ${ex.out}！` : '小訣竅：從 4、9、16、25 中找找看哪個能整除它？'}
      </div>
      <button class="btn btn-soft" style="font-size:12px;padding:5px 11px;" onclick="RemedialLab.nextRadicalExample()">換一題根式練習</button>
    `;
  }

  return {
    open,
    toggleLabA() {
      labASubtracted = !labASubtracted;
      if (labASubtracted) SoundFX.correct(); else SoundFX.click();
      renderLabA(document.getElementById('remedial-interactive-box'));
    },
    setLabBRot(deg) {
      labBRot = deg;
      renderLabB(document.getElementById('remedial-interactive-box'));
    },
    fireLaser() {
      labBLaser = true;
      SoundFX.laser();
      renderLabB(document.getElementById('remedial-interactive-box'));
    },
    pickSquareFactor(sq) {
      const ex = RADICAL_EXAMPLES[labCTargetIdx];
      if (sq === ex.sq) {
        labCSolved = true;
        SoundFX.correct();
        renderLabC(document.getElementById('remedial-interactive-box'));
      } else {
        SoundFX.hypWrong();
        const msg = document.getElementById('lab-c-msg');
        if (msg) {
          msg.style.color = '#be123c';
          msg.textContent = `${ex.n} 不能被 ${sq} 整除喔！換另一個平方數試試看～`;
        }
      }
    },
    nextRadicalExample() {
      labCTargetIdx = (labCTargetIdx + 1) % RADICAL_EXAMPLES.length;
      labCSolved = false;
      SoundFX.click();
      renderLabC(document.getElementById('remedial-interactive-box'));
    }
  };
})();
