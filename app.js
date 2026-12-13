let S = {
  half: 100,
  play: 150,
  play90: 225,
  play120: 280,
  masa: 8,
  prod: [
    { n: 'Çay', f: 25, a: '' },
    { n: 'Türk kahvesi', f: 70, a: '' },
    { n: 'Meyve suyu', f: 45, a: '200 ml' },
    { n: 'Tost', f: 120, a: 'Kaşarlı' }
  ],
  kids: [],
  kidsLog: [],
  bills: {},
  sales: []
};

try {
  S = Object.assign(S, JSON.parse(localStorage.ecela || '{}'));
} catch (e) {}

if (!Number.isFinite(Number(S.play90)) || Number(S.play90) <= 0) {
  S.play90 = (Number(S.play) || 150) + (Number(S.half) || 100);
}
if (!Number.isFinite(Number(S.play120)) || Number(S.play120) <= 0) {
  S.play120 = (Number(S.play) || 150) * 2;
}

S.kidsLog = S.kidsLog || [];
S.open = S.open || {};

let tab = 'Anasayfa';
let area = 'o';
let sel = 0;
let arm = '';
let kidTab = 'ok';
let kidSearch = '';
let repMode = 'day';
let repStart = '';
let repEnd = '';

let kidQName = '';
let kidQParent = '';
let kidQPhone = '';
let kidQAge = '';
let kidQMin = '';

const $ = id => document.getElementById(id);

const num = v => {
  const s = String(v ?? '').trim().replace(/\s+/g, '').replace(',', '.');
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
};

const tl = n => Number(n || 0).toLocaleString('tr-TR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
}) + ' ₺';

const esc = s => String(s).replace(/[&<>"]/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;'
}[c]));

const hm = t => new Date(t).toLocaleTimeString('tr-TR', {
  hour: '2-digit',
  minute: '2-digit'
});

const durFmt = m => {
  const v = Math.max(0, Number(m || 0));
  const h = (v / 60) | 0;
  const rem = v % 60;
  return h ? `${h} sa ${rem} dk (${v} dk)` : `${v} dk`;
};

const fee = d => {
  const m = Number(d);
  if (m === 30) return S.half;
  if (m === 90) return S.play90;
  if (m === 120) return S.play120;
  return S.play;
};

const total = l => l.reduce((a, x) => a + x.f * x.q, 0);
const bill = m => S.bills[m] || (S.bills[m] = []);

const add = (m, n, f) => {
  const x = bill(m).find(item => item.n == n && item.f == f);
  if (x) {
    x.q++;
  } else {
    bill(m).push({ n, f, q: 1 });
  }
};

S.kids.forEach(k => {
  if (!k.id) {
    k.id = k.s;
    if (!k.m) add('k' + k.id, 'Oyun', k.f);
  }
});

// Onay ve Son Uyarı Pencereleri
let pend, pend2;

const setDcLabels = (okTxt = 'Onayla', canTxt = 'Vazgeç') => {
  const okBtn = $('ok');
  const dcEl = $('dc');
  if (okBtn) okBtn.textContent = okTxt;
  if (okBtn) okBtn.classList.toggle('cancel-acc', okTxt === 'Sil');
  const canBtn = dcEl && dcEl.querySelector('[data-a="cancel"]');
  if (canBtn) canBtn.textContent = canTxt;
};

const ask = (m, fn, okTxt = 'Onayla', canTxt = 'Vazgeç') => {
  setDcLabels(okTxt, canTxt);
  $('dct').textContent = m;
  pend = fn;
  $('dc').showModal();
};

const askFinal = (htmlBody, fn) => {
  pend2 = fn;
  if ($('dc2-body')) $('dc2-body').innerHTML = htmlBody;
  if ($('dc2')) {
    $('dc2').showModal();
  } else if (fn) {
    fn();
  }
};

if ($('ok')) {
  $('ok').onclick = () => {
    $('dc').close();
    setDcLabels();
    if (pend) pend();
  };
}

if ($('dc2-ok')) {
  $('dc2-ok').onclick = () => {
    if ($('dc2')) $('dc2').close();
    if (pend2) pend2();
  };
}

if ($('dc')) {
  $('dc').addEventListener('close', () => setDcLabels());
}

// Fiş Gösterimi ve Yazdırma
function fis(ad, l, t) {
  $('fis').innerHTML = `
  <div class="fis-paper">
    <img class="fis-logo" src="image/logo/genel-logo-beyaz.jpeg" alt="ecela">
    <div class="fis-bilgi">
      <b>${esc(ad)}</b>
      <span>${new Date(t).toLocaleString('tr-TR')}</span>
    </div>
    ${l.map(x => `
      <div class="fis-satir">
        <span>${x.q} × ${esc(x.n)} (${tl(x.f)})</span>
        <b>${tl(x.f * x.q)}</b>
      </div>`).join('')}
    <div class="fis-toplam"><span>Toplam</span><span>${tl(total(l))}</span></div>
    <p class="fis-not">Teşekkür ederiz, yine bekleriz!<br><small>Mali değeri yoktur.</small></p>
  </div>
`;

  $('fisb').innerHTML =
    (location.protocol == 'file:'
      ? '<button type="button" class="p" onclick="$(\'print\').innerHTML=$(\'fis\').innerHTML;window.print()">Yazdır</button>'
      : '<small>Yazdırma, bilgisayara indirilen sürümde çalışır.</small>') +
    '<button type="button" data-a="cancel">Kapat</button>';

  $('dfis').showModal();
}

// Güncelleme Durumu (Electron Köprüsü)
const upd = { cur: '', msg: '', ok: false };
const say = m => {
  upd.msg = m;
  const e = $('upmsg');
  if (e) e.textContent = m;
};

if (window.ecela) {
  window.ecela.version().then(v => {
    upd.cur = v;
    render();
  });
  window.ecela.onProgress(p => say('İndiriliyor: %' + p));
}

// Kaydetme ve Hesap İşlemleri
function save() {
  try {
    localStorage.ecela = JSON.stringify(S);
  } catch (e) {}
  render();
}

const sale = (key, ad) => {
  const l = bill(key);
  if (l.length) {
    S.sales.push({ t: Date.now(), f: total(l), ad, l });
  }
  delete S.bills[key];
};

const dropAcc = (key, isMasa) => {
  delete S.bills[key];
  if (isMasa) delete S.open[key];
  if (sel == key) sel = 0;
};

const buildFinalWarnHtml = (title, metaLines, l) => {
  const linesHtml = l && l.length
    ? l.map(x => `<div class="line"><span>${x.q} × ${esc(x.n)}</span><span><b>${tl(x.f * x.q)}</b></span></div>`).join('')
    : '<small>Adisyonda kalem bulunmuyor.</small>';

  return `
    <p><b>${esc(title)}</b> hesabı satışa veya çocuk süresine işlenmeden kalıcı olarak silinecektir.</p>
    ${metaLines ? `<p><small>${metaLines}</small></p>` : ''}
    <div class="warn-bill-box">
      <b>Adisyon İçeriği</b>
      ${linesHtml}
      <div class="line"><b>Toplam Tutar</b><b>${tl(total(l || []))}</b></div>
    </div>
  `;
};

const logKidClose = (k, nowTs) => {
  const addMins = Math.max(1, Math.round(((k.e || nowTs) - (k.s || nowTs)) / 60000));
  const nKey = String(k.n || '').trim().toLocaleLowerCase('tr-TR');
  const vKey = String(k.v || '').trim().toLocaleLowerCase('tr-TR');

  let row = S.kidsLog.find(x =>
    String(x.n || '').trim().toLocaleLowerCase('tr-TR') === nKey &&
    String(x.v || '').trim().toLocaleLowerCase('tr-TR') === vKey
  );

  if (!row) {
    row = {
      id: Date.now() + Math.random(),
      n: k.n || '',
      y: k.y || '',
      v: k.v || '',
      t: k.t || '',
      mins: 0,
      lastAt: nowTs
    };
    S.kidsLog.push(row);
  }

  row.y = k.y || row.y;
  row.t = k.t || row.t;
  row.mins = (Number(row.mins) || 0) + addMins;
  row.lastAt = nowTs;
};

