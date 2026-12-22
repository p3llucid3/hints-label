/*HINTS-LABEL*/
(() => {
  const VERSI = '1.2';
  let asli = null, antre = false;
  // terlihat = minimal satu titik area rekam pasien benar-benar tampil di layar
  const terlihat = el => {
    const r = el.getBoundingClientRect();
    const x1 = Math.max(r.left, 0), x2 = Math.min(r.right, innerWidth);
    const y1 = Math.max(r.top, 0), y2 = Math.min(r.bottom, innerHeight);
    if (x2 <= x1 || y2 <= y1) return false;
    const p = [.05, .2, .35, .5, .65, .8, .95];
    return p.some(a => p.some(b => {
      const h = document.elementFromPoint(x1 + (x2 - x1) * a, y1 + (y2 - y1) * b);
      return h && el.contains(h);
    }));
  };
  // diagnosa untuk laporan: hanya info teknis, tanpa isi halaman
  const diag = () => [...document.querySelectorAll('div.sidebar_label')]
    .filter(h => h.textContent.trim() === 'Nama & No RM. Pasien')
    .map((h, i) => {
      const area = h.closest('.container-fluid');
      if (!area) return i + ': area tidak ada';
      const r = area.getBoundingClientRect();
      const x = (Math.max(r.left, 0) + Math.min(r.right, innerWidth)) / 2;
      const y = (Math.max(r.top, 0) + Math.min(r.bottom, innerHeight)) / 2;
      const t = document.elementFromPoint(x, y);
      return i + ': kotak ' + [r.left, r.top, r.width, r.height].map(Math.round).join(',')
        + ' terlihat=' + terlihat(area)
        + ' terbaca=' + /RM\s*:\s*\d+/.test(h.parentElement.textContent)
        + ' tengah=' + (t ? t.tagName + '.' + String(t.className).slice(0, 40) : '-');
    }).join(' | ') || 'kolom nama tidak ditemukan';
  const cek = () => {
    const ada = new Map();
    for (const h of document.querySelectorAll('div.sidebar_label')) {
      if (h.textContent.trim() !== 'Nama & No RM. Pasien') continue;
      const area = h.closest('.container-fluid');
      if (!area || !terlihat(area)) continue;
      const m = h.parentElement.textContent.match(/Nama & No RM\. Pasien\s*([\s\S]{2,90}?)\s*RM\s*:\s*(\d+)/);
      if (m) ada.set(m[2], m[1].replace(/\s+/g, ' ').trim());
    }
    let b = document.getElementById('lbl-pasien');
    if (!ada.size) {
      if (b) b.remove();
      if (asli !== null) { document.title = asli; asli = null; }
      return;
    }
    const t = ada.size === 1 ? [...ada].map(([rm, n]) => n + ' · RM ' + rm)[0] : '? Lebih dari 1 pasien - cek layar';
    if (!b) {
      b = document.createElement('div');
      b.id = 'lbl-pasien';
      b.style.cssText = 'position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:2147483647;background:#ffd600;color:#000;font:bold 15px sans-serif;padding:4px 16px;border-radius:0 0 8px 8px;pointer-events:none;white-space:nowrap';
      document.body.appendChild(b);
    }
    if (b.textContent !== t) b.textContent = t;
    if (document.title !== t) { if (asli === null) asli = document.title; document.title = t; }
  };
  // tombol lapor: menyalin info teknis saja, tanpa nama/RM
  const tombol = document.createElement('button');
  tombol.type = 'button';
  tombol.textContent = 'Lapor label';
  tombol.style.cssText = 'position:fixed;left:4px;bottom:4px;z-index:2147483647;font:11px sans-serif;padding:2px 8px;border:1px solid #888;border-radius:6px;background:#fff;color:#000;opacity:.8;cursor:pointer';
  tombol.addEventListener('click', e => {
    e.preventDefault(); e.stopPropagation();
    const ket = prompt('Apa masalahnya? (jangan tulis nama / RM pasien)');
    if (ket === null) return;
    const teks = [
      'LAPORAN HINTS Label v' + VERSI,
      'Waktu: ' + new Date().toLocaleString('id-ID'),
      'Halaman: ' + (new URLSearchParams(location.search).get('option') || location.pathname),
      'Layar: ' + innerWidth + 'x' + innerHeight,
      'Label tampil: ' + (document.getElementById('lbl-pasien') ? 'ya' : 'tidak'),
      'Kolom nama di halaman: ' + document.querySelectorAll('div.sidebar_label').length,
      'Diagnosa: ' + diag(),
      'Keterangan: ' + ket.replace(/\d{5,}/g, '[angka]')
    ].join('\n');
    const t = document.createElement('textarea');
    t.value = teks; document.body.appendChild(t); t.select();
    const ok = document.execCommand('copy'); t.remove();
    if (ok) alert('Laporan tersalin. Tempel ke chat Claude.');
    else prompt('Salin teks ini lalu tempel ke chat Claude:', teks);
  });
  document.body.appendChild(tombol);
  const picu = () => { if (antre) return; antre = true; setTimeout(() => { antre = false; cek(); }, 200); };
  new MutationObserver(picu).observe(document.body, { subtree: true, childList: true, attributes: true });
  setInterval(cek, 1000);
  cek();
})();
