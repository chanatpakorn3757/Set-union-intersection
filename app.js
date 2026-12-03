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
  // 2. ตัวแปรและ DOM ELEMENTS สำหรับห้องทดลองเวนน์
  // ==========================================
  let currentOp = 'union';
  const vennCanvas = document.getElementById('vennCanvas');
  const ctx = vennCanvas.getContext('2d');

  const inputU = document.getElementById('inputU');
  const inputA = document.getElementById('inputA');
  const inputB = document.getElementById('inputB');
  const vennShapeTag = document.getElementById('vennShapeTag');
  const opBadge = document.getElementById('opBadge');
  const resultBanner = document.getElementById('resultBanner');
  const cardinalityBox = document.getElementById('cardinalityBox');
  const setWarningBox = document.getElementById('setWarningBox');

  function parseElements(str) {
    const raw = str.split(',').map(s => s.trim()).filter(s => s !== '');
    return Array.from(new Set(raw));
  }

  function formatSet(arr) {
    return arr.length === 0 ? '∅ (เซตว่าง)' : `{ ${arr.join(', ')} }`;
  }

  // วิเคราะห์รูปแบบความสัมพันธ์ของเซต A และ B
  function detectVennRelation(A, B) {
    const onlyA = A.filter(x => !B.includes(x));
    const bothAB = A.filter(x => B.includes(x));
    const onlyB = B.filter(x => !A.includes(x));

    if (A.length > 0 && B.length > 0 && onlyA.length === 0 && onlyB.length === 0) {
      return 'equal'; // A = B
    }
    if (B.length > 0 && onlyB.length === 0 && onlyA.length > 0) {
      return 'b_subset_a'; // B ⊂ A
    }
    if (A.length > 0 && onlyA.length === 0 && onlyB.length > 0) {
      return 'a_subset_b'; // A ⊂ B
    }
    if (bothAB.length === 0) {
      return 'disjoint'; // A ∩ B = ∅
    }
    return 'overlap'; // เกี่ยวซ้อนกันบางส่วน
  }

  // ==========================================
  // 3. คำนวณความสัมพันธ์และวาดแผนภาพเวนน์
  // ==========================================
  function updateLab() {
    const rawU = parseElements(inputU.value);
    const rawA = parseElements(inputA.value);
    const rawB = parseElements(inputB.value);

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

    const onlyA = A.filter(x => !B.includes(x));
    const bothAB = A.filter(x => B.includes(x));
    const onlyB = B.filter(x => !A.includes(x));
    const outsideAB = U.filter(x => !A.includes(x) && !B.includes(x));

    const relation = detectVennRelation(A, B);
    const relationLabels = {
      overlap:    'รูปแบบแผนภาพ: เซตที่มีส่วนร่วมบางส่วน (Overlapping)',
      disjoint:   'รูปแบบแผนภาพ: เซตไม่มีส่วนร่วม (Disjoint: A ∩ B = ∅)',
      b_subset_a: 'รูปแบบแผนภาพ: B เป็นสับเซตแท้ของ A (B ⊂ A)',
      a_subset_b: 'รูปแบบแผนภาพ: A เป็นสับเซตแท้ของ B (A ⊂ B)',
      equal:      'รูปแบบแผนภาพ: เซตที่เท่ากันทุกประการ (A = B)'
    };
    vennShapeTag.textContent = relationLabels[relation];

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

    drawVennDiagram({ relation, onlyA, bothAB, onlyB, outsideAB });
  }

  // ==========================================
  // 4. วาดแผนภาพเวนน์ตามรูปทรงความสัมพันธ์ทั้ง 5 แบบ
  // ==========================================
  function drawVennDiagram({ relation, onlyA, bothAB, onlyB, outsideAB }) {
    const w = vennCanvas.width;
    const h = vennCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const isLight = document.documentElement.getAttribute('data-theme') === 'titanium';
    const shadeColor = isLight ? 'rgba(2, 132, 199, 0.28)' : 'rgba(56, 189, 248, 0.34)';
    const bgBoxColor = isLight ? '#f8fafc' : '#060d1f';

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

    // กำหนดพิกัดและรัศมีของวงกลม A และ B ตามความสัมพันธ์
    let cxA = 255, cyA = 188, rA = 110;
    let cxB = 385, cyB = 188, rB = 110;

    if (relation === 'disjoint') {
      cxA = 200; rA = 96;
      cxB = 440; rB = 96;
    } else if (relation === 'b_subset_a') {
      cxA = 320; rA = 122;
      cxB = 345; rB = 64;
    } else if (relation === 'a_subset_b') {
      cxA = 345; rA = 64;
      cxB = 320; rB = 122;
    } else if (relation === 'equal') {
      cxA = 320; rA = 112;
      cxB = 320; rB = 112;
    }

    // ระบายสีพื้นที่ตามตัวดำเนินการ
    ctx.save();
    if (currentOp === 'union') {
      ctx.fillStyle = shadeColor;
      ctx.beginPath();
      ctx.arc(cxA, cyA, rA, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cxB, cyB, rB, 0, Math.PI * 2);
      ctx.fill();
    } else if (currentOp === 'intersect') {
      ctx.beginPath();
      ctx.arc(cxA, cyA, rA, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = shadeColor;
      ctx.beginPath();
      ctx.arc(cxB, cyB, rB, 0, Math.PI * 2);
      ctx.fill();
    } else if (currentOp === 'diff_ab') {
      ctx.fillStyle = shadeColor;
      ctx.beginPath();
      ctx.arc(cxA, cyA, rA, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = bgBoxColor;
      ctx.beginPath();
      ctx.arc(cxB, cyB, rB, 0, Math.PI * 2);
      ctx.fill();
    } else if (currentOp === 'diff_ba') {
      ctx.fillStyle = shadeColor;
      ctx.beginPath();
      ctx.arc(cxB, cyB, rB, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = bgBoxColor;
      ctx.beginPath();
      ctx.arc(cxA, cyA, rA, 0, Math.PI * 2);
      ctx.fill();
    } else if (currentOp === 'comp_a') {
      ctx.fillStyle = bgBoxColor;
      ctx.beginPath();
      ctx.arc(cxA, cyA, rA, 0, Math.PI * 2);
      ctx.fill();
    } else if (currentOp === 'comp_b') {
      ctx.fillStyle = bgBoxColor;
      ctx.beginPath();
      ctx.arc(cxB, cyB, rB, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // วาดเส้นขอบวงกลม A และ B
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(cxA, cyA, rA, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#f472b6';
    if (relation === 'equal') ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(cxB, cyB, rB, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // ป้ายชื่อ U, A, B
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = isLight ? '#0f172a' : '#f8fafc';
    ctx.fillText('U', pad + 14, pad + 26);

    if (relation === 'equal') {
      ctx.fillStyle = '#38bdf8';
      ctx.textAlign = 'center';
      ctx.fillText('เซต A = เซต B', 320, cyA - rA - 10);
    } else if (relation === 'b_subset_a') {
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('เซต A', cxA - rA, cyA - rA + 16);
      ctx.fillStyle = '#f472b6';
      ctx.textAlign = 'center';
      ctx.fillText('เซต B', cxB, cyB - rB - 6);
    } else if (relation === 'a_subset_b') {
      ctx.fillStyle = '#f472b6';
      ctx.fillText('เซต B', cxB - rB, cyB - rB + 16);
      ctx.fillStyle = '#38bdf8';
      ctx.textAlign = 'center';
      ctx.fillText('เซต A', cxA, cyA - rA - 6);
    } else {
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('เซต A', cxA - 42, cyA - rA - 10);
      ctx.fillStyle = '#f472b6';
      ctx.fillText('เซต B', cxB + 4, cyB - rB - 10);
    }

    // วางตำแหน่งตัวเลขสมาชิกแต่ละโซนให้เหมาะกับรูปทรงแผนภาพ
    const textColor = isLight ? '#0f172a' : '#f8fafc';
    if (relation === 'disjoint') {
      drawZoneElements(onlyA, cxA, cyA, textColor);
      drawZoneElements(onlyB, cxB, cyB, textColor);
    } else if (relation === 'b_subset_a') {
      drawZoneElements(onlyA, cxA - 74, cyA, textColor);
      drawZoneElements(bothAB, cxB, cyB + 6, '#fbbf24');
    } else if (relation === 'a_subset_b') {
      drawZoneElements(onlyB, cxB - 74, cyB, textColor);
      drawZoneElements(bothAB, cxA, cyA + 6, '#fbbf24');
    } else if (relation === 'equal') {
      drawZoneElements(bothAB, 320, cyA, '#fbbf24');
    } else {
      drawZoneElements(onlyA, cxA - 48, cyA, textColor);
      drawZoneElements(bothAB, (cxA + cxB) / 2, cyA, '#fbbf24');
      drawZoneElements(onlyB, cxB + 48, cyB, textColor);
    }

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
  // 5. สร้างเนื้อหาโหมดที่ 2: ตัวอย่างโจทย์ปัญหา & วิธีทำละเอียด
  // ==========================================
  const wordProblems = [
    {
      tag: 'ตัวอย่างที่ 1 • โจทย์ 2 เซตพื้นฐาน (หา n(A ∪ B) และไม่เลือกเลย)',
      problem: 'จากการสำรวจนักเรียนชั้น ม.4 จำนวน 50 คน พบว่ามีผู้ชอบเล่นฟุตบอล 30 คน ชอบเล่นบาสเกตบอล 25 คน และชอบเล่นกีฬาทั้งสองชนิด 12 คน จงหาว่า (1) มีนักเรียนที่ชอบเล่นกีฬาอย่างน้อยหนึ่งชนิดกี่คน และ (2) มีนักเรียนที่ไม่ชอบเล่นกีฬาทั้งสองชนิดนี้เลยกี่คน',
      svg: `
        <svg viewBox="0 0 230 140" width="225" height="136">
          <rect x="6" y="6" width="218" height="128" rx="10" fill="rgba(56,189,248,0.06)" stroke="#64748b" stroke-width="1.5"/>
          <text x="15" y="23" fill="#94a3b8" font-size="11" font-weight="bold">U = 50</text>
          <circle cx="88" cy="72" r="44" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="2"/>
          <circle cx="142" cy="72" r="44" fill="rgba(244,114,182,0.22)" stroke="#f472b6" stroke-width="2"/>
          <text x="64" y="24" fill="#38bdf8" font-size="11" font-weight="bold">ฟุตบอล (A)</text>
          <text x="128" y="24" fill="#f472b6" font-size="11" font-weight="bold">บาสฯ (B)</text>
          <text x="70" y="76" fill="#f8fafc" font-size="13" font-weight="bold" text-anchor="middle">18</text>
          <text x="115" y="76" fill="#fbbf24" font-size="13" font-weight="bold" text-anchor="middle">12</text>
          <text x="160" y="76" fill="#f8fafc" font-size="13" font-weight="bold" text-anchor="middle">13</text>
          <text x="214" y="124" fill="#4ade80" font-size="11" font-weight="bold" text-anchor="end">นอกวง = 7</text>
        </svg>
      `,
      zones: [
        '• <strong>ส่วนซ้ำตรงกลาง (A ∩ B):</strong> 12 คน',
        '• <strong>ฟุตบอลอย่างเดียว (A − B):</strong> 30 − 12 = 18 คน',
        '• <strong>บาสเกตบอลอย่างเดียว (B − A):</strong> 25 − 12 = 13 คน',
        '• <strong>ไม่ชอบเลย ((A ∪ B)\'):</strong> 50 − 43 = 7 คน'
      ],
      steps: [
        '<strong>กำหนดเซต:</strong> ให้ U แทนนักเรียนทั้งหมด n(U) = 50, A แทนผู้ชอบฟุตบอล n(A) = 30, B แทนผู้ชอบบาสเกตบอล n(B) = 25 และชอบทั้งสองอย่าง n(A ∩ B) = 12',
        '<strong>หาจำนวนผู้ชอบอย่างน้อย 1 ชนิด n(A ∪ B):</strong><br>ใช้สูตร n(A ∪ B) = n(A) + n(B) − n(A ∩ B) = 30 + 25 − 12 = <strong>43 คน</strong>',
        '<strong>หาจำนวนผู้ที่ไม่ชอบทั้งสองชนิด:</strong><br>นำนักเรียนทั้งหมดลบด้วยผู้ที่ชอบอย่างน้อย 1 ชนิด = 50 − 43 = <strong>7 คน</strong>'
      ]
    },
    {
      tag: 'ตัวอย่างที่ 2 • โจทย์หาส่วนที่ซ้ำกันตรงกลาง n(A ∩ B)',
      problem: 'ร้านกาแฟแห่งหนึ่งสอบถามลูกค้า 80 คน พบว่าทุกคนสั่งเครื่องดื่มอย่างน้อย 1 รายการ โดยมีผู้สั่งกาแฟ 52 คน และสั่งชาเขียว 43 คน จงหาว่ามีลูกค้าที่สั่งทั้งกาแฟและชาเขียวพร้อมกันกี่คน',
      svg: `
        <svg viewBox="0 0 230 140" width="225" height="136">
          <rect x="6" y="6" width="218" height="128" rx="10" fill="rgba(56,189,248,0.06)" stroke="#64748b" stroke-width="1.5"/>
          <text x="15" y="23" fill="#94a3b8" font-size="11" font-weight="bold">U = 80 (นอกวง = 0)</text>
          <circle cx="88" cy="74" r="44" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="2"/>
          <circle cx="142" cy="74" r="44" fill="rgba(244,114,182,0.22)" stroke="#f472b6" stroke-width="2"/>
          <text x="62" y="25" fill="#38bdf8" font-size="11" font-weight="bold">กาแฟ (52)</text>
          <text x="128" y="25" fill="#f472b6" font-size="11" font-weight="bold">ชาเขียว (43)</text>
          <text x="68" y="78" fill="#f8fafc" font-size="13" font-weight="bold" text-anchor="middle">37</text>
          <text x="115" y="78" fill="#fbbf24" font-size="13" font-weight="bold" text-anchor="middle">x = 15</text>
          <text x="162" y="78" fill="#f8fafc" font-size="13" font-weight="bold" text-anchor="middle">28</text>
        </svg>
      `,
      zones: [
        '• <strong>คำสำคัญ "ทุกคนสั่งอย่างน้อย 1 รายการ":</strong> แปลว่า n(A ∪ B) = n(U) = 80',
        '• <strong>สั่งทั้งสองอย่าง (x):</strong> 15 คน',
        '• <strong>สั่งกาแฟอย่างเดียว:</strong> 52 − 15 = 37 คน',
        '• <strong>สั่งชาเขียวอย่างเดียว:</strong> 43 − 15 = 28 คน'
      ],
      steps: [
        '<strong>ตีความโจทย์:</strong> ลูกค้าทุกคนสั่งอย่างน้อย 1 อย่าง แสดงว่าไม่มีคนอยู่นอกวงกลม ดังนั้น n(A ∪ B) = 80',
        '<strong>ตั้งสมการจากสูตรยูเนียน:</strong><br>n(A ∪ B) = n(A) + n(B) − n(A ∩ B)<br>80 = 52 + 43 − x',
        '<strong>แก้สมการหา x:</strong><br>80 = 95 − x &nbsp;⇒&nbsp; x = 95 − 80 = <strong>15 คน</strong> (มีผู้สั่งทั้งกาแฟและชาเขียว 15 คน)'
      ]
    },
    {
      tag: 'ตัวอย่างที่ 3 • โจทย์หาจำนวนเฉพาะอย่างเดียว (ผลต่างเซต A − B)',
      problem: 'ในการสอบวิชาคณิตศาสตร์และภาษาอังกฤษของนักเรียน 60 คน มีผู้สอบผ่านคณิตศาสตร์ 38 คน สอบผ่านภาษาอังกฤษ 32 คน และมีผู้สอบตกทั้งสองวิชา 6 คน จงหาจำนวนนักเรียนที่สอบผ่านวิชาคณิตศาสตร์เพียงวิชาเดียว',
      svg: `
        <svg viewBox="0 0 230 140" width="225" height="136">
          <rect x="6" y="6" width="218" height="128" rx="10" fill="rgba(56,189,248,0.06)" stroke="#64748b" stroke-width="1.5"/>
          <text x="15" y="23" fill="#94a3b8" font-size="11" font-weight="bold">U = 60</text>
          <circle cx="88" cy="72" r="44" fill="rgba(74,222,128,0.28)" stroke="#4ade80" stroke-width="2"/>
          <circle cx="142" cy="72" r="44" fill="rgba(244,114,182,0.18)" stroke="#f472b6" stroke-width="2"/>
          <text x="64" y="24" fill="#4ade80" font-size="11" font-weight="bold">คณิต (38)</text>
          <text x="128" y="24" fill="#f472b6" font-size="11" font-weight="bold">อังกฤษ (32)</text>
          <text x="70" y="76" fill="#4ade80" font-size="13" font-weight="bold" text-anchor="middle">22</text>
          <text x="115" y="76" fill="#fbbf24" font-size="13" font-weight="bold" text-anchor="middle">16</text>
          <text x="160" y="76" fill="#f8fafc" font-size="13" font-weight="bold" text-anchor="middle">16</text>
          <text x="214" y="124" fill="#f87171" font-size="11" font-weight="bold" text-anchor="end">ตกทั้งคู่ = 6</text>
        </svg>
      `,
      zones: [
        '• <strong>สอบผ่านอย่างน้อย 1 วิชา n(M ∪ E):</strong> 60 − 6 = 54 คน',
        '• <strong>สอบผ่านทั้ง 2 วิชา n(M ∩ E):</strong> (38 + 32) − 54 = 16 คน',
        '• <strong>ผ่านคณิตอย่างเดียว (M − E):</strong> 38 − 16 = 22 คน'
      ],
      steps: [
        '<strong>หาจำนวนผู้สอบผ่านอย่างน้อย 1 วิชา:</strong><br>จากทั้งหมด 60 คน มีผู้ตกทั้ง 2 วิชา 6 คน ดังนั้น n(M ∪ E) = 60 − 6 = 54 คน',
        '<strong>หาจำนวนผู้สอบผ่านทั้ง 2 วิชา n(M ∩ E):</strong><br>54 = 38 + 32 − n(M ∩ E) &nbsp;⇒&nbsp; n(M ∩ E) = 70 − 54 = 16 คน',
        '<strong>หาผู้ที่ผ่านคณิตศาสตร์เพียงวิชาเดียว n(M − E):</strong><br>นำผู้ผ่านคณิตทั้งหมดลบด้วยผู้ที่ผ่านทั้ง 2 วิชา = 38 − 16 = <strong>22 คน</strong>'
      ]
    },
    {
      tag: 'ตัวอย่างที่ 4 • โจทย์ประยุกต์ 3 เซต (เติมจากส่วนซ้ำตรงกลางสุดก่อน)',
      problem: 'สำรวจความชอบผลไม้ 3 ชนิด (ส้ม, แอปเปิล, องุ่น) ของนักเรียน 100 คน พบว่า ชอบส้ม 50 คน, แอปเปิล 45 คน, องุ่น 40 คน, ชอบส้มและแอปเปิล 20 คน, ชอบส้มและองุ่น 15 คน, ชอบแอปเปิลและองุ่น 12 คน และชอบทั้ง 3 ชนิด 5 คน จงหาว่ามีผู้ชอบผลไม้อย่างน้อย 1 ชนิดกี่คน',
      svg: `
        <svg viewBox="0 0 230 150" width="225" height="145">
          <rect x="6" y="6" width="218" height="138" rx="10" fill="rgba(56,189,248,0.06)" stroke="#64748b" stroke-width="1.5"/>
          <circle cx="95" cy="62" r="38" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="1.8"/>
          <circle cx="135" cy="62" r="38" fill="rgba(244,114,182,0.18)" stroke="#f472b6" stroke-width="1.8"/>
          <circle cx="115" cy="96" r="38" fill="rgba(74,222,128,0.18)" stroke="#4ade80" stroke-width="1.8"/>
          <text x="78" y="54" fill="#f8fafc" font-size="11" font-weight="bold" text-anchor="middle">20</text>
          <text x="152" y="54" fill="#f8fafc" font-size="11" font-weight="bold" text-anchor="middle">18</text>
          <text x="115" y="116" fill="#f8fafc" font-size="11" font-weight="bold" text-anchor="middle">18</text>
          <text x="115" y="52" fill="#cbd5e1" font-size="10" font-weight="bold" text-anchor="middle">15</text>
          <text x="94" y="84" fill="#cbd5e1" font-size="10" font-weight="bold" text-anchor="middle">10</text>
          <text x="136" y="84" fill="#cbd5e1" font-size="10" font-weight="bold" text-anchor="middle">7</text>
          <text x="115" y="73" fill="#fbbf24" font-size="12" font-weight="bold" text-anchor="middle">5</text>
          <text x="15" y="22" fill="#38bdf8" font-size="10" font-weight="bold">ส้ม(A)</text>
          <text x="180" y="22" fill="#f472b6" font-size="10" font-weight="bold">แอปเปิล(B)</text>
          <text x="15" y="136" fill="#4ade80" font-size="10" font-weight="bold">องุ่น(C)</text>
        </svg>
      `,
      zones: [
        '• <strong>ซ้ำทั้ง 3 ชนิด (ตรงกลางสุด):</strong> 5 คน',
        '• <strong>ซ้ำทีละ 2 ชนิด (หัก 5 ออก):</strong> (20−5)=15, (15−5)=10, (12−5)=7',
        '• <strong>ชอบอย่างเดียว:</strong> ส้ม = 20, แอปเปิล = 18, องุ่น = 18'
      ],
      steps: [
        '<strong>วิธีที่ 1 (ใช้สูตร 3 เซต):</strong><br>n(A ∪ B ∪ C) = n(A) + n(B) + n(C) − n(A ∩ B) − n(A ∩ C) − n(B ∩ C) + n(A ∩ B ∩ C)',
        '<strong>แทนค่าลงในสูตร:</strong><br>n(A ∪ B ∪ C) = 50 + 45 + 40 − 20 − 15 − 12 + 5',
        '<strong>คำนวณผลลัพธ์:</strong><br>= 135 − 47 + 5 = <strong>93 คน</strong> (และมีคนที่ไม่ชอบผลไม้ทั้ง 3 ชนิดเลย 100 − 93 = 7 คน)'
      ]
    }
  ];

  const examplesContainer = document.getElementById('examplesContainer');
  wordProblems.forEach((ex, idx) => {
    const card = document.createElement('div');
    card.className = 'example-card';

    card.innerHTML = `
      <div><span class="ex-badge">${ex.tag}</span></div>
      <div class="ex-problem-text">${ex.problem}</div>
      <div class="ex-visual-row">
        <div class="ex-svg-box">${ex.svg}</div>
        <div class="ex-zone-list">
          <strong style="color:var(--accent);">สรุปตัวเลขในแต่ละโซนแผนภาพ:</strong><br>
          ${ex.zones.join('<br>')}
        </div>
      </div>
      <div class="ex-actions">
        <button class="btn primary-action toggle-sol-btn">📖 แสดงวิธีทำและคำอธิบายทีละขั้น</button>
      </div>
      <div class="ex-solution-box hidden">
        <strong>ขั้นตอนการวิเคราะห์และคำนวณ:</strong>
        <ol>
          ${ex.steps.map(st => `<li>${st}</li>`).join('')}
        </ol>
      </div>
    `;

    const toggleBtn = card.querySelector('.toggle-sol-btn');
    const solBox = card.querySelector('.ex-solution-box');
    toggleBtn.addEventListener('click', () => {
      const isHidden = solBox.classList.toggle('hidden');
      toggleBtn.textContent = isHidden
        ? '📖 แสดงวิธีทำและคำอธิบายทีละขั้น'
        : '🔼 ซ่อนวิธีทำ';
    });

    examplesContainer.appendChild(card);
  });

  // ==========================================
  // 6. สร้างการ์ดรูปแบบแผนภาพเวนน์ทั้ง 4 ลักษณะในโหมดที่ 3
  // ==========================================
  const vennPatternsInfo = [
    {
      title: '1. เซตที่มีส่วนร่วมบางส่วน (Overlapping Sets)',
      desc: 'ใช้เมื่อเซต A และ B มีสมาชิกบางตัวซ้ำกัน แต่ไม่ซ้ำกันทั้งหมด (A ∩ B ≠ ∅) เขียนวงกลมทั้งสองเกี่ยวซ้อนกันตรงกลาง',
      svg: `<svg viewBox="0 0 200 100" width="190" height="95"><rect x="4" y="4" width="192" height="92" rx="8" fill="rgba(56,189,248,0.05)" stroke="#64748b"/><circle cx="80" cy="52" r="32" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="2"/><circle cx="120" cy="52" r="32" fill="rgba(244,114,182,0.22)" stroke="#f472b6" stroke-width="2"/><text x="64" y="56" fill="#f8fafc" font-size="11" font-weight="bold">A</text><text x="130" y="56" fill="#f8fafc" font-size="11" font-weight="bold">B</text></svg>`
    },
    {
      title: '2. เซตไม่มีส่วนร่วม (Disjoint Sets)',
      desc: 'ใช้เมื่อเซต A และ B ไม่มีสมาชิกตัวใดซ้ำกันเลย (A ∩ B = ∅) เขียนวงกลมทั้งสองแยกห่างออกจากกันอย่างชัดเจน',
      svg: `<svg viewBox="0 0 200 100" width="190" height="95"><rect x="4" y="4" width="192" height="92" rx="8" fill="rgba(56,189,248,0.05)" stroke="#64748b"/><circle cx="62" cy="52" r="30" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="2"/><circle cx="138" cy="52" r="30" fill="rgba(244,114,182,0.22)" stroke="#f472b6" stroke-width="2"/><text x="58" y="56" fill="#f8fafc" font-size="11" font-weight="bold">A</text><text x="134" y="56" fill="#f8fafc" font-size="11" font-weight="bold">B</text></svg>`
    },
    {
      title: '3. สับเซตแท้ (Proper Subset : B ⊂ A)',
      desc: 'ใช้เมื่อสมาชิกทุกตัวของเซต B อยู่ในเซต A ทั้งหมด แต่ A มีสมาชิกอื่นเพิ่มอีก เขียนวงกลม B ซ้อนอยู่ภายในวงกลม A',
      svg: `<svg viewBox="0 0 200 100" width="190" height="95"><rect x="4" y="4" width="192" height="92" rx="8" fill="rgba(56,189,248,0.05)" stroke="#64748b"/><circle cx="100" cy="52" r="38" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="2"/><circle cx="110" cy="54" r="20" fill="rgba(244,114,182,0.28)" stroke="#f472b6" stroke-width="2"/><text x="72" y="45" fill="#38bdf8" font-size="11" font-weight="bold">A</text><text x="106" y="58" fill="#f8fafc" font-size="11" font-weight="bold">B</text></svg>`
    },
    {
      title: '4. เซตที่เท่ากัน (Equal Sets : A = B)',
      desc: 'ใช้เมื่อเซต A และเซต B มีสมาชิกเหมือนกันทุกตัว เขียนวงกลมทั้งสองทับซ้อนกันเป็นวงเดียวสนิท',
      svg: `<svg viewBox="0 0 200 100" width="190" height="95"><rect x="4" y="4" width="192" height="92" rx="8" fill="rgba(56,189,248,0.05)" stroke="#64748b"/><circle cx="100" cy="52" r="34" fill="rgba(251,191,36,0.22)" stroke="#38bdf8" stroke-width="2.5"/><circle cx="100" cy="52" r="34" fill="none" stroke="#f472b6" stroke-width="2.5" stroke-dasharray="6 4"/><text x="100" y="56" fill="#fbbf24" font-size="11" font-weight="bold" text-anchor="middle">A = B</text></svg>`
    }
  ];

  const vennTypesGrid = document.getElementById('vennTypesGrid');
  vennPatternsInfo.forEach(item => {
    const div = document.createElement('div');
    div.className = 'venn-type-card';
    div.innerHTML = `
      <h4>${item.title}</h4>
      <div style="text-align:center;">${item.svg}</div>
      <p>${item.desc}</p>
    `;
    vennTypesGrid.appendChild(div);
  });

  // ==========================================
  // 7. EVENT LISTENERS & PRESETS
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

  document.getElementById('presetEqualBtn').addEventListener('click', () => {
    inputU.value = '1, 2, 3, 4, 5, 6, 7, 8';
    inputA.value = '2, 4, 6, 8';
    inputB.value = '8, 6, 4, 2';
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
  // 8. แบบฝึกหัดและโจทย์ปัญหาเซต (6 ข้อ)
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
      q: '6. ถ้า B เป็นสับเซตแท้ของ A (B ⊂ A) แผนภาพเวนน์-ออยเลอร์จะมีลักษณะอย่างไร?',
      opts: ['วงกลม A และ B แยกห่างจากกัน', 'วงกลม B อยู่ภายในวงกลม A ทั้งหมด', 'วงกลม A อยู่ภายในวงกลม B', 'วงกลมทั้งสองเกี่ยวซ้อนกันเพียงบางส่วน'],
      ans: 1,
      exp: 'ถูกต้อง: เมื่อสมาชิกทุกตัวของ B อยู่ใน A ทั้งหมด วงกลม B จะซ้อนอยู่ภายในวงกลม A'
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