const btn = (a, l, c = '') =>
  `<button type="button" class="${c}" data-a="${a}">${arm == a ? 'Onayla: ' + l : l}</button>`;

const inp = (n, p, t = 'text', req = 'required') =>
  `<input name="${n}" placeholder="${p}" aria-label="${p}" type="${t == 'number' ? 'text' : t}" ${
    t == 'number' ? 'inputmode="decimal" pattern="[0-9]+([,][0-9]{1,2})?"' : ''
  } ${req}>`;

// Adisyon Modal İçeriğini Eşitleme
function syncAdisyon() {
  const d = $('dadisyon');
  const box = $('adisyon-body');
  if (!d || !box) return;

  const masalar = [...Array(S.masa)].map((_, i) => i + 1);
  const open = masalar.filter(m => m in S.open || (S.bills[m] || []).length);
  const kid = S.kids.find(k => 'k' + k.id == sel);
  const ok = area && (area == 'o' ? kid : open.includes(sel));

  if (!ok) {
    if (d.open) d.close();
    return;
  }

  const l = bill(sel);
  const counts = {};
  (S.sales || []).forEach(s =>
    (s.l || []).forEach(u => {
      counts[u.n] = (counts[u.n] || 0) + (u.q || 1);
    })
  );

  const ranked = S.prod
    .map((p, i) => ({ p, i, c: counts[p.n] || 0 }))
    .sort((a, b) => b.c - a.c || a.i - b.i);

  const top5 = ranked.slice(0, 5);
  const rest = ranked.slice(5);
  const pool = rest.length ? rest : ranked;
  const visCount = Math.min(Math.max(pool.length, 2), 10);

  box.innerHTML = `
    <h2>${kid ? esc(kid.n) : 'Masa ' + sel} adisyonu</h2>
    <div class="card">
      ${
        l.map((x, i) => `
          <div class="line">
          <span>${x.q} × ${esc(x.n)} (${tl(x.f)})</span>
          <span class="ad-sag">
            <b>${tl(x.f * x.q)}</b>
            <button type="button" class="ad-x" data-a="del|${i}" aria-label="Çıkar">✕</button>
          </span>
        </div>
        `).join('') || '<small>Aşağıdan ürün ekleyin.</small>'
      }
      <h2>Toplam: ${tl(total(l))}</h2>
      <div class="row">
        ${l.length ? btn('fis', '🧾 Fiş') : ''}
        ${kid ? '' : btn('close|' + sel, 'Hesabı kapat', 'p')}
      </div>
    </div>

    <h2>En çok satılan ürünler</h2>
    <div class="row">
      ${top5.map(({ p, i }) => btn('add|' + i, esc(p.n) + ', ' + tl(p.f))).join('') || '<small>Ürün yok.</small>'}
    </div>

    <h2>Diğer Ürünler</h2>
    <div class="other-row">
      <select id="other-prod" class="other-select" data-rows="${visCount}" aria-label="Diğer Ürünler">
        <option value="">Diğer Ürünler seçin...</option>
        ${pool.map(({ p, i }) => `<option value="${i}">${esc(p.n)} — ${tl(p.f)}</option>`).join('')}
      </select>
      <button type="button" class="p" data-a="addsel">Ekle</button>
    </div>

    <h2>Listede olmayan ürün</h2>
    <form id="quick" class="quick-form">
      ${inp('n', 'Ürün adı')}
      ${inp('f', 'Fiyat', 'number')}
      <button class="p">Kaydet ve adisyona ekle</button>
    </form>
        <hr class="card-div">
    <div class="adisyon-cancel">
      ${btn(kid ? 'cancelkid|' + S.kids.indexOf(kid) : 'cancelmasa|' + sel, 'İptal/Sil', 'cancel-acc')}
    </div>
  `;
}

let prodSearch = '';

let prodEdit = -1;

function prodRows() {
  const q = prodSearch.trim().toLocaleLowerCase('tr-TR');
  const cell = (id, label, val) =>
    `<input id="${id}" aria-label="${label}" value="${esc(val)}">`;

  return S.prod
    .map((p, i) => ({ p, i }))
    .filter(x => String(x.p.n).toLocaleLowerCase('tr-TR').includes(q))
    .map(({ p, i }) => i === prodEdit ? `
      <tr>
        <td>${cell('pe-n', 'Ürün adı', p.n)}</td>
        <td>${cell('pe-f', 'Fiyat', String(p.f).replace('.', ','))}</td>
        <td>${cell('pe-a', 'Açıklama', p.a || '')}</td>
        <td style="text-align:right">
          ${btn('psave|' + i, 'Kaydet', 'p')}
          ${btn('pcancel', 'Vazgeç')}
        </td>
      </tr>
    ` : `
      <tr>
        <td><b>${esc(p.n)}</b></td>
        <td>${tl(p.f)}</td>
        <td>${esc(p.a || '-')}</td>
        <td style="text-align:right">
          ${btn('pedit|' + i, 'Düzenle', 'cancel-sm')}
          ${btn('rm|' + i, 'Sil', 'cancel-sm')}
        </td>
      </tr>
    `).join('') || '<tr><td colspan="4"><small>Ürün bulunamadı.</small></td></tr>';
}

