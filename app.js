document.addEventListener('DOMContentLoaded', () => {
  // ==========================================
  // 1. ระบบเปลี่ยน THEME ร่วมกันทั้งเครือข่าย SEIKO
  // ==========================================
  const themes = [
    { id: 'abyssal',  label: 'ABYSSAL' },
    { id: 'phosphor', label: 'PHOSPHOR' },
    { id: 'amber',    label: 'AMBER CRT' },
    { id: 'titanium', label: 'TITANIUM' }
  ];

  let currentThemeIdx = 0;
  const savedThemeId = localStorage.getItem('seiko_labs_theme');
  if (savedThemeId) {
    const idx = themes.findIndex(t => t.id === savedThemeId);
    if (idx !== -1) currentThemeIdx = idx;
  }

  function applyTheme(idx) {
    const t = themes[idx];
    document.documentElement.setAttribute('data-theme', t.id);
    document.getElementById('themeLabel').textContent = t.label;
    localStorage.setItem('seiko_labs_theme', t.id);
    if (typeof updateLab === 'function') updateLab();
  }

  document.getElementById('themeBtn').addEventListener('click', () => {
    currentThemeIdx = (currentThemeIdx + 1) % themes.length;
    applyTheme(currentThemeIdx);
  });

  // ==========================================
  // 2. ตัวแปรและ DOM ELEMENTS
  // ==========================================
  let currentOp = 'union';
  const vennCanvas = document.getElementById('vennCanvas');
  const ctx = vennCanvas.getContext('2d');

  const inputU = document.getElementById('inputU');
  const inputA = document.getElementById('inputA');
  const inputB = document.getElementById('inputB');
  const opBadge = document.getElementById('opBadge');
  const resultBanner = document.getElementById('resultBanner');
  const cardinalityBox = document.getElementById('cardinalityBox');
  const setWarningBox = document.getElementById('setWarningBox');

  function parseElements(str) {
    const raw = str.split(',').map(s => s.trim()).filter(s => s !== '');
    // ตัดค่าซ้ำออกตามนิยามของเซต
    return Array.from(new Set(raw));
  }

  function formatSet(arr) {
    return arr.length === 0 ? '∅ (เซตว่าง)' : `{ ${arr.join(', ')} }`;
  }

  // ==========================================
  // 3. คำนวณความสัมพันธ์และวาดแผนภาพเวนน์
  // ==========================================
  function updateLab() {
    const rawU = parseElements(inputU.value);
    const rawA = parseElements(inputA.value);
    const rawB = parseElements(inputB.value);

    // รวมสมาชิกที่อยู่นอก U เข้าไปใน U โดยอัตโนมัติพร้อมแจ้งเตือน
    const missingFromU = [...rawA, ...rawB].filter(x => !rawU.includes(x));
    const U = Array.from(new Set([...rawU, ...rawA, ...rawB]));

    if (missingFromU.length > 0) {
      setWarningBox.classList.remove('hidden');
      setWarningBox.textContent = `หมายเหตุ: สมาชิก (${Array.from(new Set(missingFromU)).join(', ')}) ถูกเพิ่มเข้าในเอกภพสัมพัทธ์ U อัตโนมัติเพื่อให้แผนภาพสมบูรณ์`;
    } else {
      setWarningBox.classList.add('hidden');
    }

    const A = rawA;
    const B = rawB;

    // แบ่งสมาชิกออกเป็น 4 โซนในแผนภาพเวนน์
    const onlyA = A.filter(x => !B.includes(x));
    const bothAB = A.filter(x => B.includes(x));
    const onlyB = B.filter(x => !A.includes(x));
    const outsideAB = U.filter(x => !A.includes(x) && !B.includes(x));

    const unionSet = [...onlyA, ...bothAB, ...onlyB];
    const intersectSet = bothAB;
    const diffAB = onlyA;
    const diffBA = onlyB;
    const compA = U.filter(x => !A.includes(x));
    const compB = U.filter(x => !B.includes(x));

    const opConfigs = {
      union:     { label: 'A ∪ B (ยูเนียน)',        res: unionSet,     desc: 'สมาชิกทั้งหมดที่อยู่ใน A หรือ B' },
      intersect: { label: 'A ∩ B (อินเตอร์เซกชัน)', res: intersectSet, desc: 'สมาชิกที่ซ้ำกันทั้งใน A และ B' },
      diff_ab:   { label: 'A - B (ผลต่าง A ลบ B)',   res: diffAB,       desc: 'สมาชิกที่อยู่ใน A แต่ไม่อยู่ใน B' },
      diff_ba:   { label: 'B - A (ผลต่าง B ลบ A)',   res: diffBA,       desc: 'สมาชิกที่อยู่ใน B แต่ไม่อยู่ใน A' },
      comp_a:    { label: "A' (คอมพลีเมนต์ของ A)",    res: compA,        desc: 'สมาชิกใน U ที่ไม่อยู่ใน A' },
      comp_b:    { label: "B' (คอมพลีเมนต์ของ B)",    res: compB,        desc: 'สมาชิกใน U ที่ไม่อยู่ใน B' }
    };

    const activeCfg = opConfigs[currentOp];
    opBadge.textContent = activeCfg.label;

    resultBanner.innerHTML =
      `<strong>${activeCfg.label}</strong> = <span style="color:var(--accent); font-family:monospace; font-size:0.96rem; font-weight:bold;">${formatSet(activeCfg.res)}</span><br>` +
      `<span style="font-size:0.8rem; color:var(--text-muted);">${activeCfg.desc} • จำนวนสมาชิก = <strong>${activeCfg.res.length}</strong> ตัว</span>`;

    cardinalityBox.innerHTML = `
      <strong style="color:var(--accent);">การคำนวณจำนวนสมาชิก (Cardinality)</strong><br>
      • n(U) = ${U.length} &nbsp;|&nbsp; n(A) = ${A.length} &nbsp;|&nbsp; n(B) = ${B.length}<br>
      • n(A ∩ B) = <strong>${intersectSet.length}</strong> &nbsp;|&nbsp; n(A − B) = ${diffAB.length} &nbsp;|&nbsp; n(B − A) = ${diffBA.length}<br>
      • <strong>สูตร:</strong> n(A ∪ B) = n(A) + n(B) − n(A ∩ B)<br>
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;= ${A.length} + ${B.length} − ${intersectSet.length} = <strong style="color:var(--good); font-size:0.95rem;">${unionSet.length}</strong>
    `;

    drawVennDiagram({ onlyA, bothAB, onlyB, outsideAB });
  }

  // ==========================================
  // 4. วาดแผนภาพเวนน์พร้อมแรเงาพื้นที่ตามตัวดำเนินการ
  // ==========================================
  function drawVennDiagram({ onlyA, bothAB, onlyB, outsideAB }) {
    const w = vennCanvas.width;
    const h = vennCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const isLight = document.documentElement.getAttribute('data-theme') === 'titanium';
    const shadeColor = isLight ? 'rgba(2, 132, 199, 0.28)' : 'rgba(56, 189, 248, 0.34)';
    const bgBoxColor = isLight ? '#f8fafc' : '#060d1f';

    // กรอบสี่เหลี่ยมเอกภพสัมพัทธ์ U
    const pad = 22;
    const boxW = w - pad * 2;
    const boxH = h - pad * 2;

    ctx.fillStyle = (currentOp === 'comp_a' || currentOp === 'comp_b') ? shadeColor : bgBoxColor;
    ctx.beginPath();
    ctx.roundRect(pad, pad, boxW, boxH, 12);
    ctx.fill();
    ctx.strokeStyle = isLight ? '#64748b' : '#475569';
    ctx.lineWidth = 2;
    ctx.stroke();

    const cxA = 255;
    const cxB = 385;
    const cy = 185;
    const r = 112;

    // ระบายสีพื้นที่ตามตัวดำเนินการที่เลือก
    ctx.save();
    if (currentOp === 'union') {
      ctx.fillStyle = shadeColor;
      ctx.beginPath();
      ctx.arc(cxA, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cxB, cy, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (currentOp === 'intersect') {
      ctx.beginPath();
      ctx.arc(cxA, cy, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = shadeColor;
      ctx.beginPath();
      ctx.arc(cxB, cy, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (currentOp === 'diff_ab') {
      ctx.fillStyle = shadeColor;
      ctx.beginPath();
      ctx.arc(cxA, cy, r, 0, Math.PI * 2);
      ctx.fill();
      // ลบวงกลม B ออกด้วยสีพื้นหลัง
      ctx.fillStyle = bgBoxColor;
      ctx.beginPath();
      ctx.arc(cxB, cy, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (currentOp === 'diff_ba') {
      ctx.fillStyle = shadeColor;
      ctx.beginPath();
      ctx.arc(cxB, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = bgBoxColor;
      ctx.beginPath();
      ctx.arc(cxA, cy, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (currentOp === 'comp_a') {
      ctx.fillStyle = bgBoxColor;
      ctx.beginPath();
      ctx.arc(cxA, cy, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (currentOp === 'comp_b') {
      ctx.fillStyle = bgBoxColor;
      ctx.beginPath();
      ctx.arc(cxB, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // วาดเส้นขอบวงกลม A และ B
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(cxA, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(cxB, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // ป้ายชื่อ U, A, B
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = isLight ? '#0f172a' : '#f8fafc';
    ctx.fillText('U', pad + 14, pad + 26);

    ctx.fillStyle = '#38bdf8';
    ctx.fillText('เซต A', cxA - 72, cy - r - 10);

    ctx.fillStyle = '#f472b6';
    ctx.fillText('เซต B', cxB + 26, cy - r - 10);

    // แสดงสมาชิกแต่ละโซนบนแผนภาพ
    const textColor = isLight ? '#0f172a' : '#f8fafc';
    drawZoneElements(onlyA, cxA - 48, cy, textColor);
    drawZoneElements(bothAB, (cxA + cxB) / 2, cy, '#fbbf24');
    drawZoneElements(onlyB, cxB + 48, cy, textColor);

    // สมาชิกด้านนอกวงกลม (ใน U)
    if (outsideAB.length > 0) {
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = isLight ? '#475569' : '#94a3b8';
      ctx.fillText(`นอก A, B: ${outsideAB.join(', ')}`, pad + boxW - 14, pad + boxH - 14);
    }
  }

  function drawZoneElements(items, centerX, centerY, color) {
    if (items.length === 0) return;
    ctx.fillStyle = color;
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';

    // จัดเรียงเป็นบรรทัดละไม่เกิน 2 ตัว เพื่อไม่ให้ล้นวงกลม
    const lines = [];
    for (let i = 0; i < items.length; i += 2) {
      lines.push(items.slice(i, i + 2).join(', '));
    }
    const lineHeight = 20;
    const startY = centerY - ((lines.length - 1) * lineHeight) / 2 + 5;
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, centerX, startY + idx * lineHeight);
    });
  }

  // ==========================================
  // 5. EVENT LISTENERS & PRESETS
  // ==========================================
  document.querySelectorAll('.op-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.op-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentOp = btn.dataset.op;
      updateLab();
    });
  });

  [inputU, inputA, inputB].forEach(inp => {
    inp.addEventListener('input', updateLab);
  });

  document.getElementById('presetOverlapBtn').addEventListener('click', () => {
    inputU.value = '1, 2, 3, 4, 5, 6, 7, 8, 9, 10';
    inputA.value = '1, 2, 3, 4, 5';
    inputB.value = '4, 5, 6, 7, 8';
    updateLab();
  });

  document.getElementById('presetDisjointBtn').addEventListener('click', () => {
    inputU.value = '1, 2, 3, 4, 5, 6, 7, 8';
    inputA.value = '1, 3, 5';
    inputB.value = '2, 4, 6';
    updateLab();
  });

  document.getElementById('presetSubsetBtn').addEventListener('click', () => {
    inputU.value = '1, 2, 3, 4, 5, 6, 7, 8';
    inputA.value = '1, 2, 3, 4, 5, 6';
    inputB.value = '2, 4, 6';
    updateLab();
  });

  document.getElementById('randomSetBtn').addEventListener('click', () => {
    const uArr = Array.from({ length: 10 }, (_, i) => i + 1);
    const pickRandom = (count) => {
      const shuffled = [...uArr].sort(() => Math.random() - 0.5);
      return shuffled.slice(0, count).sort((a, b) => a - b);
    };
    inputU.value = uArr.join(', ');
    inputA.value = pickRandom(5).join(', ');
    inputB.value = pickRandom(5).join(', ');
    updateLab();
  });

  // ==========================================
  // 6. แบบฝึกหัดและโจทย์ปัญหาเซต (6 ข้อ)
  // ==========================================
  const quizItems = [
    {
      q: '1. กำหนดให้ A = {1, 2, 3, 4} และ B = {3, 4, 5, 6} ข้อใดคือ A ∩ B?',
      opts: ['{1, 2, 3, 4, 5, 6}', '{3, 4}', '{1, 2}', '{5, 6}'],
      ans: 1,
      exp: 'ถูกต้อง: อินเตอร์เซกชัน (A ∩ B) คือสมาชิกที่ซ้ำกันทั้งในเซต A และ B ซึ่งได้แก่ 3 และ 4'
    },
    {
      q: '2. กำหนดให้ A = {a, b, c} และ B = {b, c, d, e} ข้อใดคือ A ∪ B?',
      opts: ['{b, c}', '{a}', '{a, b, c, d, e}', '{d, e}'],
      ans: 2,
      exp: 'ถูกต้อง: ยูเนียน (A ∪ B) คือการนำสมาชิกทั้งหมดของ A และ B มารวมกัน โดยตัวที่ซ้ำเขียนเพียงครั้งเดียว'
    },
    {
      q: '3. กำหนดให้ A = {2, 4, 6, 8} และ B = {4, 8, 12} ข้อใดคือ A − B?',
      opts: ['{2, 6}', '{12}', '{4, 8}', '{2, 4, 6, 8, 12}'],
      ans: 0,
      exp: 'ถูกต้อง: A − B คือสมาชิกที่อยู่ใน A แต่ไม่อยู่ใน B (ตัด 4 และ 8 ที่ซ้ำกับ B ออก) เหลือ {2, 6}'
    },
    {
      q: '4. นักเรียนห้องหนึ่งมี 40 คน ชอบคณิตศาสตร์ 25 คน ชอบวิทยาศาสตร์ 20 คน และชอบทั้งสองวิชา 10 คน มีนักเรียนที่ชอบอย่างน้อยหนึ่งวิชากี่คน?',
      opts: ['45 คน', '35 คน', '30 คน', '5 คน'],
      ans: 1,
      exp: 'ถูกต้อง: ใช้สูตร n(A ∪ B) = n(A) + n(B) − n(A ∩ B) = 25 + 20 − 10 = 35 คน'
    },
    {
      q: '5. จากข้อ 4 มีนักเรียนที่ไม่ชอบทั้งคณิตศาสตร์และวิทยาศาสตร์กี่คน?',
      opts: ['5 คน', '10 คน', '15 คน', '0 คน'],
      ans: 0,
      exp: 'ถูกต้อง: นักเรียนทั้งหมด n(U) = 40 คน ชอบอย่างน้อยหนึ่งวิชา 35 คน ดังนั้นไม่ชอบเลย = 40 − 35 = 5 คน'
    },
    {
      q: '6. ถ้า B เป็นสับเซตของ A (B ⊂ A) ข้อใดกล่าวถูกต้องเสมอ?',
      opts: ['A ∩ B = A', 'A ∪ B = B', 'A ∩ B = B และ A ∪ B = A', 'B − A = A'],
      ans: 2,
      exp: 'ถูกต้อง: เมื่อวงกลม B อยู่ภายในวงกลม A ทั้งหมด ส่วนที่ซ้ำกันคือ B (A ∩ B = B) และเมื่อรวมกันจะได้ A (A ∪ B = A)'
    }
  ];

  const quizContainer = document.getElementById('quizContainer');
  const quizScoreBadge = document.getElementById('quizScoreBadge');
  let quizScore = 0;

  quizItems.forEach((item) => {
    const box = document.createElement('div');
    box.className = 'quiz-item';

    const qTitle = document.createElement('div');
    qTitle.className = 'quiz-q';
    qTitle.textContent = item.q;
    box.appendChild(qTitle);

    const optsDiv = document.createElement('div');
    optsDiv.className = 'quiz-opts';

    const expDiv = document.createElement('div');
    expDiv.className = 'quiz-exp hidden';
    expDiv.textContent = item.exp;

    item.opts.forEach((optText, oIdx) => {
      const btn = document.createElement('button');
      btn.className = 'q-opt';
      btn.textContent = optText;
      btn.addEventListener('click', () => {
        if (box.dataset.answered === '1') return;
        box.dataset.answered = '1';

        const allBtns = optsDiv.querySelectorAll('.q-opt');
        allBtns[item.ans].classList.add('correct');
        if (oIdx === item.ans) {
          quizScore++;
          quizScoreBadge.textContent = `คะแนน: ${quizScore} / ${quizItems.length}`;
        } else {
          btn.classList.add('wrong');
        }
        expDiv.classList.remove('hidden');
      });
      optsDiv.appendChild(btn);
    });

    box.appendChild(optsDiv);
    box.appendChild(expDiv);
    quizContainer.appendChild(box);
  });

  // สลับโหมด
  const modeTabs = document.querySelectorAll('.m-tab');
  const modeSections = document.querySelectorAll('.mode-section');
  modeTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      modeTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const target = 'mode-' + tab.dataset.mode;
      modeSections.forEach(sec => sec.classList.toggle('hidden', sec.id !== target));
    });
  });

  // เริ่มต้นทำงาน
  applyTheme(currentThemeIdx);
});
