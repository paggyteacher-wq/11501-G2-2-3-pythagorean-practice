/**
 * 互動幾何 SVG 渲染引擎
 * 支援第一階段旋轉斜邊偵測、第二階段座標/滑動/摺紙/三向紙盒展開，與 BOSS 三大專屬視覺
 */
const SVGRenderer = (() => {
  // 單題暫存互動狀態
  const uiState = {
    coordStep: 0,       // 0: 僅兩點, 1: 水平股, 2: 水平+垂直股
    ladderDrop: 0,      // 0.00 ~ 0.40 公尺
    paperFolded: true,  // true: 摺起, false: 展開
    boxMode: '3d',      // '3d' | 'u1' | 'u2' | 'u3'
    altitudeMode: 0,    // 0: 預設, 1: 兩股面積, 2: 斜邊高面積
    semiCompare: false, // 畢氏樹等量對照
    spiralN: 8          // 1 ~ 8 層
  };

  function resetForQuestion() {
    uiState.coordStep = 0;
    uiState.ladderDrop = 0;
    uiState.paperFolded = true;
    uiState.boxMode = '3d';
    uiState.altitudeMode = 0;
    uiState.semiCompare = false;
    uiState.spiralN = 4;
  }

  function render(q, options = {}) {
    const stage = document.getElementById('svg-stage');
    const extraBtns = document.getElementById('extra-action-buttons');
    const hypSelected = Boolean(options.hypotenuseSelected);
    extraBtns.innerHTML = '';

    switch (q.svgType) {
      case 'right-triangle':
        renderRightTriangle(stage, q, hypSelected);
        break;
      case 'double-triangle':
        renderDoubleTriangle(stage);
        break;
      case 'coord':
        renderCoord(stage, extraBtns, q);
        break;
      case 'ladder':
        renderLadder(stage, extraBtns, q);
        break;
      case 'flagpole':
        renderFlagpole(stage);
        break;
      case 'folding':
        renderFolding(stage, extraBtns, q);
        break;
      case 'box-unfold':
        renderBoxUnfold(stage, extraBtns, q);
        break;
      case 'altitude':
        renderAltitude(stage, extraBtns, q);
        break;
      case 'semicircles':
        renderSemicircles(stage, extraBtns, q);
        break;
      case 'spiral':
        renderSpiral(stage, extraBtns, q);
        break;
      default:
        stage.innerHTML = '';
    }
  }

  function renderRightTriangle(stage, q, hypSelected) {
    const rot = q.rotation || 0;
    stage.innerHTML = `
      <svg viewBox="0 0 340 260" aria-label="直角三角形互動圖">
        <g transform="rotate(${rot} 170 130)">
          <polygon points="90,190 90,70 250,190" fill="#e0e7ff" opacity="0.65" />
          <polyline points="90,170 110,170 110,190" fill="none" stroke="#ef4444" stroke-width="3" />
          ${hypSelected ? '<line x1="96" y1="184" x2="164" y2="132" stroke="#10b981" stroke-width="2" stroke-dasharray="4,4" opacity="0.7" />' : ''}

          <!-- 股 a（26px 觸控熱區） -->
          <line x1="90" y1="70" x2="90" y2="190" stroke="transparent" stroke-width="26" class="side-hit" onclick="handleSideClick('leg')" />
          <line x1="90" y1="70" x2="90" y2="190" stroke="#334155" stroke-width="4.5" stroke-linecap="round" class="side-vis" pointer-events="none" />

          <!-- 股 b -->
          <line x1="90" y1="190" x2="250" y2="190" stroke="transparent" stroke-width="26" class="side-hit" onclick="handleSideClick('leg')" />
          <line x1="90" y1="190" x2="250" y2="190" stroke="#334155" stroke-width="4.5" stroke-linecap="round" class="side-vis" pointer-events="none" />

          <!-- 斜邊 c -->
          <line x1="90" y1="70" x2="250" y2="190" stroke="transparent" stroke-width="28" class="side-hit" onclick="handleSideClick('hyp')" />
          <line id="hyp-line" x1="90" y1="70" x2="250" y2="190"
                stroke="${hypSelected ? '#10b981' : '#4f46e5'}"
                stroke-width="${hypSelected ? '7.5' : '4.5'}"
                stroke-linecap="round" class="side-vis" pointer-events="none" />

          <!-- 正向標籤 -->
          <text x="64" y="135" text-anchor="middle" fill="#0f172a" font-weight="bold" font-size="16" transform="rotate(${-rot} 64 135)">${q.labels.a}</text>
          <text x="170" y="216" text-anchor="middle" fill="#0f172a" font-weight="bold" font-size="16" transform="rotate(${-rot} 170 216)">${q.labels.b}</text>
          <text x="184" y="114" text-anchor="middle" fill="${hypSelected ? '#059669' : '#4f46e5'}" font-weight="bold" font-size="17.5" transform="rotate(${-rot} 184 114)">${q.labels.c}</text>
        </g>
      </svg>
    `;
  }

  function renderDoubleTriangle(stage) {
    stage.innerHTML = `
      <svg viewBox="0 0 340 240" aria-label="雙重直角三角形">
        <!-- 左側 3-4-5 -->
        <polygon points="62,195 62,135 142,195" fill="#dbeafe" stroke="#2563eb" stroke-width="3" />
        <polyline points="62,179 78,179 78,195" fill="none" stroke="#ef4444" stroke-width="2.5" />
        <!-- 右側 5-12-13 -->
        <polygon points="62,135 142,195 217,95" fill="#fef3c7" stroke="#d97706" stroke-width="3" />
        <!-- 共用斜邊虛線高亮 -->
        <line x1="62" y1="135" x2="142" y2="195" stroke="#4f46e5" stroke-width="3.5" stroke-dasharray="5,3" />
        <!-- 第二個直角記號 -->
        <polyline points="131,187 139,176 150,184" fill="none" stroke="#ef4444" stroke-width="2.5" />
        <text x="42" y="170" font-weight="bold" font-size="15.5" fill="#1e3a8a">3</text>
        <text x="98" y="217" font-weight="bold" font-size="15.5" fill="#1e3a8a">4</text>
        <text x="192" y="156" font-weight="bold" font-size="15.5" fill="#92400e">12</text>
        <text x="132" y="96" fill="#dc2626" font-weight="bold" font-size="18">?</text>
        <text x="115" y="160" fill="#4f46e5" font-weight="bold" font-size="11.5">共用邊</text>
      </svg>
    `;
  }

  function renderCoord(stage, extraBtns, q) {
    const { x1, y1, x2, y2, label1, label2 } = q.coords;
    extraBtns.innerHTML = `
      <button class="btn btn-tool ${uiState.coordStep >= 1 ? 'active' : ''}" onclick="SVGRenderer.setCoordStep(1)">① 拉出水平股</button>
      <button class="btn btn-tool ${uiState.coordStep >= 2 ? 'active' : ''}" onclick="SVGRenderer.setCoordStep(2)">② 拉出垂直股</button>
      ${uiState.coordStep > 0 ? '<button class="btn btn-soft" style="padding:5px 10px;font-size:12px;" onclick="SVGRenderer.setCoordStep(0)">清除輔助線</button>' : ''}
    `;

    const ox = 134, oy = 125, step = 18;
    const sx1 = ox + x1 * step, sy1 = oy - y1 * step;
    const sx2 = ox + x2 * step, sy2 = oy - y2 * step;

    let grid = '';
    for (let gx = -5; gx <= 9; gx++) {
      const x = ox + gx * step;
      grid += `<line x1="${x}" y1="12" x2="${x}" y2="235" stroke="#e2e8f0" stroke-width="1" />`;
    }
    for (let gy = -6; gy <= 6; gy++) {
      const y = oy - gy * step;
      grid += `<line x1="20" y1="${y}" x2="320" y2="${y}" stroke="#e2e8f0" stroke-width="1" />`;
    }

    let aux = '';
    if (uiState.coordStep >= 1) {
      aux += `
        <line x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy1}" stroke="#0284c7" stroke-width="3.5" stroke-dasharray="6,3" />
        <text x="${(sx1 + sx2) / 2}" y="${sy1 + (sy2 < sy1 ? 17 : -8)}" text-anchor="middle" fill="#0369a1" font-weight="bold" font-size="12.5">水平股 = ${Math.abs(x2 - x1)}</text>
      `;
    }
    if (uiState.coordStep >= 2) {
      const rx = sx2 + (sx1 < sx2 ? -10 : 10);
      const ry = sy1 + (sy2 < sy1 ? -10 : 10);
      aux += `
        <polygon points="${sx1},${sy1} ${sx2},${sy1} ${sx2},${sy2}" fill="rgba(79,70,229,0.12)" />
        <line x1="${sx2}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="#10b981" stroke-width="3.5" stroke-dasharray="6,3" />
        <polyline points="${rx},${sy1} ${rx},${ry} ${sx2},${ry}" fill="none" stroke="#ef4444" stroke-width="2" />
        <text x="${sx2 + 9}" y="${(sy1 + sy2) / 2 + 4}" fill="#047857" font-weight="bold" font-size="12.5">垂直股 = ${Math.abs(y2 - y1)}</text>
      `;
    }

    stage.innerHTML = `
      <svg viewBox="0 0 345 248" aria-label="直角座標平面">
        ${grid}
        <line x1="20" y1="${oy}" x2="320" y2="${oy}" stroke="#64748b" stroke-width="2" />
        <line x1="${ox}" y1="12" x2="${ox}" y2="235" stroke="#64748b" stroke-width="2" />
        <text x="312" y="${oy - 6}" font-size="12" font-weight="bold" fill="#475569">x</text>
        <text x="${ox + 7}" y="22" font-size="12" font-weight="bold" fill="#475569">y</text>
        <text x="${ox - 12}" y="${oy + 14}" font-size="11" fill="#64748b">O</text>
        ${aux}
        <line x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="#ef4444" stroke-width="3.5" />
        <circle cx="${sx1}" cy="${sy1}" r="5.5" fill="#0f172a" />
        <circle cx="${sx2}" cy="${sy2}" r="5.5" fill="#0f172a" />
        <text x="${sx1 - 6}" y="${sy1 - 10}" text-anchor="middle" font-weight="bold" font-size="12.5" fill="#0f172a">${label1}(${x1}, ${y1})</text>
        <text x="${sx2 + 4}" y="${sy2 + (sy2 > oy ? 17 : -10)}" text-anchor="middle" font-weight="bold" font-size="12.5" fill="#0f172a">${label2}(${x2}, ${y2})</text>
      </svg>
    `;
  }

  function renderLadder(stage, extraBtns) {
    const drop = uiState.ladderDrop; // 0.00 ~ 0.40
    const L = 2.5;
    const h0 = 2.4;
    const x0 = 0.7;
    const h = +(h0 - drop).toFixed(2);
    const x = Math.sqrt(Math.max(0, L * L - h * h));
    const scale = 68;
    const wallX = 82, groundY = 202;

    const topY0 = groundY - h0 * scale;
    const footX0 = wallX + x0 * scale;
    const topY = groundY - h * scale;
    const footX = wallX + x * scale;

    extraBtns.innerHTML = `
      <button class="btn btn-tool" onclick="SVGRenderer.setLadderDrop(${drop < 0.2 ? 0.4 : 0})">
        ${drop >= 0.4 ? '↺ 回到滑動前' : '▶ 直接下滑 0.4 公尺'}
      </button>
    `;

    stage.innerHTML = `
      <svg viewBox="0 0 340 232" aria-label="梯子滑動物理模擬">
        <line x1="${wallX}" y1="18" x2="${wallX}" y2="${groundY}" stroke="#475569" stroke-width="6" stroke-linecap="round" />
        <line x1="65" y1="${groundY}" x2="305" y2="${groundY}" stroke="#475569" stroke-width="6" stroke-linecap="round" />
        <polyline points="${wallX},${groundY - 16} ${wallX + 16},${groundY - 16} ${wallX + 16},${groundY}" fill="none" stroke="#ef4444" stroke-width="2.5" />

        <!-- 初始虛線梯子 -->
        <line x1="${wallX}" y1="${topY0.toFixed(1)}" x2="${footX0.toFixed(1)}" y2="${groundY}" stroke="#94a3b8" stroke-width="3.5" stroke-dasharray="5,4" />
        <!-- 當前梯子（長度恆定 2.5m） -->
        <line x1="${wallX}" y1="${topY.toFixed(1)}" x2="${footX.toFixed(1)}" y2="${groundY}" stroke="#f59e0b" stroke-width="6" stroke-linecap="round" />
        <circle cx="${wallX}" cy="${topY.toFixed(1)}" r="4.5" fill="#b45309" />
        <circle cx="${footX.toFixed(1)}" cy="${groundY}" r="4.5" fill="#b45309" />

        <!-- 下滑標示 -->
        ${drop > 0.01 ? `
          <line x1="${wallX - 18}" y1="${topY0.toFixed(1)}" x2="${wallX - 18}" y2="${topY.toFixed(1)}" stroke="#ef4444" stroke-width="2.5" />
          <text x="${wallX - 24}" y="${((topY0 + topY) / 2 + 4).toFixed(1)}" text-anchor="end" fill="#dc2626" font-weight="bold" font-size="12">↓${drop.toFixed(2)}m</text>
          <line x1="${footX0.toFixed(1)}" y1="${groundY + 14}" x2="${footX.toFixed(1)}" y2="${groundY + 14}" stroke="#10b981" stroke-width="3.5" />
        ` : ''}

        <text x="188" y="106" fill="#b45309" font-weight="bold" font-size="14">梯長 2.5m（恆不變）</text>
        <text x="86" y="226" fill="#0f172a" font-weight="bold" font-size="12.5">原距牆 0.7m → 向外滑出 ? m</text>
      </svg>
      <div class="svg-inline-controls">
        <span>滑動模擬（梯頂下滑）：</span>
        <input class="range-slider" type="range" min="0" max="0.4" step="0.05" value="${drop}" oninput="SVGRenderer.setLadderDrop(parseFloat(this.value))" />
        <span class="font-math" style="color:#dc2626;">${drop.toFixed(2)} m</span>
      </div>
    `;
  }

  function renderFlagpole(stage) {
    stage.innerHTML = `
      <svg viewBox="0 0 340 245" aria-label="旗桿繩索測量">
        <line x1="36" y1="205" x2="306" y2="205" stroke="#10b981" stroke-width="5" stroke-linecap="round" />
        <line x1="110" y1="42" x2="110" y2="205" stroke="#334155" stroke-width="6.5" stroke-linecap="round" />
        <polygon points="114,45 174,60 114,76" fill="#ef4444" />
        <polyline points="110,189 126,189 126,205" fill="none" stroke="#ef4444" stroke-width="2.5" />
        <line x1="110" y1="42" x2="238" y2="205" stroke="#4f46e5" stroke-width="3.5" stroke-dasharray="7,3" />
        <circle cx="238" cy="205" r="5.5" fill="#4f46e5" />
        <text x="72" y="128" font-weight="bold" font-size="15.5" fill="#0f172a">12 m</text>
        <text x="166" y="226" font-weight="bold" font-size="15.5" fill="#0f172a">5 m</text>
        <text x="192" y="116" font-weight="bold" font-size="16" fill="#4f46e5">繩長 ?</text>
      </svg>
    `;
  }

  function renderFolding(stage, extraBtns) {
    extraBtns.innerHTML = `
      <button class="btn btn-tool ${!uiState.paperFolded ? 'active' : ''}" onclick="SVGRenderer.setPaperFolded(false)">📄 展開原長方形</button>
      <button class="btn btn-tool ${uiState.paperFolded ? 'active' : ''}" onclick="SVGRenderer.setPaperFolded(true)">📐 摺起對齊左上角</button>
    `;
    stage.innerHTML = uiState.paperFolded ? `
      <svg viewBox="0 0 340 235" aria-label="長方形摺紙狀態">
        <rect x="60" y="45" width="220" height="110" fill="#f1f5f9" stroke="#94a3b8" stroke-width="2" stroke-dasharray="5,4" />
        <polygon points="60,45 60,155 142,155" fill="#fef3c7" stroke="#d97706" stroke-width="3" />
        <polyline points="60,140 75,140 75,155" fill="none" stroke="#ef4444" stroke-width="2.5" />
        <polygon points="60,45 142,155 202,45" fill="rgba(79,70,229,0.16)" stroke="#4f46e5" stroke-width="2.5" />
        <line x1="60" y1="45" x2="142" y2="155" stroke="#4f46e5" stroke-width="4.5" />
        <text x="38" y="106" font-weight="bold" font-size="15.5">4</text>
        <text x="86" y="178" font-weight="bold" font-size="14.5" fill="#92400e">8 - x</text>
        <text x="116" y="102" font-weight="bold" font-size="16.5" fill="#4f46e5">x</text>
        <text x="170" y="205" text-anchor="middle" font-size="12.5" fill="#475569" font-weight="bold">原底邊右側長 x 摺起後成為直角三角形的斜邊</text>
      </svg>
    ` : `
      <svg viewBox="0 0 340 235" aria-label="展開長方形紙張">
        <rect x="60" y="45" width="220" height="110" fill="#e0e7ff" stroke="#4f46e5" stroke-width="2.5" />
        <line x1="142" y1="155" x2="202" y2="45" stroke="#d97706" stroke-width="2.5" stroke-dasharray="6,4" />
        <line x1="142" y1="155" x2="280" y2="155" stroke="#4f46e5" stroke-width="5" />
        <text x="38" y="106" font-weight="bold" font-size="15.5">4</text>
        <text x="98" y="178" font-weight="bold" font-size="14.5" fill="#92400e">8 - x</text>
        <text x="210" y="178" font-weight="bold" font-size="15.5" fill="#4f46e5">x（將向上摺起）</text>
        <text x="170" y="205" text-anchor="middle" font-size="12.5" fill="#475569" font-weight="bold">長方形全長 = 8、寬 = 4</text>
      </svg>
    `;
  }

  function renderBoxUnfold(stage, extraBtns) {
    const m = uiState.boxMode;
    extraBtns.innerHTML = `
      <button class="btn btn-tool ${m === '3d' ? 'active' : ''}" onclick="SVGRenderer.setBoxMode('3d')">📦 3D 紙盒</button>
      <button class="btn btn-tool ${m === 'u1' ? 'active' : ''}" onclick="SVGRenderer.setBoxMode('u1')">展開法 1 (前+右)</button>
      <button class="btn btn-tool ${m === 'u2' ? 'active' : ''}" onclick="SVGRenderer.setBoxMode('u2')">展開法 2 (前+上)</button>
      <button class="btn btn-tool ${m === 'u3' ? 'active' : ''}" onclick="SVGRenderer.setBoxMode('u3')">展開法 3 (右+上)</button>
    `;

    if (m === '3d') {
      stage.innerHTML = `
        <svg viewBox="0 0 340 242" aria-label="長方體紙盒 3D">
          <rect x="95" y="68" width="110" height="132" fill="#e2e8f0" stroke="#334155" stroke-width="2.5" />
          <polygon points="95,68 140,38 250,38 205,68" fill="#cbd5e1" stroke="#334155" stroke-width="2.5" />
          <polygon points="205,68 250,38 250,170 205,200" fill="#94a3b8" stroke="#334155" stroke-width="2.5" />
          <circle cx="95" cy="200" r="6" fill="#ef4444" />
          <circle cx="250" cy="38" r="6" fill="#10b981" />
          <text x="68" y="218" font-weight="bold" font-size="12.5" fill="#dc2626">🐜 起點</text>
          <text x="255" y="42" font-weight="bold" font-size="12.5" fill="#059669">🏁 終點</text>
          <text x="142" y="220" font-weight="bold" font-size="13.5">長 4</text>
          <text x="236" y="196" font-weight="bold" font-size="13.5">寬 3</text>
          <text x="58" y="138" font-weight="bold" font-size="13.5">高 12</text>
        </svg>
      `;
    } else {
      const cfg = {
        u1: { w1: 100, w2: 75, h: 150, labelW: '4 + 3 = 7', labelH: '高 12', desc: '前＋右展開：兩股為 7 與 12' },
        u2: { w1: 115, w2: 45, h: 90, labelW: '12 + 3 = 15', labelH: '長 4', desc: '前＋上展開：兩股為 15 與 4' },
        u3: { w1: 120, w2: 52, h: 74, labelW: '12 + 4 = 16', labelH: '寬 3', desc: '右＋上展開：兩股為 16 與 3' }
      }[m];
      const x0 = 78, y0 = 190 - cfg.h;
      const totalW = cfg.w1 + cfg.w2;
      stage.innerHTML = `
        <svg viewBox="0 0 345 242" aria-label="紙盒平面展開比較">
          <rect x="${x0}" y="${y0}" width="${cfg.w1}" height="${cfg.h}" fill="#e0e7ff" stroke="#4f46e5" stroke-width="2" />
          <rect x="${x0 + cfg.w1}" y="${y0}" width="${cfg.w2}" height="${cfg.h}" fill="#dbeafe" stroke="#2563eb" stroke-width="2" />
          <polyline points="${x0 + totalW - 14},190 ${x0 + totalW - 14},176 ${x0 + totalW},176" fill="none" stroke="#ef4444" stroke-width="2.5" />
          <line x1="${x0}" y1="190" x2="${x0 + totalW}" y2="${y0}" stroke="#ef4444" stroke-width="4" />
          <circle cx="${x0}" cy="190" r="5.5" fill="#ef4444" />
          <circle cx="${x0 + totalW}" cy="${y0}" r="5.5" fill="#10b981" />
          <text x="${x0 + totalW / 2}" y="212" text-anchor="middle" font-weight="bold" font-size="14" fill="#1e3a8a">${cfg.labelW}</text>
          <text x="${x0 + totalW + 10}" y="${y0 + cfg.h / 2 + 5}" font-weight="bold" font-size="14" fill="#1e3a8a">${cfg.labelH}</text>
          <text x="172" y="234" text-anchor="middle" font-weight="bold" font-size="12.5" fill="#475569">${cfg.desc}（比較哪個斜邊平方最小！）</text>
        </svg>
      `;
    }
  }

  function renderAltitude(stage, extraBtns) {
    const m = uiState.altitudeMode;
    extraBtns.innerHTML = `
      <button class="btn btn-tool ${m === 1 ? 'active' : ''}" onclick="SVGRenderer.setAltitudeMode(${m === 1 ? 0 : 1})">📐 視角 1：兩股算面積</button>
      <button class="btn btn-tool ${m === 2 ? 'active' : ''}" onclick="SVGRenderer.setAltitudeMode(${m === 2 ? 0 : 2})">📏 視角 2：斜邊與高算面積</button>
    `;
    const legStroke = m === 1 ? '#10b981' : '#d97706';
    const hypStroke = m === 2 ? '#4f46e5' : '#d97706';
    const altStroke = m === 2 ? '#4f46e5' : '#ef4444';
    stage.innerHTML = `
      <svg viewBox="0 0 340 242" aria-label="斜邊上的高">
        <polygon points="48,185 292,185 136,68" fill="${m === 1 ? '#d1fae5' : m === 2 ? '#e0e7ff' : '#fef3c7'}" opacity="0.7" />
        <line x1="48" y1="185" x2="136" y2="68" stroke="${legStroke}" stroke-width="${m === 1 ? 5.5 : 3}" />
        <line x1="136" y1="68" x2="292" y2="185" stroke="${legStroke}" stroke-width="${m === 1 ? 5.5 : 3}" />
        <line x1="48" y1="185" x2="292" y2="185" stroke="${hypStroke}" stroke-width="${m === 2 ? 5.5 : 3}" />
        <!-- 頂點直角 -->
        <polyline points="124,78 134,90 146,80" fill="none" stroke="#ef4444" stroke-width="2.5" />
        <!-- 斜邊高 -->
        <line x1="136" y1="68" x2="136" y2="185" stroke="${altStroke}" stroke-width="${m === 2 ? 4.5 : 3}" stroke-dasharray="6,4" />
        <polyline points="136,170 151,170 151,185" fill="none" stroke="#ef4444" stroke-width="2.5" />
        <text x="72" y="118" font-weight="bold" font-size="16" fill="#0f172a">15</text>
        <text x="226" y="118" font-weight="bold" font-size="16" fill="#0f172a">20</text>
        <text x="148" y="140" font-weight="bold" font-size="16" fill="#dc2626">h = ?</text>
        <text x="170" y="212" text-anchor="middle" font-weight="bold" font-size="13" fill="#475569">
          ${m === 1 ? '面積 = 15 × 20 ÷ 2' : m === 2 ? '面積 = 斜邊 × h ÷ 2（兩者相等！）' : '先求出斜邊，再用等面積法求 h'}
        </text>
      </svg>
    `;
  }

  function renderSemicircles(stage, extraBtns) {
    const cmp = uiState.semiCompare;
    extraBtns.innerHTML = `
      <button class="btn btn-tool ${cmp ? 'active' : ''}" onclick="SVGRenderer.toggleSemiCompare()">
        ${cmp ? '✨ 隱藏面積等量對照' : '✨ 顯示面積等量對照'}
      </button>
    `;
    stage.innerHTML = `
      <svg viewBox="0 0 340 245" aria-label="畢氏樹三半圓">
        <path d="M 130 105 A 30 30 0 0 0 130 165 Z" fill="${cmp ? 'rgba(16,185,129,0.55)' : 'rgba(56,189,248,0.45)'}" stroke="#0284c7" stroke-width="2.5" />
        <path d="M 130 165 A 40 40 0 0 0 210 165 Z" fill="${cmp ? 'rgba(16,185,129,0.55)' : 'rgba(52,211,153,0.45)'}" stroke="#059669" stroke-width="2.5" />
        <path d="M 210 165 A 50 50 0 0 0 130 105 Z" fill="rgba(251,191,36,0.5)" stroke="#d97706" stroke-width="2.5" />
        <polygon points="130,165 130,105 210,165" fill="#fff" stroke="#1e293b" stroke-width="2.5" />
        <polyline points="130,152 143,152 143,165" fill="none" stroke="#ef4444" stroke-width="2.5" />
        <text x="108" y="140" text-anchor="middle" font-weight="bold" font-size="13" fill="#0f172a">S₁</text>
        <text x="170" y="192" text-anchor="middle" font-weight="bold" font-size="13" fill="#0f172a">S₂</text>
        <text x="195" y="106" text-anchor="middle" font-weight="bold" font-size="13.5" fill="#92400e">S₃ (直徑 10)</text>
        <text x="170" y="232" text-anchor="middle" font-weight="bold" font-size="13" fill="${cmp ? '#047857' : '#475569'}">
          ${cmp ? '由畢氏定理可得：S₁ + S₂ ＝ S₃！故總面積 ＝ 2 × S₃' : '以三邊為直徑作三個半圓，求 S₁ + S₂ + S₃'}
        </text>
      </svg>
    `;
  }

  function renderSpiral(stage, extraBtns) {
    const n = uiState.spiralN;
    extraBtns.innerHTML = `
      <button class="btn btn-tool" onclick="SVGRenderer.setSpiralN(${n < 8 ? n + 1 : 1})">
        ${n < 8 ? '➕ 展開下一層三角形' : '↺ 重頭生長'}
      </button>
    `;
    const cx = 175, cy = 122, u = 31;
    let px = cx + u, py = cy;
    const colors = ['#e0e7ff', '#dbeafe', '#cffafe', '#d1fae5', '#ecfccb', '#fef3c7', '#ffedd5', '#ffe4e6'];
    let polys = '';
    let labels = '';

    for (let k = 1; k <= n; k++) {
      const dx = px - cx, dy = py - cy;
      const len = Math.hypot(dx, dy);
      const nx = px + (dy / len) * u;
      const ny = py + (-dx / len) * u;
      polys += `<polygon points="${cx},${cy} ${px.toFixed(1)},${py.toFixed(1)} ${nx.toFixed(1)},${ny.toFixed(1)}" fill="${colors[k - 1]}" stroke="#334155" stroke-width="1.8" />`;
      if (k === 1 || k === 2 || k === n) {
        const mx = (cx + nx) / 2, my = (cy + ny) / 2;
        const txt = k === 8 ? '第8個 = ?' : `√${k + 1}`;
        const col = k === 8 ? '#dc2626' : '#3730a3';
        labels += `<text x="${mx.toFixed(1)}" y="${my.toFixed(1)}" text-anchor="middle" font-weight="bold" font-size="12" fill="${col}">${txt}</text>`;
      }
      px = nx; py = ny;
    }

    stage.innerHTML = `
      <svg viewBox="0 0 350 232" aria-label="畢氏蝸牛殼螺旋">
        ${polys}
        ${labels}
        <circle cx="${cx}" cy="${cy}" r="3.5" fill="#0f172a" />
      </svg>
      <div class="svg-inline-controls">
        <span>螺旋生長層數：</span>
        <input class="range-slider" type="range" min="1" max="8" step="1" value="${n}" oninput="SVGRenderer.setSpiralN(parseInt(this.value,10))" />
        <span class="font-math" style="color:#4f46e5;">第 ${n} / 8 個</span>
      </div>
    `;
  }

  // 互動狀態 setter（供 HTML 按鈕與滑桿呼叫）
  function rerenderActive() {
    if (typeof window.rerenderCurrentSVG === 'function') window.rerenderCurrentSVG();
  }

  return {
    resetForQuestion,
    render,
    setCoordStep(s) { uiState.coordStep = s; SoundFX.click(); rerenderActive(); },
    setLadderDrop(v) { uiState.ladderDrop = v; rerenderActive(); },
    setPaperFolded(b) { uiState.paperFolded = b; SoundFX.click(); rerenderActive(); },
    setBoxMode(m) { uiState.boxMode = m; SoundFX.click(); rerenderActive(); },
    setAltitudeMode(m) { uiState.altitudeMode = m; SoundFX.click(); rerenderActive(); },
    toggleSemiCompare() { uiState.semiCompare = !uiState.semiCompare; SoundFX.click(); rerenderActive(); },
    setSpiralN(n) { uiState.spiralN = n; rerenderActive(); }
  };
})();