// Ana Ekran Çizimi
function render() {
  const today = new Date().toDateString();
  const openSum = Object.values(S.bills || {}).reduce((a, l) => a + total(l || []), 0);
  const closedSum = S.sales
    .filter(s => new Date(s.t).toDateString() == today)
    .reduce((a, s) => a + s.f, 0);
  const grandSum = openSum + closedSum;

  if ($('ciro')) {
    $('ciro').innerHTML =
      `<span class="ciro-total">Toplam: <b>${tl(grandSum)}</b></span>` +
      `<span class="ciro-sep">|</span><span>Açık Hesap: <b>${tl(openSum)}</b></span>` +
      `<span class="ciro-sep">|</span><span>Kapanan Hesap: <b>${tl(closedSum)}</b></span>`;
  }

  document.body.classList.toggle('closed', !!S.closed);
  document.querySelector('[data-a=menu]').textContent = S.closed ? '☰' : '❮';

  const navItems = [
    ['🪑', 'Anasayfa'],
    ['🧒', 'Çocuklar'],
    ['🧁', 'Ürünler'],
    ['📊', 'Raporlar'],
    ['🧮', 'Muhasebe'],
    ['⚙️', 'Ayarlar']
  ];

  $('nav').innerHTML = navItems
    .map(([s, t]) => btn('tab|' + t, `<span>${s}</span><em>${t}</em>`, t == tab ? 'p' : ''))
    .join('');

  document.documentElement.dataset.theme = S.dark ? 'dark' : 'light';
  const logo = $('logo');
if (logo) logo.src = S.dark ? 'image/logo/genel-logo-seffaf.png' : 'image/logo/genel-logo-beyaz.jpeg';
 

  $('areas').innerHTML = tab == 'Anasayfa'
    ? btn('area|o', '🎈 Oyun Alanı <small id="cnt"></small>', area == 'o' ? 'p' : '') +
      btn('area|c', '☕ Kafeterya', area == 'c' ? 'p' : '')
    : '';

  let h = '';
  const masalar = [...Array(S.masa)].map((_, i) => i + 1);

  if (tab == 'Anasayfa') {
    const open = masalar.filter(m => m in S.open || (S.bills[m] || []).length);
    h = area ? '' : '<p>Açmak için üstten Oyun Alanı veya Kafeterya’ya tıklayın.</p>';

    if (area == 'o') {
      const kTabs = [
        ['ok', 'Oyunda'],
        ['warn', 'Son 5 dakika'],
        ['late', 'Süresi bitenler']
      ];
      h =
        '<div class="page-head"><div class="row">' +
        btn('newkid', '+ Kayıt Aç', 'p') +
        '<div class="kid-tabs">' +
        kTabs.map(([g, t]) => btn('ktab|' + g, `${t} <small id="kn-${g}">(0)</small>`, kidTab == g ? 'p' : '')).join('') +
        '</div>' +
`<input type="search" id="kid-search" placeholder="🔍 Çocuk adı ara…" aria-label="Çocuk adı ara" value="${esc(kidSearch)}">` +
'</div></div><div class="grid" id="kid-list"></div>';
    }

    if (area == 'c') {
      h =
        '<div class="page-head">' + btn('newmasa', '+ Masa Aç', 'p') + '</div>' +
        `<div class="grid">${
          open.map(m => `
            <div class="card masa-card${m == sel ? ' p' : ''}">
              ${btn(
                'masa|' + m,
                `<span class="m-top"><b>Masa ${m}</b><span class="m-bal">${tl(total(bill(m)))}</span></span>` +
                `<span class="m-sub">${esc(S.open[m] || 'Açık hesap')}</span>`,
                'masa-open-btn'
              )}
              
            </div>
          `).join('') || '<p>Açık masa yok.</p>'
        }</div>`;
    }
  }

  if (tab == 'Çocuklar') {
    h = `
      <div class="page-head">
        <h2>Çocuklar (Hesabı Kapananlar)</h2>
        <div class="kids-filters">
          <input type="search" id="kf-name" placeholder="Çocuk adı soyadı ara…" value="${esc(kidQName)}" aria-label="Çocuk adı soyadı">
          <input type="number" id="kf-age" min="0" placeholder="Yaş (örn. 5)" value="${esc(kidQAge)}" aria-label="Yaş">
          <input type="search" id="kf-parent" placeholder="Veli adı soyadı ara…" value="${esc(kidQParent)}" aria-label="Veli adı soyadı">
          <input type="tel" id="kf-phone" placeholder="Telefon numarası ara…" value="${esc(kidQPhone)}" aria-label="Telefon numarası">
          <select id="kf-dur" aria-label="Oyun süresi">
            <option value=""${!kidQMin ? ' selected' : ''}>Tüm oyun süreleri</option>
            <option value="30"${kidQMin == '30' ? ' selected' : ''}>30 dk ve üzeri</option>
            <option value="60"${kidQMin == '60' ? ' selected' : ''}>1 saat (60 dk) ve üzeri</option>
            <option value="120"${kidQMin == '120' ? ' selected' : ''}>2 saat (120 dk) ve üzeri</option>
            <option value="180"${kidQMin == '180' ? ' selected' : ''}>3 saat (180 dk) ve üzeri</option>
          </select>
          <button type="button" data-a="kfilter-reset">Temizle</button>
        </div>
      </div>
      <div class="kids-table-wrap">
        <table class="kids-table">
          <thead>
            <tr>
              <th>Çocuk Adı Soyadı</th>
              <th>Yaş</th>
              <th>Veli Adı Soyadı</th>
              <th>İletişim</th>
              <th>Toplam Oyun Süresi</th>
              <th>Son Çıkış</th>
            </tr>
          </thead>
          <tbody id="kids-tbody"></tbody>
        </table>
      </div>
    `;
  }

  if (tab == 'Raporlar') {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    const isoDay = dt => `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;

    if (!repStart) repStart = isoDay(d);
    if (!repEnd) repEnd = isoDay(d);

    const inRange = ts => {
      const dayStr = isoDay(new Date(ts));
      if (repMode == 'day') return dayStr === repStart;
      if (repStart && dayStr < repStart) return false;
      if (repEnd && dayStr > repEnd) return false;
      return true;
    };

    const sec = S.sales.filter(x => inRange(x.t));
    const ay = S.sales.filter(x => {
      const t = new Date(x.t);
      return t.getMonth() == d.getMonth() && t.getFullYear() == d.getFullYear();
    });

    const sum = a => a.reduce((t, x) => t + x.f, 0);
    const label = repMode == 'day'
      ? (repStart === isoDay(d) ? 'Bugün' : repStart)
      : `${repStart || 'Başlangıç'} – ${repEnd || 'Bugün'}`;

    const sayObj = {};
    sec.forEach(x =>
      (x.l || []).forEach(u => {
        const unitF = typeof u.f == 'number' ? u.f : (u.q ? Math.round((x.f || 0) / u.q) : 0);
        if (!sayObj[u.n]) sayObj[u.n] = { q: 0, f: unitF, sum: 0 };
        sayObj[u.n].q += u.q;
        sayObj[u.n].sum += unitF * u.q;
      })
    );

    h = `
      <div class="page-head">
        <h2>Raporlar</h2>
        <div class="rep-filters">
          <div class="row rep-modes">
            ${btn('rmode|day', 'Tek Gün', repMode == 'day' ? 'p' : '')}
            ${btn('rmode|range', 'Tarih Aralığı', repMode == 'range' ? 'p' : '')}
            ${btn('rmode|today', 'Bugüne Dön')}
            ${btn('rexcel', '📊 Excele Aktar', 'p')}
          </div>
          <div class="row rep-dates">
            ${
              repMode == 'day'
                ? `<label>Tarih <input type="date" id="rep-day" value="${esc(repStart)}"></label>`
                : `<label>Başlangıç <input type="date" id="rep-start" value="${esc(repStart)}"></label>
                   <label>Bitiş <input type="date" id="rep-end" value="${esc(repEnd)}"></label>`
            }
          </div>
        </div>
      </div>

      <div class="grid">
        <div class="card">${esc(label)}<div class="time">${tl(sum(sec))}</div>${sec.length} hesap</div>
        <div class="card">Bu ay<div class="time">${tl(sum(ay))}</div>${ay.length} hesap</div>
      </div>

      <div class="rep-split">
        <section class="card rep-col">
          <h2>Satılan ürünler (${esc(label)})</h2>
          ${
            Object.entries(sayObj).map(([n, v]) => `
              <div class="line">
                <span><b>${esc(n)}</b></span>
                <span>${v.q} × ${tl(v.f)} = <b>${tl(v.sum)}</b></span>
              </div>
            `).join('') || '<small>Seçili dönemde satış yok.</small>'
          }
        </section>

        <section class="card rep-col">
          <h2>Kapatılan hesaplar (${esc(label)})</h2>
          ${
            sec.map(x => `
              <div class="line">
                <span>${hm(x.t)} ${esc(x.ad || '')}</span>
                <span><b>${tl(x.f)}</b> ${x.l ? btn('rfis|' + x.t, 'Fiş') : ''}</span>
              </div>
            `).join('') || '<small>Seçili dönemde kapatılan hesap yok.</small>'
          }
        </section>
      </div>
    `;
  }
  if (tab == 'Muhasebe') h = muhHtml();
  if (tab == 'Ürünler') {
  h = `
    <div class="page-head">
      <h2>Ürünler</h2>
      <form id="prod">
        ${inp('n', 'Ürün adı')}
        ${inp('f', 'Fiyat', 'number')}
        ${inp('a', 'Açıklama', 'text', '')}
        <button class="p">Ürünü kaydet</button>
      </form>
      <div class="row" style="margin-top:12px">
        <input type="search" id="prod-search" placeholder="🔍 Ürün adı ara…" aria-label="Ürün adı ara" value="${esc(prodSearch)}">
      </div>
    </div>
    <div class="kids-table-wrap">
      <table class="kids-table">
        <thead><tr><th>Ürün</th><th>Fiyat</th><th>Açıklama</th><th></th></tr></thead>
        <tbody id="prod-tbody">${prodRows()}</tbody>
      </table>
    </div>
  `;
}

  if (tab == 'Ayarlar') {
    const priceFields = [
      ['half', '30 Dakika Ücreti', 'Yarım saatlik oyun'],
      ['play', '60 Dakika Ücreti', '1 saatlik oyun'],
      ['play90', '90 Dakika Ücreti', '1,5 saatlik oyun'],
      ['play120', '120 Dakika Ücreti', '2 saatlik oyun']
    ];

    h = `
      <div class="page-head set-topbar">
        <h2>Ayarlar</h2>
        
      </div>
      <div class="set-layout">
        <section class="card set-card">
          <div class="set-head">
            <h3>💰 Ücretlendirme & Kapasite</h3>
            <small>Değişiklikler yeni açılacak kayıtlarda geçerli olur.</small>
          </div>
          <form id="set" class="set-form">
            <div class="set-grid">
  ${[...priceFields, ['masa', 'Masa Sayısı', 'Kafeterya toplam masa adedi']].map(([k, l, sub]) => `
    <div class="set-field">
      <span class="set-lbl">${l}</span>
      <small>${sub}</small>
      <div class="set-row">
        <div class="set-inp-wrap">
          <input name="${k}" type="text" inputmode="${k == 'masa' ? 'numeric' : 'decimal'}" aria-label="${l}" value="${String(S[k]).replace('.', ',')}">
          <em>${k == 'masa' ? 'Adet' : '₺'}</em>
        </div>
        ${btn('saveset|' + k, 'Kaydet', 'p')}
      </div>
    </div>
  `).join('')}
</div>
          </form>
        </section>

        <div class="set-side">
        <section class="card set-card">
            <div class="set-head">
                <h3>🎨 Görünüm</h3>
                <small>Uygulamanın temasını seçin.</small>
            </div>
            <div class="row">
                ${btn('theme', S.dark ? '☀️ Açık temaya geç' : '🌙 Koyu temaya geç', 'p')}
            </div>
            </section>
          <section class="card set-card">
            <div class="set-head">
              <h3>💾 Veri Yedekleme</h3>
              <small>Tüm kayıtları bilgisayarınıza yedekleyin veya geri yükleyin.</small>
            </div>
            <div class="set-backup-actions">
              ${btn('backup', '📥 Yedek İndir (.json)', 'p')}
              <label class="file-btn">
                📤 Yedekten Geri Yükle
                <input type="file" id="restore" accept=".json" hidden>
              </label>
            </div>
          </section>

          ${window.ecela ? `
            <section class="card set-card">
              <div class="set-head">
                <h3>🔄 Uygulama Güncelleme</h3>
                <small>Yüklü sürüm: <b>${esc(upd.cur || '1.0.0')}</b></small>
              </div>
              <div class="row">
                ${btn('upcheck', 'Güncellemeleri Denetle')}
                ${upd.ok ? btn('upinstall', 'İndir ve Kur', 'p') : ''}
              </div>
              ${upd.msg ? `<p id="upmsg" class="set-upmsg">${esc(upd.msg)}</p>` : '<p id="upmsg" class="set-upmsg"></p>'}
            </section>
          ` : ''}

          <section class="card set-card set-danger">
            <div class="set-head">
              <h3>🛑 Gün Sonu / Sistemi Kapat</h3>
              <small>Açık kalan tüm oyun ve masa hesaplarını tahsil edilmiş sayarak otomatik kapatır ve raporlara işler.</small>
            </div>
            <div class="row">
              ${btn('shutdown', 'Sistemi Kapat', 'cancel-acc')}
            </div>
          </section>
        </div>
      </div>
    `;
  }

const tmp = document.createElement('div');
tmp.innerHTML = h;
const headEl = tmp.querySelector('.page-head');
const headHtml = headEl ? headEl.outerHTML : '';
if (headEl) headEl.remove();
const bodyHtml = tmp.innerHTML;

  let pHead = $('page-head');
  if (!pHead && $('app') && $('app').parentNode) {
    pHead = document.createElement('div');
    pHead.id = 'page-head';
    $('app').parentNode.insertBefore(pHead, $('app'));
  }
  if (pHead) {
    pHead.innerHTML = headHtml;
    pHead.style.display = headHtml ? '' : 'none';
  }

  $('app').innerHTML = bodyHtml;
  tick();
  syncAdisyon();
  paintKidsRows();
}

// Çocuklar Tablosu Satır Filtreleme
function paintKidsRows() {
  const tb = $('kids-tbody');
  if (!tb) return;

  const nF = kidQName.trim().toLocaleLowerCase('tr-TR');
  const vF = kidQParent.trim().toLocaleLowerCase('tr-TR');
  const pF = kidQPhone.replace(/\D+/g, '');
  const aF = kidQAge.trim();
  const mF = Number(kidQMin || 0);

  const rows = (S.kidsLog || [])
    .filter(x => {
      if (nF && !String(x.n || '').toLocaleLowerCase('tr-TR').includes(nF)) return false;
      if (vF && !String(x.v || '').toLocaleLowerCase('tr-TR').includes(vF)) return false;
      if (pF && !String(x.t || '').replace(/\D+/g, '').includes(pF)) return false;
      if (aF !== '' && String(x.y ?? '') !== aF) return false;
      if (mF > 0 && (Number(x.mins) || 0) < mF) return false;
      return true;
    })
    .sort((a, b) => (b.mins || 0) - (a.mins || 0) || (b.lastAt || 0) - (a.lastAt || 0));

  tb.innerHTML = rows.map(x => `
    <tr>
      <td><b>${esc(x.n)}</b></td>
      <td>${esc(x.y ?? '-')}</td>
      <td>${esc(x.v || '-')}</td>
      <td>${esc(x.t || '-')}</td>
      <td><b>${esc(durFmt(x.mins))}</b></td>
      <td>${x.lastAt ? esc(new Date(x.lastAt).toLocaleString('tr-TR')) : ''}</td>
    </tr>
  `).join('') || `<tr><td colspan="6"><small>Filtreye uygun çocuk kaydı bulunamadı.</small></td></tr>`;
}

// Saat ve Oyun Süresi Sayacı
function tick() {
  const clk = $('clock');
  if (clk) {
    const nowD = new Date();
    const tStr = nowD.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const dStr = nowD.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', weekday: 'short' });
    clk.innerHTML = `<div class="clk-t">${esc(tStr)}</div><div class="clk-d">${esc(dStr)}</div>`;
  }

  const now = Date.now();
  const grp = k => {
    const r = k.e - now;
    return r < 0 ? 'late' : r < 300000 ? 'warn' : 'ok';
  };

  const cLate = S.kids.filter(k => grp(k) == 'late').length;
  const cWarn = S.kids.filter(k => grp(k) == 'warn').length;
  const cOk = S.kids.filter(k => grp(k) == 'ok').length;

  if ($('kn-late')) $('kn-late').textContent = `(${cLate})`;
  if ($('kn-warn')) $('kn-warn').textContent = `(${cWarn})`;
  if ($('kn-ok')) $('kn-ok').textContent = `(${cOk})`;
  if ($('cnt')) $('cnt').textContent = (cLate ? '⛔ ' + cLate + ' ' : '') + (cWarn ? '⏳ ' + cWarn : '');

  const list = $('kid-list');
  if (!list) return;

  const q = kidSearch.trim().toLocaleLowerCase('tr-TR');
const items = S.kids
  .map((k, i) => ({ k, i, g: grp(k) }))
  .filter(x => q ? String(x.k.n).toLocaleLowerCase('tr-TR').includes(q) : x.g == kidTab);

  const want = items.map(x => `
    <div class="card kid-card ${x.g == 'late' ? 'late' : x.g == 'warn' ? 'warn' : ''}" data-k="${x.i}">
      <div class="kid-head">
        <div>
          <b class="kid-name">${esc(x.k.n)}</b>
          <span class="kid-age">${esc(x.k.y)} yaş</span>
        </div>
        <span class="kid-total">${tl(total(bill('k' + x.k.id)))}</span>
      </div>
      <div class="kid-parent">👤 ${esc(x.k.v)} • 📞 ${esc(x.k.t)}</div>

      <div class="kid-timer-box">
        <div class="time"></div>
        <div class="bar"><i></i></div>
        <div class="kid-clocks">
          <div class="digi-box">
            <span>GİRİŞ</span>
            <strong>${hm(x.k.s)}</strong>
          </div>
          <span class="digi-arrow">➜</span>
          <div class="digi-box">
            <span>BİTİŞ</span>
            <strong>${hm(x.k.e)}</strong>
          </div>
        </div>
      </div>

      <div class="kid-btn-grid">
        ${btn('ext|' + x.i, '+30 dk')}
        ${btn('ext60|' + x.i, '+60 dk')}
      </div>
      <div class="kid-btn-grid">
        ${btn('ext90|' + x.i, '+90 dk')}
        ${btn('ext120|' + x.i, '+120 dk')}
      </div>
      <div class="kid-btn-grid kid-main-actions">
        ${btn('pick|' + x.i, '🧾 Adisyon')}
        ${btn('end|' + x.i, 'Hesabı Kapat', 'p')}
      </div>
      
    </div>
  `).join('') || '<p><small>Bu sekmede kayıt yok.</small></p>';

  if (list.dataset.sig !== want) {
    list.innerHTML = want;
    list.dataset.sig = want;
  }

  list.querySelectorAll('[data-k]').forEach(c => {
    const k = S.kids[c.dataset.k];
    const r = k.e - now;
    const a = (Math.abs(r) / 1000) | 0;
    c.querySelector('.time').textContent =
      (r < 0 ? '+' : '') +
      String((a / 60) | 0).padStart(2, '0') + ':' +
      String(a % 60).padStart(2, '0');
    c.querySelector('.bar i').style.width = Math.max(0, (r / (k.e - k.s)) * 100) + '%';
  });
}

// Muhasebe
let muhMod = 'day';
let muhBas = '';
let muhBit = '';

const muhGun = (t = Date.now()) => {
  const d = new Date(t);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const muhTarih = s => s.split('-').reverse().join('.');

function muhHtml() {
  const bugun = muhGun();
  if (!muhBas) muhBas = muhBit = bugun;

  const icinde = g =>
    muhMod == 'day' ? g == muhBas :
    muhMod == 'month' ? g.slice(0, 7) == bugun.slice(0, 7) :
    g >= muhBas && g <= muhBit;

  const kayit = (S.acc || []).filter(x => icinde(x.d)).sort((a, b) => b.d.localeCompare(a.d) || b.id - a.id);
  const topla = a => a.reduce((t, x) => t + x.f, 0);

  const satis = topla(S.sales.filter(x => icinde(muhGun(x.t))));
  const ekGelir = topla(kayit.filter(x => x.tip == 'gelir'));
  const gider = topla(kayit.filter(x => x.tip == 'gider'));
  const net = Math.round((satis + ekGelir - gider) * 100) / 100;

  const tarihler =
    muhMod == 'day' ? `<label>Tarih <input type="date" id="muh-bas" value="${muhBas}"></label>` :
    muhMod == 'range' ? `<label>Başlangıç <input type="date" id="muh-bas" value="${muhBas}"></label>
      <label>Bitiş <input type="date" id="muh-bit" value="${muhBit}"></label>` : '';

  return `
    <div class="page-head">
      <h2>Muhasebe</h2>
      <div class="row">
        ${[['day', 'Tek Gün'], ['month', 'Bu Ay'], ['range', 'Tarih Aralığı']]
          .map(([k, l]) => btn('muh|mode|' + k, l, muhMod == k ? 'p' : '')).join('')}
        ${tarihler}
      </div>
    </div>

    <div class="grid muh-ozet">
      <div class="card">Gelir<div class="time muh-arti">${tl(satis + ekGelir)}</div>
        <small>Satış: ${tl(satis)} • Diğer: ${tl(ekGelir)}</small></div>
      <div class="card">Gider<div class="time muh-eksi">${tl(gider)}</div></div>
      <div class="card">${net < 0 ? 'Zarar' : 'Kâr'}
        <div class="time ${net < 0 ? 'muh-eksi' : 'muh-arti'}">${tl(Math.abs(net))}</div></div>
    </div>

    <form id="muhform" class="card muh-form">
      <select name="tip" aria-label="Kayıt türü">
        <option value="gider">Gider</option>
        <option value="gelir">Gelir</option>
      </select>
      <input type="date" name="d" value="${muhMod == 'day' ? muhBas : bugun}" aria-label="Tarih" required>
      ${inp('n', 'Açıklama (kira, fatura, malzeme…)')}
      ${inp('f', 'Tutar', 'number')}
      <button class="p">Kaydet</button>
    </form>

    <div class="kids-table-wrap">
      <table class="kids-table">
        <thead><tr><th>Tarih</th><th>Tür</th><th>Açıklama</th><th>Tutar</th><th></th></tr></thead>
        <tbody>
          ${kayit.map(x => `
            <tr>
              <td>${muhTarih(x.d)}</td>
              <td>${x.tip == 'gelir' ? 'Gelir' : 'Gider'}</td>
              <td>${esc(x.n)}</td>
              <td class="${x.tip == 'gelir' ? 'muh-arti' : 'muh-eksi'}"><b>${tl(x.f)}</b></td>
              <td>${btn('muh|del|' + x.id, 'Sil', 'cancel-acc cancel-sm')}</td>
            </tr>
          `).join('') || '<tr><td colspan="5"><small>Bu dönemde kayıt yok.</small></td></tr>'}
        </tbody>
      </table>
    </div>
  `;
}

function muhKaydet(d) {
  const f = num(d.f);
  if (f <= 0) return ask('Tutar sıfırdan büyük olmalı.', () => {});
  S.acc = S.acc || [];
  S.acc.push({ id: Date.now(), tip: d.tip, d: d.d, n: d.n, f });
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a^="muh|"]');
  if (!b) return;
  const [, is, v] = b.dataset.a.split('|');

  if (is == 'mode') {
    muhMod = v;
    if (v == 'range' && muhBit < muhBas) muhBit = muhBas;
    render();
  }

  if (is == 'del') {
    ask('Bu muhasebe kaydı silinecek.', () => {
      S.acc = S.acc.filter(x => x.id != v);
      save();
    }, 'Sil');
  }
});

document.addEventListener('change', e => {
  const { id, value } = e.target;
  if (!value || (id != 'muh-bas' && id != 'muh-bit')) return;

  if (id == 'muh-bas') {
    muhBas = value;
    if (muhMod == 'day' || muhBit < value) muhBit = value;
  } else {
    muhBit = value;
    if (muhBas > value) muhBas = value;
  }
  render();
});

// Form Gönderimleri
function send(f, d) {
  const id = f.id;

  if (id == 'kid') {
    const s = Date.now();
    const durMin = Number(d.d) || 30;
    S.kids.push({ ...d, id: s, s, e: s + durMin * 60000 });
    sel = 'k' + s;
    add(sel, 'Oyun ' + durMin + ' dk', fee(durMin));
    $('dkid').close();
    area = 'o';
    tab = 'Anasayfa';
  }

  if (id == 'mform') {
    S.open[d.m] = d.ad;
    sel = +d.m;
    area = 'c';
    tab = 'Anasayfa';
    $('dmasa').close();
  }

  if (id == 'quick') {
    const fVal = num(d.f);
    S.prod.push({ n: d.n, f: fVal, a: '' });
    add(sel, d.n, fVal);
  }

  if (id == 'prod') {
    const fVal = num(d.f);
    S.prod.push({ n: d.n, f: fVal, a: d.a });
  }
  if (id == 'muhform') muhKaydet(d);
  if (id == 'set') {
    const top = Math.max(
      0,
      ...Object.keys(S.bills)
        .filter(m => +m && S.bills[m].length)
        .map(Number)
    );
    S.half = num(d.half) || S.half;
    S.play = num(d.play) || S.play;
    S.play90 = num(d.play90) || S.play90;
    S.play120 = num(d.play120) || S.play120;
    S.masa = Math.max(+d.masa || 1, top);
    sel = 0;
  }

  f.reset();
  if ($('kid-preset')) $('kid-preset').value = '';
  save();
}

const who = () => {
  const k = S.kids.find(item => 'k' + item.id == sel);
  return k ? k.n : 'Masa ' + sel;
};

document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  const d = Object.fromEntries(new FormData(f));

  const m = {
    quick: () => `${d.n} (${tl(num(d.f))}) ürün listesine kaydedilecek ve ${who()} hesabına eklenecek.`,
    prod: () => `${d.n} (${tl(num(d.f))}) ürün listesine kaydedilecek.`,
    set: () => `Yeni ayarlar: 30 dk ${tl(num(d.half))}, 60 dk ${tl(num(d.play))}, 90 dk ${tl(num(d.play90))}, 120 dk ${tl(num(d.play120))}, ${d.masa} masa. Yeni kayıtlarda geçerli olur.`
  }[f.id];

  if (m) {
    ask(m(), () => send(f, d));
  } else {
    send(f, d);
  }
});

// Buton Tıklama Olayları
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b) return;

  const a = b.dataset.a;
  const [c, v] = a.split('|');
  const i = +v;

  if (c == 'fis') return fis(who(), bill(sel), Date.now());
  if (c == 'rfis') {
    const x = S.sales.find(item => item.t == i);
    return fis(x.ad, x.l, x.t);
  }

  if (c == 'saveset') {
  const el = document.querySelector(`#set [name="${v}"]`);
  const raw = el.value.trim();
  const valid = v == 'masa' ? /^\d+$/ : /^\d+([.,]\d{1,2})?$/;
  let val = num(raw);

  if (!valid.test(raw) || val <= 0) {
    ask('Lütfen sıfırdan büyük, geçerli bir sayı girin.', () => {});
    return;
  }

  // Dolu masaların altına düşülmesin
  if (v == 'masa') {
    const used = [...Object.keys(S.open), ...Object.keys(S.bills).filter(m => S.bills[m].length)]
      .map(Number)
      .filter(Boolean);
    val = Math.max(val, ...used);
  }

  const title = b.closest('.set-field').querySelector('.set-lbl').textContent;
  ask(`${title}: ${v == 'masa' ? val : tl(val)} olarak kaydedilecek.`, () => {
    S[v] = val;
    el.value = String(val).replace('.', ',');
    try {
      localStorage.ecela = JSON.stringify(S);
    } catch (err) {}
  });
  return;
}

  if (c == 'pedit' || c == 'pcancel') {
  prodEdit = c == 'pedit' ? i : -1;
  render();
  return;
}

if (c == 'psave') {
  const n = $('pe-n').value.trim();
  const raw = $('pe-f').value.trim();
  const a2 = $('pe-a').value.trim();
  if (!n || !/^\d+([.,]\d{1,2})?$/.test(raw)) {
    ask('Ürün adı boş olamaz ve fiyat geçerli bir sayı olmalı (örn. 25 veya 25,50).', () => {});
    return;
  }
  S.prod[i] = { n, f: num(raw), a: a2 };
  prodEdit = -1;
  save();
  return;
}

  const run = () => {
    if (c == 'kfilter-reset') {
      kidQName = '';
      kidQParent = '';
      kidQPhone = '';
      kidQAge = '';
      kidQMin = '';
      render();
      return;
    }

    if (c == 'backup') {
      const l = document.createElement('a');
      l.href = URL.createObjectURL(new Blob([JSON.stringify(S)]));
      l.download = 'ecela-yedek-' + new Date().toISOString().slice(0, 10) + '.json';
      l.click();
    }

    if (c == 'upcheck') {
      upd.ok = false;
      say('Denetleniyor…');
      window.ecela.check().then(r => {
        upd.ok = r.ok;
        upd.msg = r.msg;
        render();
      });
    }

    if (c == 'upinstall') {
      say('İndiriliyor…');
      window.ecela.install().then(m => m && say(m));
    }

    if (c == 'menu') S.closed = !S.closed;
    if (c == 'tab') tab = v;

    if (c == 'masa') {
      sel = i;
      save();
      $('dadisyon').showModal();
      $('dadisyon').scrollTop = 0;
      return;
    }

    if (c == 'area') {
      area = area == v ? '' : v;
      sel = 0;
    }

    if (c == 'theme') S.dark = !S.dark;

    if (c == 'cancel') {
      const dlg = b.closest('dialog');
      if (dlg.id == 'dadisyon') sel = 0;
      if (dlg.id == 'dc') setDcLabels();
      dlg.close();
    }

    if (c == 'newkid') {
      $('kd').innerHTML =
        `<option value="30">30 dakika, ${tl(S.half)}</option>` +
        `<option value="60">1 saat (60 dk), ${tl(S.play)}</option>` +
        `<option value="90">1,5 saat (90 dk), ${tl(S.play90)}</option>` +
        `<option value="120">2 saat (120 dk), ${tl(S.play120)}</option>`;

      const pre = $('kid-preset');
      if (pre) {
        pre.innerHTML =
          '<option value="">Yeni kayıt / Listeden seçin...</option>' +
          S.kidsLog
            .map((x, idx) => `<option value="${idx}">${esc(x.n)} — Veli: ${esc(x.v || '-')} (${esc(durFmt(x.mins))})</option>`)
            .join('');
        pre.value = '';
      }
      $('dkid').showModal();
    }

    if (c == 'newmasa') {
      $('ms').innerHTML = [...Array(S.masa)]
        .map((_, x) => x + 1)
        .filter(m => !S.open[m] && !(S.bills[m] || []).length)
        .map(m => `<option value="${m}">Masa ${m}</option>`)
        .join('');
      $('dmasa').showModal();
    }

    if (c == 'add') add(sel, S.prod[i].n, S.prod[i].f);

    if (c == 'addsel') {
      const selEl = $('other-prod');
      if (!selEl || selEl.value === '') return;
      const idx = +selEl.value;
      const p = S.prod[idx];
      if (!p) return;
      add(sel, p.n, p.f);
    }

    if (c == 'del') {
      const l = bill(sel);
      const x = l[i];
      if (!x) return;

      const kid = String(sel).startsWith('k') ? S.kids.find(k => 'k' + k.id == sel) : null;
      const mMatch = kid && String(x.n || '').match(/(\d+)\s*dk/i);
      const subMin = mMatch ? Number(mMatch[1]) : 0;

      if (!(--x.q)) l.splice(i, 1);

      if (kid && subMin > 0) {
        const nowT = Date.now();
        const hasGame = l.some(u => /oyun/i.test(u.n || '') && (u.q || 0) > 0);
        kid.e = hasGame ? Math.max(nowT, (kid.e || nowT) - subMin * 60000) : nowT;
      }
    }

    if (c == 'close') {
      sale(i, 'Masa ' + i + (S.open[i] ? ' ' + S.open[i] : ''));
      delete S.open[i];
      sel = 0;
    }

    if (c == 'shutdown') {
      const nowTs = Date.now();
      while (S.kids.length) {
        const k = S.kids.shift();
        logKidClose(k, nowTs);
        sale('k' + k.id, k.n);
      }

      const masaKeys = new Set([
        ...Object.keys(S.open || {}),
        ...Object.keys(S.bills || {}).filter(key => !String(key).startsWith('k'))
      ]);

      masaKeys.forEach(m => {
        sale(m, 'Masa ' + m + (S.open[m] ? ' ' + S.open[m] : ''));
        delete S.open[m];
      });

      Object.keys(S.bills || {}).forEach(key => delete S.bills[key]);
      sel = 0;
      save();
      setTimeout(() => {
        try {
          window.close();
        } catch (err) {}
      }, 400);
      return;
    }

    if (c == 'cancelmasa') {
      const mNum = i;
      const l = [...(S.bills[mNum] || [])];
      askFinal(
        buildFinalWarnHtml('Masa ' + mNum, S.open[mNum] ? 'Müşteri: ' + S.open[mNum] : '', l),
        () => {
          dropAcc(mNum, true);
          save();
        }
      );
      return;
    }

    if (c == 'cancelkid') {
      const k = S.kids[i];
      if (!k) return;
      const kKey = 'k' + k.id;
      const l = [...(S.bills[kKey] || [])];
      askFinal(
        buildFinalWarnHtml(k.n, `Veli: ${k.v || '-'} (${k.t || '-'}) • Giriş: ${hm(k.s)}`, l),
        () => {
          S.kids.splice(i, 1);
          dropAcc(kKey, false);
          save();
        }
      );
      return;
    }

    if (c == 'pick') {
      sel = 'k' + S.kids[i].id;
      save();
      $('dadisyon').showModal();
      $('dadisyon').scrollTop = 0;
      return;
    }

    if (c == 'rm') {
  S.prod.splice(i, 1);
  prodEdit = -1;
}

    if (c == 'ext') {
      const k = S.kids[i];
      k.e = Math.max(k.e, Date.now()) + 1800000;
      add('k' + k.id, 'Oyun +30 dk', S.half);
    }

    if (c == 'ext60') {
      const k = S.kids[i];
      k.e = Math.max(k.e, Date.now()) + 3600000;
      add('k' + k.id, 'Oyun +60 dk', S.play);
    }

    if (c == 'ext90') {
      const k = S.kids[i];
      k.e = Math.max(k.e, Date.now()) + 5400000;
      add('k' + k.id, 'Oyun +90 dk', S.play90);
    }

    if (c == 'ext120') {
      const k = S.kids[i];
      k.e = Math.max(k.e, Date.now()) + 7200000;
      add('k' + k.id, 'Oyun +120 dk', S.play120);
    }

    if (c == 'end') {
      const nowTs = Date.now();
      const k = S.kids.splice(i, 1)[0];
      logKidClose(k, nowTs);
      sale('k' + k.id, k.n);
      if (sel == 'k' + k.id) sel = 0;
    }

    if (c == 'ktab') {
      kidTab = v;
      if ($('kid-list')) delete $('kid-list').dataset.sig;
    }

    if (c == 'rmode') {
      const pad = n => String(n).padStart(2, '0');
      const dt = new Date();
      const nowIso = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
      if (v == 'today') {
        repMode = 'day';
        repStart = nowIso;
        repEnd = nowIso;
      } else {
        repMode = v;
      }
    }

    if (c == 'rexcel') {
      const d = new Date();
      const pad = n => String(n).padStart(2, '0');
      const isoDay = dt => `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
      const sDay = repStart || isoDay(d);
      const eDay = repEnd || isoDay(d);

      const sec = S.sales.filter(x => {
        const ds = isoDay(new Date(x.t));
        return repMode == 'day' ? ds === sDay : (!sDay || ds >= sDay) && (!eDay || ds <= eDay);
      });

      const lbl = repMode == 'day'
        ? (sDay === isoDay(d) ? 'Bugün (' + sDay + ')' : sDay)
        : `${sDay} - ${eDay}`;

      const sayObj = {};
      sec.forEach(x =>
        (x.l || []).forEach(u => {
          const uf = typeof u.f == 'number' ? u.f : (u.q ? Math.round((x.f || 0) / u.q) : 0);
          if (!sayObj[u.n]) sayObj[u.n] = { q: 0, f: uf, sum: 0 };
          sayObj[u.n].q += u.q;
          sayObj[u.n].sum += uf * u.q;
        })
      );

      const tot = sec.reduce((t, x) => t + x.f, 0);
      const mny = val => Number(val || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺';

      const sayRows = Object.entries(sayObj).map(([n, val], idx) => `
        <tr style="background:${idx % 2 ? '#f4f8fb' : '#ffffff'}">
          <td style="padding:7px 12px;border:1px solid #d5e2ec;text-align:left">${esc(n)}</td>
          <td style="padding:7px 12px;border:1px solid #d5e2ec;text-align:center">${val.q}</td>
          <td style="padding:7px 12px;border:1px solid #d5e2ec;text-align:right;white-space:nowrap">${esc(mny(val.f))}</td>
          <td style="padding:7px 12px;border:1px solid #d5e2ec;text-align:right;font-weight:700;white-space:nowrap">${esc(mny(val.sum))}</td>
        </tr>
      `).join('') || `<tr><td colspan="4" style="padding:10px;border:1px solid #d5e2ec;text-align:center;color:#64748b">Seçili dönemde satış yok.</td></tr>`;

      const saleRows = sec.map((x, idx) => `
        <tr style="background:${idx % 2 ? '#f4f8fb' : '#ffffff'}">
          <td style="padding:7px 12px;border:1px solid #d5e2ec;text-align:center;white-space:nowrap">${esc(hm(x.t))}</td>
          <td style="padding:7px 12px;border:1px solid #d5e2ec;text-align:left">${esc(x.ad || '')}</td>
          <td style="padding:7px 12px;border:1px solid #d5e2ec;text-align:right;font-weight:700;white-space:nowrap">${esc(mny(x.f))}</td>
        </tr>
      `).join('') || `<tr><td colspan="3" style="padding:10px;border:1px solid #d5e2ec;text-align:center;color:#64748b">Seçili dönemde kapatılan hesap yok.</td></tr>`;

      const html = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head>
          <meta charset="utf-8">
          <style>
            body,table{font-family:'Segoe UI',Calibri,Arial,sans-serif;font-size:11pt;color:#1e293b}
            h2{margin:0 0 4px 0;font-size:16pt;color:#0f172a}
            h3{margin:18px 0 8px 0;font-size:12pt;color:#1d4ed8;border-bottom:2px solid #bfdbfe;padding-bottom:4px;display:inline-block}
            table{border-collapse:collapse;width:auto}
            th{background:#1e3a5f;color:#ffffff;font-weight:700;padding:8px 14px;border:1px solid #1e3a5f;white-space:nowrap}
            .meta td{padding:6px 14px;border:1px solid #cbd5e1;background:#f8fafc;white-space:nowrap}
            .tot-row td{background:#e0f2fe;font-weight:700;border-top:2px solid #0284c7}
          </style>
        </head>
        <body>
          <h2>ecela — Satış Raporu</h2>
          <div style="color:#475569;margin-bottom:12px">Dönem: <b>${esc(lbl)}</b></div>
          <table class="meta">
            <tr>
              <td><b>Toplam Hesap</b></td><td>${sec.length}</td>
              <td><b>Toplam Ciro</b></td><td><b>${esc(mny(tot))}</b></td>
            </tr>
          </table>
          <h3>Satılan Ürünler</h3>
          <table>
            <colgroup><col width="220"><col width="90"><col width="130"><col width="140"></colgroup>
            <thead><tr><th>Ürün</th><th>Adet</th><th>Birim Fiyat</th><th>Toplam</th></tr></thead>
            <tbody>
              ${sayRows}
              <tr class="tot-row">
                <td colspan="3" style="padding:8px 12px;text-align:right">Genel Toplam</td>
                <td style="padding:8px 12px;text-align:right;white-space:nowrap">${esc(mny(tot))}</td>
              </tr>
            </tbody>
          </table>
          <h3>Kapatılan Hesaplar</h3>
          <table>
            <colgroup><col width="90"><col width="250"><col width="140"></colgroup>
            <thead><tr><th>Saat</th><th>Hesap</th><th>Tutar</th></tr></thead>
            <tbody>
              ${saleRows}
              <tr class="tot-row">
                <td colspan="2" style="padding:8px 12px;text-align:right">Kapanan Toplam</td>
                <td style="padding:8px 12px;text-align:right;white-space:nowrap">${esc(mny(tot))}</td>
              </tr>
            </tbody>
          </table>
        </body>
        </html>
      `;

      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel;charset=utf-8' }));
      link.download = 'ecela-rapor-' + (repMode == 'day' ? sDay : sDay + '_' + eDay) + '.xls';
      link.click();
      return;
    }

    save();
  };

  const M = {
    upinstall: () => 'Yeni sürüm indirilecek, uygulama kapanıp kendiliğinden kurulacak ve yeniden açılacak. Kayıtlar silinmez; yine de önce yedek almanız önerilir.',
    add: () => `${S.prod[i].n} (${tl(S.prod[i].f)}) ürünü ${who()} hesabına eklenecek.`,
    del: () => `${who()} hesabından 1 adet ${bill(sel)[i].n} çıkarılacak (${tl(bill(sel)[i].f)}).`,
    ext: () => `${S.kids[i].n} için süre 30 dakika uzatılacak ve hesabına ${tl(S.half)} eklenecek.`,
    ext60: () => `${S.kids[i].n} için süre 60 dakika uzatılacak ve hesabına ${tl(S.play)} eklenecek.`,
    ext90: () => `${S.kids[i].n} için süre 90 dakika uzatılacak ve hesabına ${tl(S.play90)} eklenecek.`,
    ext120: () => `${S.kids[i].n} için süre 120 dakika uzatılacak ve hesabına ${tl(S.play120)} eklenecek.`,
    cancelmasa: () => 'Hesap işlem görmeden iptal edilecektir.',
    cancelkid: () => 'Hesap işlem görmeden iptal edilecektir.',
    end: () => `${S.kids[i].n} çıkış yapacak. Tahsil edilecek tutar ${tl(total(bill('k' + S.kids[i].id)))}. Hesap kapanır ve geri alınamaz.`,
    close: () => `Masa ${i} hesabı kapatılacak. Tahsil edilecek tutar ${tl(total(bill(i)))}. Bu işlem geri alınamaz.`,
    rm: () => `${S.prod[i].n} ürün listesinden silinecek.`
  }[c];

  if (c == 'shutdown') {
    const kCnt = S.kids.length;
    const masaKeys = new Set([
      ...Object.keys(S.open || {}),
      ...Object.keys(S.bills || {}).filter(key => !String(key).startsWith('k') && (S.bills[key] || []).length)
    ]);
    const mCnt = masaKeys.size;
    const openTot = Object.values(S.bills || {}).reduce((acc, l) => acc + total(l || []), 0);

    if (!kCnt && !mCnt) {
      ask(
        'Şu anda açık masa veya oyun kaydı bulunmuyor. Uygulama kapatılsın mı?',
        () => {
          try {
            window.close();
          } catch (err) {}
        },
        'Uygulamayı Kapat',
        'Vazgeç'
      );
      return;
    }

    ask(
      `Dikkat! Açık olan ${kCnt} oyun kaydı ve ${mCnt} masa hesabı (Toplam: ${tl(openTot)}) otomatik olarak kapatılıp satış raporlarına işlenecektir. Onaylıyor musunuz?`,
      run,
      'Tümünü Kapat',
      'Vazgeç'
    );
    return;
  }

  if (c == 'cancelmasa' || c == 'cancelkid') {
    ask(M(), run, 'Sil', 'Vazgeç');
    return;
  }

  if (M) {
    ask(M(), run);
  } else {
    run();
  }
});

