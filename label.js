/*HINTS-LABEL*/
(() => {
  const VERSI = '1.6';
  let asli = null, tunda = 0, terakhir = 0;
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
  const rapi = x => x.replace(/\s+/g, ' ').trim();
  // [rm, nama]; nama dari judul h1 bila ada, selain itu teks sebelum "RM"
  const baca = h => {
    const teks = rapi(h.parentElement.textContent);
    const rm = teks.match(/RM ?[:.] ?(\d+)/);
    if (!rm) return null;
    const judul = h.parentElement.querySelector('h1');
    let nama = judul ? rapi(judul.textContent) : '';
    if (!nama) nama = rapi(teks.slice(0, rm.index).split('Nama & No RM. Pasien').pop());
    nama = nama.split(/ ?RM ?[:.]/)[0].slice(0, 90);
    return nama.length > 1 ? [rm[1], nama] : null;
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
        + ' terbaca=' + /RM\s*[:.]\s*\d+/.test(h.parentElement.textContent)
        + ' nama=' + !!baca(h) + ' h1=' + !!h.parentElement.querySelector('h1')
        + ' panjang=' + h.parentElement.textContent.length
        + ' tengah=' + (t ? t.tagName + '.' + String(t.className).slice(0, 40) : '-');
    }).join(' | ') || 'kolom nama tidak ditemukan';
  // ikon tab: 2 huruf nama, warna dari RM (tetap terbaca saat tab sempit)
  let ikon = null, ikonAsli = [], rmIkon = '';
  const pasangIkon = (nama, rm) => {
    if (ikon && rmIkon === rm && ikon.isConnected) return;
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d');
    g.fillStyle = 'hsl(' + (Number(rm) * 137 % 360) + ',75%,30%)';
    g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#fff'; g.font = 'bold 21px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(nama.slice(0, 2).toUpperCase(), 16, 17);
    if (ikon) ikon.remove();
    else { ikonAsli = [...document.querySelectorAll('link[rel~="icon"]')]; ikonAsli.forEach(l => l.remove()); }
    ikon = document.createElement('link');
    ikon.rel = 'icon'; ikon.href = c.toDataURL(); rmIkon = rm;
    document.head.appendChild(ikon);
  };
  const lepasIkon = () => {
    if (!ikon) return;
    ikon.remove(); ikon = null;
    if (ikonAsli.length) ikonAsli.forEach(l => document.head.appendChild(l));
    else {
      const l = document.createElement('link'); l.rel = 'icon'; l.href = '/favicon.ico';
      document.head.appendChild(l);
    }
  };
  const cek = () => {
    const ada = new Map();
    for (const h of document.querySelectorAll('div.sidebar_label')) {
      if (h.textContent.trim() !== 'Nama & No RM. Pasien') continue;
      const area = h.closest('.container-fluid');
      if (!area || !terlihat(area)) continue;
      const p = baca(h);
      if (p) ada.set(p[0], p[1]);
    }
    let b = document.getElementById('lbl-pasien');
    if (!ada.size) {
      if (b) b.remove();
      lepasIkon();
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
    let judul = t;
    if (ada.size === 1) {
      const [rm, n] = [...ada][0];
      const nama = n.replace(/^(Tn|Ny|Nn|An|By|Sdri|Sdr)\b\.?\s*/i, '') || n;
      judul = nama + ' · RM ' + rm;
      pasangIkon(nama, rm);
    } else lepasIkon();
    if (document.title !== judul) { if (asli === null) asli = document.title; document.title = judul; }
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
  // HINTS bisa membatalkan timer halaman, jadi pemicu tidak boleh bergantung pada timer saja
  const jalan = () => { terakhir = Date.now(); cek(); };
  const picu = () => {
    if (Date.now() - terakhir > 200) jalan();
    clearTimeout(tunda); tunda = setTimeout(jalan, 250);
  };
  new MutationObserver(picu).observe(document.body, { subtree: true, childList: true, attributes: true });
  for (const e of ['click', 'keyup', 'scroll', 'resize', 'focus', 'mouseover']) addEventListener(e, picu, true);
  setInterval(cek, 1000);
  cek();
})();