// Seçim ve Dosya Değişiklik Olayları
document.addEventListener('change', async e => {
  if (e.target.id == 'kf-dur') {
    kidQMin = e.target.value;
    paintKidsRows();
    return;
  }

  if (e.target.id == 'kid-preset') {
    const f = $('kid');
    const item = S.kidsLog[+e.target.value];
    if (f && item) {
      if (f.elements.n) f.elements.n.value = item.n || '';
      if (f.elements.y) f.elements.y.value = item.y || '';
      if (f.elements.v) f.elements.v.value = item.v || '';
      if (f.elements.t) f.elements.t.value = item.t || '';
    }
    return;
  }

  if (e.target.id == 'other-prod' && e.target.value !== '') {
    const idx = +e.target.value;
    const p = S.prod[idx];
    if (p) {
      add(sel, p.n, p.f);
      e.target.value = '';
      e.target.blur();
      save();
    }
    return;
  }

  if (e.target.id == 'rep-day' && e.target.value) {
    repStart = e.target.value;
    repEnd = e.target.value;
    render();
    return;
  }

  if (e.target.id == 'rep-start' && e.target.value) {
    repStart = e.target.value;
    if (repEnd && repEnd < repStart) repEnd = repStart;
    render();
    return;
  }

  if (e.target.id == 'rep-end' && e.target.value) {
    repEnd = e.target.value;
    if (repStart && repEnd < repStart) repStart = repEnd;
    render();
    return;
  }

  if (e.target.id != 'restore') return;

  try {
    const y = JSON.parse(await e.target.files[0].text());
    if (!Array.isArray(y.prod) || !Array.isArray(y.kids)) throw 0;
    ask('Mevcut tüm kayıtlar silinip yedekteki kayıtlar yüklenecek. Geri alınamaz.', () => {
      S = y;
      S.kidsLog = S.kidsLog || [];
      if (!Number.isFinite(Number(S.play90)) || Number(S.play90) <= 0) {
        S.play90 = (Number(S.play) || 150) + (Number(S.half) || 100);
      }
      if (!Number.isFinite(Number(S.play120)) || Number(S.play120) <= 0) {
        S.play120 = (Number(S.play) || 150) * 2;
      }
      sel = 0;
      save();
    });
  } catch (x) {
    e.target.value = '';
    ask('Bu dosya bir ecela yedeği değil. Hiçbir şey değişmedi.', () => {});
  }
});

// Türkçe Baş Harf Büyütme ve Canlı Filtre Girişleri
const capWords = s =>
  s.replace(/(^|[\s\-/("“‘])(\p{L})(\p{L}*)/gu, (_, pre, first, rest) =>
    pre + first.toLocaleUpperCase('tr-TR') + rest.toLocaleLowerCase('tr-TR')
  );

document.addEventListener('input', e => {
  const el = e.target;
  if (!el || el.tagName != 'INPUT') return;

  if (el.id == 'kid-search') {
  kidSearch = el.value;
  tick();
  return;
}

  if (el.id == 'prod-search') {
  prodSearch = el.value;
  $('prod-tbody').innerHTML = prodRows();
  return;
}

  if (el.id == 'kf-name') {
    kidQName = el.value;
    paintKidsRows();
    return;
  }
  if (el.id == 'kf-parent') {
    kidQParent = el.value;
    paintKidsRows();
    return;
  }
  if (el.id == 'kf-phone') {
    kidQPhone = el.value;
    paintKidsRows();
    return;
  }
  if (el.id == 'kf-age') {
    kidQAge = el.value;
    paintKidsRows();
    return;
  }

  if (el.inputMode == 'decimal') return;

  const t = (el.type || 'text').toLowerCase();
  if (!['text', 'tel', 'search'].includes(t)) return;

  const start = el.selectionStart;
  const end = el.selectionEnd;
  const next = capWords(el.value);

  if (next !== el.value) {
    el.value = next;
    if (typeof start == 'number' && typeof end == 'number') {
      el.setSelectionRange(start, end);
    }
  }
});

setInterval(tick, 1000);
render();

// Form uyarıları Türkçe
document.addEventListener('invalid', e => {
  const el = e.target;
  el.setCustomValidity('');
  const v = el.validity;

  const msg = v.valueMissing
    ? (el.tagName == 'SELECT' ? 'Lütfen listeden bir seçim yapın.' : 'Lütfen bu alanı doldurun.')
    : v.patternMismatch ? 'Lütfen geçerli bir tutar girin (örn. 25 veya 25,50).'
    : v.badInput ? 'Lütfen geçerli bir sayı girin.'
    : v.rangeUnderflow ? `Değer en az ${el.min} olmalı.`
    : v.rangeOverflow ? `Değer en fazla ${el.max} olmalı.`
    : v.valid ? ''
    : 'Lütfen geçerli bir değer girin.';

  el.setCustomValidity(msg);
}, true);

// Alan düzeltilince uyarıyı temizle
['input', 'change'].forEach(type =>
  document.addEventListener(type, e => {
    const fields = e.target.form ? e.target.form.elements : [e.target];
    [...fields].forEach(el => el.setCustomValidity?.(''));
  }, true)
);

document.addEventListener('keydown', e => {
  if (e.key != 'Enter' || !e.target.closest('#set')) return;
  e.preventDefault();
  e.target.closest('.set-row')?.querySelector('button').click();
});

if ('serviceWorker' in navigator && location.protocol == 'https:') {
  navigator.serviceWorker.register('sw.js');
}