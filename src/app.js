/* ============================================================
   Matematik Yolu — Arayüz (tek sayfa, telefona göre)
   ============================================================ */
(function () {
  'use strict';
  const U = window.MY_U, V = window.MY_V, E = window.MY_E, MIS = window.MY_MIS;
  const { THEMES, SKILLS, SKILL, FORMATS, KITAP, GOREV } = window.MY_CUR;
  const $app = document.getElementById('app');
  const A = { st: E.load(), view: 'home', tab: 'yol', theme: 't1', ses: null, q: null, sel: null, input: '', hinted: false, showHint: false, fb: null, modal: null, onb: { step: 0, data: {} }, t0: 0, timer: null, mstate: '' };
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CL = window.MY_CLOUD;
  const save = () => { E.save(A.st); if (CL) CL.kaydet(A.st); if (A.st.aile && A.st.aile.kod) { A.st.aile.kirli = true; aileZamanla(); } };
  const todayXP = () => A.st.days[(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })()] || 0;

  /* ---------------- Ses efektleri (WebAudio, dosyasız) ---------------- */
  let ac = null;
  const tone = (f, d, type = 'sine', when = 0, vol = 0.14) => { if (!A.st.settings.sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, ac.currentTime + when); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + d); o.connect(g); g.connect(ac.destination); o.start(ac.currentTime + when); o.stop(ac.currentTime + when + d + 0.02); } catch (e) { } };
  // Ses tasarımı (dosyasız, WebAudio): zil + parıltı + whoosh + yumuşak "bonk" (incitmeyen hata sesi)
  const AC = () => { if (!A.st.settings.sound) return null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; } };
  const bell = (f, when = 0, vol = .12, len = .5) => { const c = AC(); if (!c) return; const t = c.currentTime + when; [1, 2.01, 3.02].forEach((m, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f * m; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol / (i * 1.8 + 1), t + .008); g.gain.exponentialRampToValueAtTime(0.0001, t + len / (i + 1)); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + len); }); };
  const whoosh = (when = 0, up = true, vol = .08, len = .35) => { const c = AC(); if (!c) return; const t = c.currentTime + when, n = c.sampleRate * len, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); src.buffer = b; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(up ? 400 : 2400, t); f.frequency.exponentialRampToValueAtTime(up ? 3200 : 300, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); src.connect(f); f.connect(g); g.connect(c.destination); src.start(t); };
  const pop = (f = 700, when = 0, vol = .1) => { const c = AC(); if (!c) return; const t = c.currentTime + when, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.2, t + .07); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + .12); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + .14); };
  const sfx = {
    ok: () => { bell(1046.5, 0, .11); bell(1568, .09, .1); whoosh(.02, true, .03, .25); },
    bad: () => { tone(196, .18, 'sine', 0, .1); tone(174.6, .22, 'sine', .1, .08); },           // yumuşak, cezalandırmayan
    tap: () => pop(900, 0, .035),
    pair: (k = 0) => { pop(660 + k * 140, 0, .09); bell(1318 + k * 180, .05, .06, .35); },
    win: () => { [523.3, 659.3, 784, 1046.5].forEach((f, i) => bell(f, i * .11, .1, .6)); whoosh(0, true, .05, .6); },
    badge: () => [784, 988, 1175, 1568].forEach((f, i) => bell(f, i * .09, .09, .5)),
    fire: () => { whoosh(0, true, .09, .4); [659.3, 880, 1108.7, 1318.5].forEach((f, i) => bell(f, .05 + i * .06, .08, .35)); },
    unstop: () => { whoosh(0, true, .1, .5); [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => bell(f, i * .07, .1, .5)); bell(2093, .4, .07, .9); },
    legend: () => { whoosh(0, true, .12, .7); [392, 523.3, 659.3, 784, 1046.5, 1318.5, 1568].forEach((f, i) => bell(f, i * .065, .1, .6)); [1046.5, 1318.5, 1568].forEach(f => bell(f, .55, .07, 1.2)); },
    grow: () => { [440, 554.4, 659.3, 880].forEach((f, i) => bell(f, i * .1, .09, .6)); },
    swoosh: () => whoosh(0, false, .05, .3),
  };

  /* ---------------- Sesli anlatım (cihaz TTS; üretimde ElevenLabs) ---------------- */
  const toSpeech = U.toSpeech;
  /* ---------- Konuşan Pi: ağız, sesin GERÇEK şiddetine göre açılıp kapanır (Web Audio analizi) ----------
     Pi'nin kayıtlı sesleri (Damla) çalarken AnalyserNode ile ses yüksekliği ölçülür → 0 kapalı, 1 yarım, 2 açık.
     Cihaz sesi (robot TTS) analiz edilemez; o konuşurken ağız doğal bir ritimle oynar. Hareketi azalt açıksa ağız oynamaz. */
  const DUDAK = { ac: null, an: null, buf: null, raf: 0, sahte: 0, seviye: 0 };
  const agizYaz = (v) => { if (v === DUDAK.seviye) return; DUDAK.seviye = v; document.querySelectorAll('.pikonus').forEach(e => { e.dataset.agiz = v; e.classList.toggle('konusuyor', v > 0 || !!DUDAK.aktif); }); };
  const dudakDur = () => { cancelAnimationFrame(DUDAK.raf); clearInterval(DUDAK.sahte); DUDAK.sahte = 0; DUDAK.aktif = false; DUDAK.seviye = -1; agizYaz(0); };
  const dudakBagla = (audio) => {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Ses bağlamı yalnız bir dokunuşla açılabilir; açık değilse sesi analize bağlamayız (yoksa ses kısılırdı), ritimli ağız oynar
    if (!DUDAK.ac || DUDAK.ac.state !== 'running') return dudakSahte(audio);
    try {
      DUDAK.ac.createMediaElementSource(audio).connect(DUDAK.an);
    } catch (e) { return dudakSahte(audio); }
    dudakDur(); DUDAK.aktif = true;
    const dongu = () => {
      DUDAK.an.getByteTimeDomainData(DUDAK.buf); let t = 0; for (let i = 0; i < DUDAK.buf.length; i++) { const x = (DUDAK.buf[i] - 128) / 128; t += x * x; }
      const rms = Math.sqrt(t / DUDAK.buf.length); agizYaz(rms > 0.11 ? 2 : rms > 0.035 ? 1 : 0);
      if (!audio.paused && !audio.ended) DUDAK.raf = requestAnimationFrame(dongu); else dudakDur();
    };
    audio.addEventListener('playing', () => { cancelAnimationFrame(DUDAK.raf); DUDAK.raf = requestAnimationFrame(dongu); }, { once: true });
    audio.addEventListener('ended', dudakDur, { once: true }); audio.addEventListener('pause', dudakDur, { once: true });
  };
  document.addEventListener('pointerdown', () => { try { if (!DUDAK.ac) { DUDAK.ac = new (window.AudioContext || window.webkitAudioContext)(); DUDAK.an = DUDAK.ac.createAnalyser(); DUDAK.an.fftSize = 512; DUDAK.an.smoothingTimeConstant = 0.55; DUDAK.an.connect(DUDAK.ac.destination); DUDAK.buf = new Uint8Array(DUDAK.an.fftSize); } if (DUDAK.ac.state === 'suspended') DUDAK.ac.resume(); } catch (e) { } }, { passive: true });
  // Analiz yapılamayan durumda (robot ses ya da eski tarayıcı) doğal ritimli ağız hareketi
  const dudakSahte = (audio) => {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    dudakDur(); DUDAK.aktif = true; let i = 0; const desen = [1, 2, 1, 0, 2, 1, 2, 0, 1, 2, 2, 1, 0];
    DUDAK.sahte = setInterval(() => agizYaz(desen[i++ % desen.length]), 110);
    if (audio) { audio.addEventListener('ended', dudakDur, { once: true }); audio.addEventListener('pause', dudakDur, { once: true }); }
  };
  const ttsSpeak = (text) => { if (!('speechSynthesis' in window)) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.onstart = () => dudakSahte(); u.onend = u.onerror = () => dudakDur(); u.lang = 'tr-TR'; u.rate = 0.95; u.pitch = 1.1; const v = speechSynthesis.getVoices().find(v => /^tr/i.test(v.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) { } };
  // Pi'nin ElevenLabs sesleri: sunucudaki manifest + mp3'ler. Dosyalar fetch ile alınır, telefonda saklanır (Cache API)
  // ve blob olarak çalınır. Böylece çevrimdışı katman ve "range" istekleri sesi bozamaz; ikinci açılışta internetsiz çalar.
  const AUDIO = { keys: null, cur: null, tok: 0, blob: {}, durum: 'yukleniyor', base: (CL && CL.sesAdresi) || 'audio/' };
  const SES_DEPO = 'pi-sesleri-damla-v1';
  try { caches.delete('pi-sesleri-v1'); } catch (e) { } // eski (Gamze) ses önbelleğini temizle
  AUDIO.hazir = fetch(AUDIO.base + 'manifest.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null)
    .then(m => { if (m && m.keys) { AUDIO.keys = new Set(m.keys); AUDIO.durum = 'hazir'; } else AUDIO.durum = 'yok'; })
    .catch(() => { AUDIO.durum = 'hata'; });
  const sesAl = async (key) => {
    if (AUDIO.blob[key]) return AUDIO.blob[key];
    const url = AUDIO.base + key + '.mp3'; let res = null, depo = null;
    try { depo = await caches.open(SES_DEPO); res = await depo.match(url); } catch (e) { }
    if (!res) { res = await fetch(url, { mode: 'cors' }); if (res.ok && depo) depo.put(url, res.clone()).catch(() => { }); }
    if (!res || !res.ok) throw new Error('ses yok');
    return (AUDIO.blob[key] = URL.createObjectURL(await res.blob()));
  };
  // Sık çalan kısa replikleri ve efektleri arka planda önceden indir (ilk dokunuştan sonra, ~1 MB)
  const onYukle = () => AUDIO.hazir.then(() => { if (!AUDIO.keys) return; const l = [...AUDIO.keys].filter(k => k.startsWith('pi_') || k.startsWith('sfx_')); let n = 0; const tek = () => { if (n >= l.length) return; sesAl(l[n++]).catch(() => { }).finally(() => setTimeout(tek, 120)); }; tek(); tek(); });
  AUDIO.hazir.then(() => setTimeout(() => { try { if (A.view !== 'lesson' && A.tab === 'profil') render(); } catch (e) { } }, 0));
  /* İnternetsiz kullanım için ön yükleme (07.11.2026): Pi'nin konu anlatımı (kart_*) ve yanılgı açıklaması (mis_*) sesleri
     açılıştan 25 sn sonra, yalnız uygun bağlantıda (veri tasarrufu kapalı, mobil veri değil, 2G/3G değil) arka planda tek tek
     telefona indirilir. Belleğe açılmaz (blob yok), yalnız ses deposuna yazılır; sonraki çalışta oradan gelir. Uygulamanın
     şu an kullandığı sürüm adları alınır (KART_SES_SURUM, MIS_SES_SURUM), eskileri indirilmez. */
  const CEVRIMDISI = { hazir: 0, toplam: 0, bekle: false, calisiyor: false };
  const baglantiUygun = () => { const c = navigator.connection; if (!c) return true; return !c.saveData && c.type !== 'cellular' && !/(^|-)(2g|3g)$/.test(c.effectiveType || ''); };
  async function cevrimdisiHazirla() {
    if (CEVRIMDISI.calisiyor || !AUDIO.keys || !('caches' in window)) return;
    const istenen = [];
    try { const C = window.MY_CUR; C.SKILLS.forEach(sk => Object.keys(C.FORMATS).forEach(f => istenen.push(kartSes(sk.id, f)))); Object.keys(window.MY_MIS || {}).forEach(id => istenen.push(misSes(id))); } catch (e) { return; }
    const liste = [...new Set(istenen)].filter(k => AUDIO.keys.has(k));
    let depo; try { depo = await caches.open(SES_DEPO); } catch (e) { return; }
    const var_ = new Set((await depo.keys()).map(r => r.url));
    const eksik = liste.filter(k => !var_.has(new URL(AUDIO.base + k + '.mp3', location.href).href));
    CEVRIMDISI.toplam = liste.length; CEVRIMDISI.hazir = liste.length - eksik.length;
    if (!eksik.length) return;
    if (!baglantiUygun()) { CEVRIMDISI.bekle = true; return; }
    CEVRIMDISI.calisiyor = true; CEVRIMDISI.bekle = false;
    try {
      for (const k of eksik) {
        if (!baglantiUygun() || !navigator.onLine) { CEVRIMDISI.bekle = true; break; }
        const url = AUDIO.base + k + '.mp3';
        try { const r = await fetch(url, { mode: 'cors' }); if (r.ok) { await depo.put(url, r); CEVRIMDISI.hazir++; } } catch (e) { break; }
        await new Promise(ok => setTimeout(ok, 400));
      }
    } finally { CEVRIMDISI.calisiyor = false; }
  }
  AUDIO.hazir.then(() => setTimeout(cevrimdisiHazirla, 25000));
  try { if (navigator.connection) navigator.connection.addEventListener('change', () => { if (CEVRIMDISI.bekle) setTimeout(cevrimdisiHazirla, 3000); }); } catch (e) { }
  document.addEventListener('pointerdown', function ilk() { document.removeEventListener('pointerdown', ilk); onYukle(); }, { once: true });
  const sesCal = (key, tok) => sesAl(key).then(u => { if (tok !== AUDIO.tok) return; const a = new Audio(u); AUDIO.cur = a; dudakBagla(a); return a.play(); });
  /* Doğru cevap efektleri uygulamayla gelir (07.11.2026, proje sahibi: «doğru yapınca hata yapmışız gibi bir ses patlıyor»):
     tools/efekt_uret.py ile kodla, yalnız majör akor notalarıyla üretilen yumuşak çan sesleri (img/efekt/*.mp3). Önceden
     yapay zekâyla üretilmiş sfx_ok/fire/unstop/legend/grow çalıyordu. Dosya gelmezse yine kendi sentez sesimiz çalar. */
  const YEREL_EFEKT = { ok: 1, fire: 1, unstop: 1, legend: 1, grow: 1 }, EFEKT_SES = {};
  const efektHazirla = () => Object.keys(YEREL_EFEKT).forEach(k => { if (EFEKT_SES[k]) return; try { const au = new Audio('img/efekt/' + k + '.mp3'); au.preload = 'auto'; au.load(); EFEKT_SES[k] = au; } catch (e) { } });
  document.addEventListener('pointerdown', efektHazirla, { once: true });
  Object.keys(YEREL_EFEKT).forEach(k => { const synth = sfx[k]; sfx[k] = (...a) => { if (!A.st.settings.sound) return; efektHazirla(); const kaynak = EFEKT_SES[k]; if (kaynak) { try { const au = kaynak.cloneNode(); au.volume = .65; au.play().catch(() => synth(...a)); return; } catch (e) { } } synth(...a); }; });
  ['bad', 'win', 'badge', 'swoosh'].forEach(k => { const synth = sfx[k]; sfx[k] = (...a) => { const key = 'sfx_' + k; if (A.st.settings.sound && AUDIO.keys && AUDIO.keys.has(key) && AUDIO.blob[key]) { try { const au = new Audio(AUDIO.blob[key]); au.volume = .7; au.play().catch(() => synth(...a)); return; } catch (e) { } } synth(...a); }; });
  const stopVoice = () => { AUDIO.tok++; dudakDur(); try { if (AUDIO.cur) { AUDIO.cur.pause(); AUDIO.cur = null; } if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { } };
  // robot=false: Pi'nin sabit replikleri. Pi sesi çalamazsa robot ses yerine sessiz kalınır (karakter bozulmasın).
  const say = (key, html, robot = true) => {
    if (!A.st.settings.voice) return; stopVoice(); const tok = AUDIO.tok; A.sonSes = key;  // sonSes: testler için
    const calis = () => {
      if (tok !== AUDIO.tok) return;
      if (key && AUDIO.keys && AUDIO.keys.has(key)) { sesCal(key, tok).catch(() => { if (robot && tok === AUDIO.tok) ttsSpeak(toSpeech(html)); }); return; }
      if (robot) ttsSpeak(toSpeech(html));
    };
    if (key && AUDIO.durum === 'yukleniyor') AUDIO.hazir.then(calis); else calis();
  };
  const speak = (html) => say(null, html);
  /* ---------- Pi soruyu kendi sesiyle okur (Damla) ----------
     Metin U.soruSesi ile hazırlanır, SHA-256 özetiyle depoda aranır (telefonda da saklanır). Yoksa soru-sesi fonksiyonu
     bir kez üretir. Sunucu reddederse (sözlük/kota) ya da 8 sn içinde gelmezse robot sese düşülür; çocuk sessiz kalmaz. */
  const SORU_DEPO = 'pi-soru-sesleri-v1';
  const ozet32 = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
  const zamanli = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('zaman aşımı')), ms))]);
  const soruSesiAl = async (metin) => {
    const url = CL.soruDepo + (await ozet32(metin)) + '.mp3';
    if (AUDIO.blob[url]) return AUDIO.blob[url];
    let depo = null, res = null; try { depo = await caches.open(SORU_DEPO); res = await depo.match(url); } catch (e) { }
    if (!res) {
      res = await fetch(url, { mode: 'cors' });
      if (!res.ok) {
        const r = await fetch(CL.soruSesiAdresi, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ metin }) });
        if (!r.ok) throw new Error('soru sesi: ' + r.status);
        res = await fetch(url, { mode: 'cors' }); if (!res.ok) throw new Error('soru sesi yok');
      }
      if (depo) depo.put(url, res.clone()).catch(() => { });
    }
    return (AUDIO.blob[url] = URL.createObjectURL(await res.blob()));
  };
  const SIRA_AD = ['Bir', 'İki', 'Üç', 'Dört', 'Beş'];
  const sikMetinleri = (q) => !A.st.settings.siklar || !q.options || ['cmp', 'tf'].includes(q.type) || q.hata === 'kim' || q.cards ? []
    : q.options.map((o, i) => (A.elenen || []).includes(i) ? null : `${SIRA_AD[i] || i + 1}: ${U.sikSesi(o.t)}`).filter(Boolean).filter(t => t.length <= 250);
  const soruOku = () => {
    const q = A.q; if (!q || !A.st.settings.voice) return;
    const metin = q.okuma || q.prompt, yedek = metin + '. ' + (['input', 'kes', 'match', 'tablo', 'kur', 'olc', 'graf'].includes(q.type) ? '' : q.type === 'cmp' ? `${q.cmp[0]} ile ${q.cmp[1]}` : (q.options || []).map(o => o.t).join('. '));
    if (!CL || !CL.soruDepo || !window.crypto || !crypto.subtle) return speak(yedek);
    stopVoice(); const tok = AUDIO.tok, pk = () => document.querySelectorAll('.pikonus');
    pk().forEach(e => e.classList.add('dusunuyor'));
    // "Pi şıkları da okusun" açıksa her şık ayrı bir kısa kayıt olur ("İki: Dar açı."); aynı şık başka soruda gelince kredi harcanmaz
    const parcalar = [U.soruSesi(metin)].concat(sikMetinleri(q));
    zamanli(Promise.all(parcalar.map(soruSesiAl)), 8000 + 2500 * (parcalar.length - 1))
      .then(async (ul) => { for (const u of ul) { if (tok !== AUDIO.tok) return; const a = new Audio(u); AUDIO.cur = a; dudakBagla(a); await new Promise((ok) => { a.onended = ok; a.onerror = ok; a.play().catch(ok); }); await new Promise(r => setTimeout(r, 250)); } })
      .catch(() => { if (tok === AUDIO.tok) say(null, yedek); })
      .finally(() => pk().forEach(e => e.classList.remove('dusunuyor')));
  };
  /* ---------- Mini ders: Pi anlatır, anlattığı cümle/adım o anda parlar (karaoke) ----------
     Kayıtlı kart sesi çalarken her parçanın başlama anı, metindeki payına göre sesin süresinden hesaplanır
     (ek ses üretimi gerekmez). Ses yoksa ya da kapalıysa parçalar okuma hızında sırayla açılır. Şekiller çizilerek gelir. */
  /* Adım adım canlanan sahneler: "Adım adım" kartında Pi hangi adımı anlatıyorsa şekil o adıma geçer.
     Sayılar burada sabit örnektir ve elle doğrulanmıştır (8+4=12, 12×2=24; 5×3=15; (3+5)×2²−4=28; 15 702 436 018). */
  const DS = (w, h, ic) => `<svg class="vis ds" viewBox="0 0 ${w} ${h}" role="img" aria-label="adım adım şekil">${ic}</svg>`;
  // Uzun yazı kutudan taşmasın: tahmini genişlik sığmıyorsa textLength ile sıkıştırılır (yazı tipi küçülmez, harf aralığı daralır)
  const dsSig = (t, k, yer) => { const n = String(t).replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '·').length, w = n * (/ds-ifade/.test(k) ? 15 : /ds-buyuk/.test(k) ? 11.5 : /\bsm\b/.test(k) ? 6.6 : 8.8); return w > yer ? ` textLength="${Math.max(40, yer).toFixed(0)}" lengthAdjust="spacingAndGlyphs"` : ''; };
  const dsYazi = (x, y, t, k = '') => `<text x="${x}" y="${y}" text-anchor="middle" class="tx ds-tx ${k}"${dsSig(t, k, 2 * Math.min(x, 300 - x) - 8)}>${t}</text>`;
  const DERS_SAHNE = {
    a_cevre: (i) => {
      const R = 'M60,40 H240 V130 H60 Z', ust = i >= 1 ? 'ds-vurgu' : '', hepsi = i >= 2 ? 'ds-vurgu' : '';
      return DS(300, 190, `<rect x="60" y="40" width="180" height="90" class="f2"/>
        <path d="M60,40 H240" class="ln ${ust}"/><path d="M240,40 V130" class="ln ${ust}"/><path d="M240,130 H60" class="ln ${hepsi}"/><path d="M60,130 V40" class="ln ${hepsi}"/>
        ${dsYazi(150, 30, '8 cm', i === 0 ? 'ds-parla' : '')}<text x="250" y="90" class="tx ds-tx ${i === 0 ? 'ds-parla' : ''}">4 cm</text>
        ${i === 2 ? `<circle r="9" class="ds-pi"><animateMotion dur="2.4s" repeatCount="indefinite" path="${R}"/></circle>` : ''}
        ${i === 1 ? dsYazi(150, 170, '8 + 4 = 12', 'ds-buyuk ds-gel') : i === 2 ? dsYazi(150, 170, '12 × 2 = 24', 'ds-buyuk ds-gel') : i >= 3 ? dsYazi(150, 170, 'Çevre = 24 cm', 'ds-buyuk ds-gel ds-yesil') : ''}`);
    },
    a_alan: (i) => {
      let k = ''; for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) k += `<rect x="${60 + c * 36}" y="${30 + r * 36}" width="36" height="36" class="${i >= 2 ? 'ds-kare' : 'ds-bos'}" style="animation-delay:${(r * 5 + c) * 0.08}s"/>`;
      return DS(300, 190, `${k}<rect x="60" y="30" width="180" height="108" class="ln"/>
        <path d="M60,30 H240" class="ln ${i === 0 ? 'ds-vurgu' : ''}"/><path d="M60,30 V138" class="ln ${i === 1 ? 'ds-vurgu' : ''}"/>
        ${dsYazi(150, 22, '5 cm', i === 0 ? 'ds-parla' : '')}<text x="10" y="90" class="tx ds-tx ${i === 1 ? 'ds-parla' : ''}">3 cm</text>
        ${i === 2 ? dsYazi(150, 172, '5 × 3 = 15 kare', 'ds-buyuk ds-gel') : i >= 3 ? dsYazi(150, 172, 'Alan = 15 cm²', 'ds-buyuk ds-gel ds-yesil') : ''}`);
    },
    f_denk: (i) => {
      const serit = (y, n, b, et) => { let r = ''; const w = 200 / n; for (let j = 0; j < n; j++) r += `<rect x="${50 + j * w}" y="${y}" width="${w}" height="34" class="${j < b ? 'f1' : 'f0'} ds-gel"/>`; return r + `<text x="262" y="${y + 23}" class="tx ds-tx">${et}</text>`; };
      if (i === 0) return DS(320, 150, serit(20, 2, 1, '1/2') + dsYazi(150, 85, '× 2 ↓', 'ds-parla') + serit(98, 4, 2, '2/4'));
      if (i === 1) return DS(320, 150, serit(20, 8, 4, '4/8') + dsYazi(150, 85, '÷ 2 ↓', 'ds-parla') + serit(98, 4, 2, '2/4'));
      return DS(320, 170, serit(20, 2, 1, '1/2') + dsYazi(150, 85, '+1 eklersen…', 'ds-kirmizi') + serit(98, 3, 2, '2/3') + dsYazi(150, 160, 'Aynı değil! ✗', 'ds-buyuk ds-kirmizi ds-gel'));
    },
    e_oncelik: (i) => {
      const satir = [['(3 + 5)', ' × 2² − 4'], ['8 × ', '2²', ' − 4'], ['', '8 × 4', ' − 4'], ['', '32 − 4']][Math.min(i, 3)];
      const ifade = satir.length === 2 ? `<tspan class="ds-kutu">${satir[0]}</tspan>${satir[1]}` : `${satir[0]}<tspan class="ds-kutu">${satir[1]}</tspan>${satir[2]}`;
      const etiket = ['1) Parantez', '2) Üslü ifade', '3) Çarpma, bölme', '4) Toplama, çıkarma'][Math.min(i, 3)];
      return DS(300, 150, `${dsYazi(150, 30, etiket, 'ds-parla')}<text x="150" y="85" text-anchor="middle" class="tx ds-tx ds-ifade ds-gel">${ifade}</text>${i >= 3 ? dsYazi(150, 130, '= 28', 'ds-buyuk ds-yesil ds-gel') : ''}`);
    },
    n_okuma: (i) => {
      const bol = ['15', '702', '436', '018'], ad = ['milyar', 'milyon', 'bin', '(birler)'], x = [52, 118, 184, 250];
      if (i <= 2) return DS(300, 170, bol.map((b, k) => `<rect x="${x[k] - 30}" y="20" width="60" height="44" rx="10" class="ds-bolum c${k}" style="opacity:.25"/>${dsYazi(x[k], 50, b, 'ds-buyuk')}`).join('')
        + (i >= 1 ? ad.map((a, k) => dsYazi(x[k], 88, a, 'ds-gel')).join('') : '')
        + (i >= 2 ? `<text x="150" y="128" text-anchor="middle" class="tx ds-tx sm ds-gel">on beş milyar yedi yüz iki milyon</text><text x="150" y="150" text-anchor="middle" class="tx ds-tx sm ds-gel">dört yüz otuz altı bin on sekiz</text>` : ''));
      if (i === 3) return DS(300, 150, dsYazi(150, 50, '5 <tspan class="ds-cizik">000</tspan> 120', 'ds-buyuk') + dsYazi(150, 85, 'bin bölüğü 000 → okunmaz', 'ds-parla') + dsYazi(150, 125, 'beş milyon yüz yirmi', 'ds-gel'));
      return DS(300, 150, dsYazi(150, 45, 'yedi milyon altı', 'ds-gel') + dsYazi(150, 85, '↓', 'ds-parla') + dsYazi(150, 125, '7 <tspan class="ds-kutu">000 00</tspan>6', 'ds-buyuk ds-gel'));
    },
  };
  /* ---------- Kalan 30 konunun adım adım sahneleri (25.10.2026) ----------
     Her sahne kartın "Adım adım" maddeleriyle aynı sırada ilerler (i = Pi'nin anlattığı adım). Örnek sayılar elle hesaplandı;
     test/test_sahne.js her sahnenin her adımda geçerli SVG ürettiğini ve yazdığı işlemlerin doğru olduğunu denetler. */
  const dsY = (x, y, t, k = '') => dsYazi(x, y, t, k);
  const dsSol = (x, y, t, k = '') => `<text x="${x}" y="${y}" class="tx ds-tx ${k}"${dsSig(t, k, 300 - x - 6)}>${t}</text>`;
  const dsOk = (x1, y1, x2, y2, k = '') => { const a = Math.atan2(y2 - y1, x2 - x1), u = 9, p = (d) => `${(x2 - u * Math.cos(a + d)).toFixed(1)},${(y2 - u * Math.sin(a + d)).toFixed(1)}`; return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="ln ${k}"/><polygon points="${x2},${y2} ${p(0.45)} ${p(-0.45)}" class="ds-okucu ${k}"/>`; };
  const dsNokta = (x, y, ad, k = '') => `<circle cx="${x}" cy="${y}" r="5" class="ds-nokta ${k}"/>${ad ? `<text x="${x}" y="${y + 22}" text-anchor="middle" class="tx ds-tx sm">${ad}</text>` : ''}`;
  const dsKol = (x, y, a, L = 100) => [x + L * Math.cos(a * Math.PI / 180), y - L * Math.sin(a * Math.PI / 180)].map(v => +v.toFixed(1));
  const dsYay = (x, y, a1, a2, r = 30, k = '') => { const [x1, y1] = dsKol(x, y, a1, r), [x2, y2] = dsKol(x, y, a2, r); return `<path d="M${x1},${y1} A${r},${r} 0 ${a2 - a1 > 180 ? 1 : 0} 0 ${x2},${y2}" class="ln thin ${k}"/>`; };
  const dsSerit = (x, y, w, n, b, k = 'f1') => { let r = ''; for (let j = 0; j < n; j++) r += `<rect x="${(x + j * w / n).toFixed(1)}" y="${y}" width="${(w / n).toFixed(1)}" height="26" class="${j < b ? k : 'f0'}"/>`; return r; };
  const dsKutu = (x, y, w, h, t, k = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" class="ds-kutu-r ${k}"/>${dsY(x + w / 2, y + h / 2 + 6, t, k.includes('on') ? 'ds-parla' : '')}`;
  const dsPasta = (cx, cy, r, n, boya, k = 'f1') => { let s = ''; for (let j = 0; j < n; j++) { const a1 = -90 + j * 360 / n, a2 = a1 + 360 / n, p = (a) => `${(cx + r * Math.cos(a * Math.PI / 180)).toFixed(1)},${(cy + r * Math.sin(a * Math.PI / 180)).toFixed(1)}`; s += `<path d="M${cx},${cy} L${p(a1)} A${r},${r} 0 0 1 ${p(a2)} Z" class="${boya.includes(j) ? k : 'f0'}"/>`; } return s; };
  Object.assign(DERS_SAHNE, {
    g_temel: (i) => {
      const s = (n) => i === n ? 'ds-vurgu' : '';
      return DS(300, 190, `${dsNokta(60, 40, 'A')}<line x1="60" y1="40" x2="220" y2="40" class="ln ${s(1)} ${s(4)}"/>${dsNokta(220, 40, 'B')}${dsSol(236, 46, i === 4 ? '|AB| = 5 cm' : '[AB]', i === 1 || i === 4 ? 'ds-parla' : '')}
        ${dsNokta(60, 100, 'A')}${dsOk(60, 100, 230, 100, s(2))}${dsNokta(150, 100, 'B')}${dsSol(240, 106, '[AB', i === 2 ? 'ds-parla' : '')}
        ${dsOk(150, 160, 40, 160, s(3))}${dsOk(150, 160, 230, 160, s(3))}${dsNokta(100, 160, '')}${dsNokta(190, 160, '')}${dsSol(240, 166, 'AB', i === 3 ? 'ds-parla' : '')}
        ${i === 0 ? dsY(150, 192, 'Uçlara bak: nokta mı, ok mu?', 'ds-parla ds-gel') : ''}`).replace('viewBox="0 0 300 190"', 'viewBox="0 0 300 200"');
    },
    g_cember: (i) => DS(300, 200, `<circle cx="150" cy="95" r="65" class="ln"/>
      ${i >= 2 ? `<line x1="85" y1="95" x2="215" y2="95" class="ln ds-vurgu"/>` : i >= 1 ? `<line x1="150" y1="95" x2="215" y2="95" class="ln ds-vurgu"/>` : ''}
      ${dsNokta(150, 95, 'O', i === 0 ? 'ds-dolu' : '')}
      ${dsY(150, 188, ['Merkez: O', 'Yarıçap r = 3 cm', 'Çap R = 2 × 3 = 6 cm', 'Çap 8 cm → 8 ÷ 2 = 4 cm'][Math.min(i, 3)], `ds-buyuk ds-gel ${i === 3 ? 'ds-yesil' : i ? 'ds-parla' : ''}`)}`),
    g_dikme_paralel: (i) => {
      if (i <= 1) return DS(300, 180, `<line x1="30" y1="50" x2="270" y2="50" class="ln ${i === 1 ? 'ds-vurgu' : ''}"/><line x1="30" y1="110" x2="270" y2="110" class="ln ${i === 1 ? 'ds-vurgu' : ''}"/>
        ${i === 1 ? [70, 150, 230].map(x => `<line x1="${x}" y1="50" x2="${x}" y2="110" class="ln dash"/>`).join('') + dsY(150, 160, 'Hiç kesişmez, arası hep aynı → //', 'ds-buyuk ds-gel ds-yesil') : dsY(150, 160, 'Kesişiyorlar mı?', 'ds-buyuk ds-parla')}`);
      const rot = i === 4 ? 'transform="rotate(-30 150 90)"' : '';
      return DS(300, 180, `<g ${rot}><line x1="40" y1="90" x2="260" y2="90" class="ln"/><line x1="150" y1="20" x2="150" y2="160" class="ln"/>
        ${i >= 3 ? '<rect x="150" y="72" width="18" height="18" class="ds-kare-isaret"/>' : `<circle cx="150" cy="90" r="14" class="ln thin ds-vurgu"/>`}</g>
        ${dsY(150, 176, i === 2 ? 'Kesişme noktasındaki açıya bak' : i === 3 ? '90° → dik (⊥)' : 'Döndürsen de dik: ⊥', `ds-gel ${i >= 3 ? 'ds-yesil ds-buyuk' : 'ds-parla'}`)}`);
    },
    g_aci: (i) => {
      const V = [115, 150], a = [60, 50, 90, 130, 50][Math.min(i, 4)], [x, y] = dsKol(V[0], V[1], a, 100);
      const tur = ['Dik açıyla karşılaştır', 'Dar açı: 50° &lt; 90°', 'Dik açı: 90°', 'Geniş açı: 130°', 'Açıölçer 50° gösteriyor'][Math.min(i, 4)];
      const olcer = i === 4 ? `<path d="M${V[0] - 88},${V[1]} A88,88 0 0 1 ${V[0] + 88},${V[1]}" class="ln thin"/>${[0, 30, 60, 90, 120, 150, 180].map(t => { const [tx, ty] = dsKol(V[0], V[1], t, 98); return `<text x="${tx}" y="${ty + 4}" text-anchor="middle" class="tx sm">${t}</text>`; }).join('')}` : '';
      return DS(300, 190, `${olcer}${i === 0 ? `<line x1="${V[0]}" y1="${V[1]}" x2="${V[0]}" y2="${V[1] - 110}" class="ln dash"/>` : ''}
        <line x1="${V[0]}" y1="${V[1]}" x2="${V[0] + 140}" y2="${V[1]}" class="ln"/><line x1="${V[0]}" y1="${V[1]}" x2="${x}" y2="${y}" class="ln ds-vurgu"/>
        ${a === 90 ? `<rect x="${V[0]}" y="${V[1] - 18}" width="18" height="18" class="ds-kare-isaret"/>` : dsYay(V[0], V[1], 0, a, 32, 'ds-vurgu')}
        ${dsY(150, 182, tur, `ds-gel ${i >= 1 ? 'ds-buyuk' : 'ds-parla'}`)}`);
    },
    g_aci_iliski: (i) => {
      if (i === 0) return DS(300, 160, dsY(150, 55, 'Tümler → toplam 90°', 'ds-buyuk ds-gel') + dsY(150, 105, 'Bütünler → toplam 180°', 'ds-buyuk ds-gel'));
      const V = [80, 140];
      if (i === 1) { const [x, y] = dsKol(V[0], V[1], 35, 120); return DS(300, 190, `<line x1="80" y1="140" x2="230" y2="140" class="ln"/><line x1="80" y1="140" x2="80" y2="20" class="ln"/><line x1="80" y1="140" x2="${x}" y2="${y}" class="ln ds-vurgu"/><rect x="80" y="122" width="18" height="18" class="ds-kare-isaret"/>${dsSol(150, 132, '35°')}${dsSol(96, 70, '?', 'ds-parla')}${dsY(150, 180, '90 − 35 = 55°', 'ds-buyuk ds-gel ds-yesil')}`); }
      if (i === 2) { const [x, y] = dsKol(150, 140, 120, 110); return DS(300, 190, `<line x1="30" y1="140" x2="270" y2="140" class="ln"/><line x1="150" y1="140" x2="${x}" y2="${y}" class="ln ds-vurgu"/>${dsYay(150, 140, 0, 120, 28)}${dsSol(178, 118, '120°')}${dsSol(100, 128, '?', 'ds-parla')}${dsY(150, 180, '180 − 120 = 60°', 'ds-buyuk ds-gel ds-yesil')}`); }
      return DS(300, 190, `<line x1="40" y1="40" x2="260" y2="150" class="ln"/><line x1="40" y1="150" x2="260" y2="40" class="ln"/>${dsSol(138, 75, '60°', 'ds-parla')}${dsSol(138, 130, '60°', 'ds-parla ds-gel')}${dsSol(80, 100, '120°')}${dsSol(190, 100, '120°')}${dsY(150, 182, 'Ters açılar eşit', 'ds-buyuk ds-gel ds-yesil')}`);
    },
    g_cokgen: (i) => {
      const n = i === 3 ? 6 : 5, P = Array.from({ length: n }, (_, k) => dsKol(150, 92, 90 + k * 360 / n, 65));
      const kenar = P.map((p, k) => { const q = P[(k + 1) % n]; return `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" class="ln ${i === 0 || i === 3 ? 'ds-vurgu' : ''}"/>${i === 0 ? `<text x="${((p[0] + q[0]) / 2 + (p[0] + q[0] - 300) / 9).toFixed(0)}" y="${((p[1] + q[1]) / 2 + (p[1] + q[1] - 184) / 9 + 5).toFixed(0)}" text-anchor="middle" class="tx sm ds-parla">${k + 1}</text>` : ''}`; }).join('');
      const kose = i === 1 ? P.map(p => dsNokta(p[0], p[1], '', 'ds-dolu')).join('') : '';
      const kosegen = i === 2 ? `<line x1="${P[0][0]}" y1="${P[0][1]}" x2="${P[2][0]}" y2="${P[2][1]}" class="ln ds-vurgu"/>` : '';
      const alt = ['5 kenar → beşgen', '5 köşe, 5 iç açı', 'Turuncu: köşegen · Siyah: kenar', 'Düzgün altıgen: kenarlar eşit, açılar eşit'][i];
      return DS(300, 190, kenar + kose + kosegen + dsY(150, 182, alt, 'ds-gel ds-buyuk'));
    },
    g_ucgen: (i) => {
      const A = [70, 150], B = [230, 150], C = [165, 37];
      // 03.11.2026: tepe açısı tepenin ÜSTÜNDE (içeride yazıya yer yoktu, kenarlara biniyordu); her köşede yay
      const yay = (P, Q, R, r) => { const a1 = Math.atan2(Q[1] - P[1], Q[0] - P[0]), a2 = Math.atan2(R[1] - P[1], R[0] - P[0]); let d = a2 - a1; while (d <= -Math.PI) d += 2 * Math.PI; while (d > Math.PI) d -= 2 * Math.PI; return `<path d="M${(P[0] + r * Math.cos(a1)).toFixed(1)},${(P[1] + r * Math.sin(a1)).toFixed(1)} A${r},${r} 0 0 ${d > 0 ? 1 : 0} ${(P[0] + r * Math.cos(a2)).toFixed(1)},${(P[1] + r * Math.sin(a2)).toFixed(1)}" fill="none" stroke="var(--accent)" stroke-width="3"/>`; };
      return DS(300, 200, `<polygon points="${A} ${B} ${C}" class="f2"/>${yay(A, B, C, 22)}${yay(B, C, A, 22)}${yay(C, A, B, 18)}${dsY(108, 140, '50°')}${dsY(194, 140, '60°')}${dsY(165, 26, i >= 1 ? '70°' : '?', i >= 2 ? 'ds-parla ds-buyuk' : 'ds-parla')}
        ${dsY(150, 190, ['50 + 60 = 110', '180 − 110 = 70°', 'En büyük açı: 70°', '70° &lt; 90° → dar açılı üçgen'][Math.min(i, 3)], `ds-buyuk ds-gel ${i >= 3 ? 'ds-yesil' : ''}`)}`);
    },
    n_basamak: (i) => {
      const r = ['5', '3', '8', '2'], ad = ['binler', 'yüzler', 'onlar', 'birler'], d = ['1 000', '100', '10', '1'], x = [60, 120, 180, 240];
      return DS(300, 190, r.map((c, k) => `<rect x="${x[k] - 24}" y="22" width="48" height="48" rx="10" class="${k === 1 ? 'ds-kutu-r on' : 'ds-kutu-r'}"/>${dsY(x[k], 56, c, 'ds-buyuk')}${dsY(x[k], 90, ad[k], 'sm')}${i >= 1 ? dsY(x[k], 110, d[k], `sm ds-gel ${k === 1 ? 'ds-parla' : ''}`) : ''}`).join('')
        + dsY(150, 160, ['3 sağdan 3. basamakta: yüzler', '3 yüzler basamağında: 100', '3 × 100 = 300', '5 382 = 5 000 + 300 + 80 + 2'][Math.min(i, 3)], `ds-buyuk ds-gel ${i >= 3 ? 'ds-yesil' : ''}`));
    },
    n_karsilastir: (i) => {
      if (i <= 1) return DS(300, 160, dsY(150, 50, '45 210 → 5 basamak', 'ds-buyuk') + dsY(150, 90, '9 870 → 4 basamak', 'ds-buyuk') + (i === 1 ? dsY(150, 140, '45 210 > 9 870', 'ds-buyuk ds-gel ds-yesil') : ''));
      const a = '72418', b = '72391', x = [70, 110, 150, 190, 230];
      return DS(300, 170, [...a].map((c, k) => dsY(x[k], 50, c, `ds-buyuk ${k < 2 ? 'ds-gri' : k === 2 && i === 3 ? 'ds-parla' : ''}`)).join('') + [...b].map((c, k) => dsY(x[k], 90, c, `ds-buyuk ${k < 2 ? 'ds-gri' : k === 2 && i === 3 ? 'ds-parla' : ''}`)).join('')
        + dsY(150, 140, i === 2 ? 'Soldan başla: 7 = 7, 2 = 2…' : '4 > 3 → 72 418 > 72 391', `ds-buyuk ds-gel ${i === 3 ? 'ds-yesil' : ''}`));
    },
    n_toplacikar: (i) => {
      if (i <= 2) { const s = (r, k = '') => dsSol(120, r[1], r[0], `ds-buyuk ds-mono ${k}`);
        return DS(300, 190, `${i === 2 ? dsSol(120, 22, ' 1 1', 'sm ds-parla ds-mono') : ''}${s(['  368', 50])}${s(['+ 254', 82])}<line x1="110" y1="94" x2="200" y2="94" class="ln"/>${i === 2 ? s(['  622', 124], 'ds-yesil ds-gel') : ''}
          ${i === 1 ? '<rect x="170" y="30" width="26" height="60" rx="6" class="ds-cerceve"/>' + dsY(150, 170, 'Birler: 8 + 4 = 12', 'ds-parla ds-gel') : i === 2 ? dsY(150, 170, '12 → 2 yaz, 1 elde · 6 + 5 + 1 = 12 → 2 yaz, 1 elde', 'sm ds-gel') : dsY(150, 170, 'Birler birlerin, onlar onların altına', 'ds-parla')}`); }
      if (i === 3) return DS(300, 190, `${dsSol(120, 22, '  4 12', 'sm ds-parla ds-mono')}<text x="120" y="50" class="tx ds-tx ds-buyuk ds-mono">  <tspan class="ds-cizik">52</tspan></text>${dsSol(120, 82, '− 27', 'ds-buyuk ds-mono')}<line x1="110" y1="94" x2="190" y2="94" class="ln"/>${dsSol(120, 124, '  25', 'ds-buyuk ds-mono ds-yesil ds-gel')}${dsY(150, 170, '2 &lt; 7 → onluk boz: 12 − 7 = 5, 4 − 2 = 2', 'sm ds-gel')}`);
      return DS(300, 160, dsY(150, 55, '? + 27 = 52', 'ds-buyuk') + dsY(150, 95, '52 − 27 = 25', 'ds-buyuk ds-gel ds-parla') + dsY(150, 135, 'Kontrol: 25 + 27 = 52 ✓', 'ds-gel ds-yesil'));
    },
    n_carpbol: (i) => {
      if (i === 0) return DS(300, 150, `<text x="150" y="60" text-anchor="middle" class="tx ds-tx ds-ifade">4<tspan class="ds-kutu">0</tspan> × 3<tspan class="ds-kutu">00</tspan></text>${dsY(150, 110, '1 + 2 = 3 sıfır', 'ds-buyuk ds-gel')}`);
      if (i === 1) return DS(300, 150, dsY(150, 50, '4 × 3 = 12', 'ds-buyuk') + `<text x="150" y="100" text-anchor="middle" class="tx ds-tx ds-ifade ds-gel">12<tspan class="ds-kutu">000</tspan></text>` + dsY(150, 135, '40 × 300 = 12 000', 'ds-gel ds-yesil'));
      if (i === 2) return DS(300, 150, `<text x="150" y="50" text-anchor="middle" class="tx ds-tx ds-ifade">6 00<tspan class="ds-cizik">0</tspan> ÷ 3<tspan class="ds-cizik">0</tspan></text>${dsY(150, 95, '600 ÷ 3 = 200', 'ds-buyuk ds-gel')}${dsY(150, 135, '6 000 ÷ 30 = 200', 'ds-gel ds-yesil')}`);
      return DS(300, 200, `${dsSol(130, 30, '   23', 'ds-buyuk ds-mono')}${dsSol(130, 58, '×  14', 'ds-buyuk ds-mono')}<line x1="120" y1="68" x2="200" y2="68" class="ln"/>${dsSol(130, 96, '   92', 'ds-buyuk ds-mono ds-gel')}${dsSol(130, 124, '  23', 'ds-buyuk ds-mono ds-gel ds-parla')}<line x1="120" y1="134" x2="200" y2="134" class="ln"/>${dsSol(130, 162, '  322', 'ds-buyuk ds-mono ds-yesil ds-gel')}${dsY(150, 192, '23 × 1 sonucu bir basamak sola', 'sm ds-parla')}`);
    },
    n_problem: (i) => {
      const s = [['Verilen: 3 defter, tanesi 15 TL, 100 TL ödendi', 'İstenen: para üstü'], ['Önce çarpma (toplam tutar),', 'sonra çıkarma (para üstü)'], ['3 × 15 = 45 TL', 'ara sonuç: toplam tutar'], ['100 − 45 = 55 TL', 'para üstü'], ['Kontrol: 55 + 45 = 100 ✓', 'mantıklı: para üstü 100 TL\'den az']][Math.min(i, 4)];
      return DS(300, 160, `<text x="150" y="28" text-anchor="middle" class="tx sm">📒 3 defter × 15 TL · 💵 100 TL</text>${dsY(150, 80, s[0], `ds-gel ${i >= 2 ? 'ds-buyuk' : ''} ${i === 3 ? 'ds-yesil' : ''}`)}${dsY(150, 115, s[1], 'sm ds-gel ds-parla')}`);
    },
    n_tahmin: (i) => {
      const r = ['4', '6', '8', '3'], x = [90, 130, 170, 210], k = (j) => (i === 0 && j === 1) || (i === 1 && j === 2) ? 'ds-parla' : '';
      return DS(300, 170, (i <= 2 ? r.map((c, j) => dsY(x[j], 60, c, `ds-ifade ${k(j)}`)).join('') + (i >= 0 ? dsY(130, 88, '▲ yüzler', i === 0 ? 'sm ds-parla' : 'sm') : '') : dsY(150, 60, '4 700', 'ds-ifade ds-yesil ds-gel'))
        + dsY(150, 140, ['Yüzlüğe yuvarla: yüzler basamağı 6', 'Sağındaki rakam: 8', '8 ≥ 5 → 6 bir artar: 7', 'Sağdakiler 0 olur: 4 683 ≈ 4 700'][Math.min(i, 3)], `ds-buyuk ds-gel ${i === 3 ? 'ds-yesil' : ''}`));
    },
    a_cevre_alan: (i) => DS(300, 190, `<rect x="60" y="30" width="180" height="110" class="${i === 2 ? 'ds-kare' : 'f0'}"/>
      <rect x="60" y="30" width="180" height="110" class="ln ${i === 1 ? 'ds-vurgu' : ''}" fill="none"/>${dsY(150, 22, '6 m', 'sm')}<text x="248" y="90" class="tx sm">4 m</text>
      ${i === 0 ? dsY(150, 92, 'Etrafı mı? İçi mi?', 'ds-buyuk ds-parla') : ''}${i === 1 ? dsY(150, 92, 'Çit → çevre', 'ds-buyuk ds-parla ds-gel') : ''}${i === 2 ? dsY(150, 92, 'Halı → alan', 'ds-buyuk ds-parla ds-gel') : ''}
      ${i === 3 ? dsY(150, 165, 'Ç = 2 × (6 + 4) = 20 m', 'ds-gel') + dsY(150, 186, 'A = 6 × 4 = 24 m²', 'ds-gel ds-yesil') : ''}`),
    f_tur: (i) => {
      if (i === 0) return DS(300, 150, `<text x="150" y="80" text-anchor="middle" class="tx ds-tx ds-ifade"><tspan class="ds-kutu">3</tspan></text><line x1="132" y1="92" x2="168" y2="92" class="ln"/><text x="150" y="124" text-anchor="middle" class="tx ds-tx ds-ifade"><tspan class="ds-kutu">5</tspan></text>${dsSol(185, 80, '← pay', 'sm')}${dsSol(185, 124, '← payda', 'sm')}`);
      if (i === 1) return DS(300, 130, dsSerit(50, 30, 200, 4, 1) + dsY(150, 95, '1/4 → pay 1: birim kesir', 'ds-buyuk ds-gel'));
      if (i === 2) return DS(300, 130, dsSerit(50, 30, 200, 5, 3) + dsY(150, 95, '3/5 → 3 &lt; 5: bir bütünden küçük', 'ds-buyuk ds-gel'));
      return DS(300, 160, dsSerit(20, 30, 120, 4, 4) + dsSerit(160, 30, 120, 4, 3) + dsY(150, 90, '7/4 → 7 ≥ 4: bileşik kesir', `ds-buyuk ds-gel ${i === 3 ? '' : 'ds-gri'}`) + (i === 4 ? dsY(150, 135, '7 ÷ 4 → bölüm 1, kalan 3 → 1 tam 3/4', 'ds-buyuk ds-gel ds-yesil') : ''));
    },
    f_ondalik: (i) => {
      if (i <= 1) return DS(300, 160, dsSerit(50, 20, 200, 10, 6) + dsY(150, 90, i === 0 ? '3/5 = 6/10 (pay ve payda × 2)' : '6/10 = 0,6', `ds-buyuk ds-gel ${i === 1 ? 'ds-yesil' : ''}`) + (i === 1 ? dsY(150, 125, 'Payda 10 → virgülden sonra 1 basamak', 'sm ds-parla') : ''));
      if (i === 2) return DS(300, 160, dsY(150, 60, '27/100 = 0,27', 'ds-ifade ds-gel') + dsY(150, 110, 'Payda 100 → virgülden sonra 2 basamak', 'sm ds-parla'));
      return DS(300, 160, dsY(150, 55, '0,6 → sıfır tam onda altı', 'ds-buyuk ds-gel') + dsY(150, 105, '0,27 → sıfır tam yüzde yirmi yedi', 'ds-buyuk ds-gel'));
    },
    f_yuzde: (i) => {
      let k = ''; for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) k += `<rect x="${20 + c * 13}" y="${20 + r * 13}" width="13" height="13" class="${r * 10 + c < 75 && i >= 1 ? 'ds-kare' : 'ds-bos'}"/>`;
      return DS(300, 160, k + dsSol(160, 60, ['3/4 = 75/100', '75/100 = %75', '%75 = 75 ÷ 100'][Math.min(i, 2)], 'ds-buyuk ds-gel') + dsSol(160, 92, ['(pay, payda × 25)', '75 kare boyalı', '= 0,75'][Math.min(i, 2)], `ds-gel ${i === 2 ? 'ds-buyuk ds-yesil' : 'sm ds-parla'}`));
    },
    f_karsilastir: (i) => {
      if (i === 0) return DS(300, 150, dsSerit(40, 20, 210, 7, 3) + dsSerit(40, 60, 210, 7, 5) + dsSol(256, 38, '3/7', 'sm') + dsSol(256, 78, '5/7', 'sm ds-parla') + dsY(150, 130, 'Paydalar eşit: 5 > 3 → 5/7 büyük', 'ds-buyuk ds-gel ds-yesil'));
      if (i === 1) return DS(300, 150, dsSerit(40, 20, 210, 3, 2) + dsSerit(40, 60, 210, 5, 2) + dsSol(256, 38, '2/3', 'sm ds-parla') + dsSol(256, 78, '2/5', 'sm') + dsY(150, 130, 'Paylar eşit: parçası büyük olan 2/3', 'ds-buyuk ds-gel ds-yesil'));
      return DS(300, 150, dsSerit(40, 20, 210, 12, 8) + dsSerit(40, 60, 210, 12, 9) + dsSol(256, 38, '8/12', 'sm') + dsSol(256, 78, '9/12', `sm ${i === 3 ? 'ds-parla' : ''}`) + dsY(150, 130, i === 2 ? '2/3 = 8/12 · 3/4 = 9/12' : '9 > 8 → 3/4 > 2/3', `ds-buyuk ds-gel ${i === 3 ? 'ds-yesil' : ''}`));
    },
    f_ondalik_karsilastir: (i) => {
      const s = [['3,45', '2,9', '3 > 2 → 3,45 büyük'], ['4,72', '4,58', 'Tam eşit; onda birler 7 > 5'], ['6,38', '6,35', 'Onda birler eşit; yüzde birler 8 > 5'], ['0,50', '0,45', '0,5 = 0,50 → 50 > 45'], ['0,40', '0,35', '%40 = 0,40 → 0,40 > 0,35']][Math.min(i, 4)];
      return DS(300, 160, dsY(150, 50, s[0], 'ds-ifade') + dsY(150, 95, s[1], 'ds-ifade') + (i === 4 ? dsSol(200, 50, '← %40', 'sm ds-parla') : i === 3 ? dsSol(200, 50, '← 0,5', 'sm ds-parla') : '') + dsY(150, 140, s[2], 'ds-buyuk ds-gel ds-yesil'));
    },
    s_arastirma: (i) => {
      const a = [['❓', 'Soru belirle'], ['📋', 'Veri topla'], ['📊', 'Görselleştir'], ['💬', 'Yorumla']], ornek = ['"En sevdiğin meyve hangisi?"', '20 arkadaşına sor, çetele tut', 'Sıklık tablosu ve sütun grafiği', '"En çok elma seçildi"'];
      return DS(300, 180, a.map((b, k) => `<rect x="${10 + k * 72}" y="20" width="64" height="70" rx="12" class="ds-kutu-r ${k === Math.min(i, 3) ? 'on' : ''}"/>${dsY(42 + k * 72, 50, b[0])}${dsY(42 + k * 72, 78, b[1], 'sm')}`).join('') + dsY(150, 140, ornek[Math.min(i, 3)], 'ds-buyuk ds-gel'));
    },
    s_tablo_sutun: (i) => {
      const v = [['Elma', 8], ['Muz', 5], ['Kiraz', 6]], H = 12, y0 = 150;
      return DS(300, 200, `${dsY(170, 18, 'En sevilen meyve', i === 0 ? 'ds-parla' : 'sm')}<line x1="60" y1="${y0}" x2="280" y2="${y0}" class="ln ${i === 0 ? 'ds-vurgu' : ''}"/><line x1="60" y1="${y0}" x2="60" y2="30" class="ln ${i === 0 ? 'ds-vurgu' : ''}"/>
        ${[0, 2, 4, 6, 8].map(t => `<text x="52" y="${y0 - t * H + 4}" text-anchor="end" class="tx sm">${t}</text>`).join('')}
        ${v.map((b, k) => `<rect x="${85 + k * 65}" y="${y0 - b[1] * H}" width="40" height="${b[1] * H}" class="${(i >= 1 && k === 0) || (i === 3 && k === 1) ? 'ds-kare' : 'f2'}"/>${dsY(105 + k * 65, y0 + 18, b[0], 'sm')}`).join('')}
        ${i >= 2 ? `<line x1="60" y1="${y0 - 8 * H}" x2="85" y2="${y0 - 8 * H}" class="ln dash"/>` : ''}
        ${dsY(170, 192, ['Başlık ve eksenleri oku', 'Elma sütununu bul', 'Tepeden yatay bak: 8 kişi', 'Elma − Muz = 8 − 5 = 3 kişi'][Math.min(i, 3)], `ds-gel ${i === 3 ? 'ds-yesil ds-buyuk' : 'ds-parla'}`)}`);
    },
    s_daire: (i) => DS(300, 200, `${dsPasta(150, 62, 52, 8, [0, 1, 2])}${dsSol(208, 30, '40 kişi', 'sm')}${dsSol(208, 46, '⚽ futbol', 'sm')}
      ${dsY(150, 150, ['Futbol: bütünün 3/8\'i', '40 ÷ 8 = 5 (1 dilim = 5 kişi)', '5 × 3 = 15 kişi futbol', 'Futbol 15 + diğerleri 25 = 40'][Math.min(i, 3)], `ds-buyuk ds-gel ${i >= 2 ? 'ds-yesil' : 'ds-parla'}`)}
      ${i === 3 ? dsY(150, 180, 'Dilimler birlikte bütünü verir ✓', 'ds-gel ds-yesil') : ''}`),
    s_okuryazar: (i) => {
      const y0 = 150, olc = (v) => y0 - (v - 50) * 18;
      return DS(300, 200, `${dsY(170, 18, 'Bir haftada okunan kitap', 'sm')}<line x1="70" y1="${y0}" x2="270" y2="${y0}" class="ln"/><line x1="70" y1="${y0}" x2="70" y2="30" class="ln ${i === 1 ? 'ds-vurgu' : ''}"/>
        ${[50, 52, 54, 56].map(t => `<text x="62" y="${olc(t) + 4}" text-anchor="end" class="tx sm ${t === 50 && i === 1 ? 'ds-parla' : ''}">${t}</text>`).join('')}
        <rect x="110" y="${olc(52)}" width="45" height="${y0 - olc(52)}" class="f2"/><rect x="190" y="${olc(56)}" width="45" height="${y0 - olc(56)}" class="f2"/>${dsY(132, y0 + 18, 'A sınıfı', 'sm')}${dsY(212, y0 + 18, 'B sınıfı', 'sm')}
        ${dsY(170, 192, ['Grafik neyi gösteriyor?', 'Eksen 50\'den başlıyor! Fark büyük görünür', 'Söylenebilir: B, A\'dan 4 kitap fazla', '"Herkes kitap sever" denemez ✗'][Math.min(i, 3)], `ds-gel ${i === 3 ? 'ds-kirmizi' : i === 2 ? 'ds-yesil' : 'ds-parla'}`)}`);
    },
    e_esitlik: (i) => {
      const sol = i === 3 ? '7 + 5 + 3' : '7 + 5', sag = i === 3 ? '4 + 8 + 3' : i >= 2 ? '4 + 8' : '4 + ?';
      return DS(300, 190, `<line x1="150" y1="40" x2="150" y2="150" class="ln"/><polygon points="130,160 170,160 150,145" class="f2"/><line x1="50" y1="60" x2="250" y2="60" class="ln"/>
        <line x1="70" y1="60" x2="70" y2="95" class="ln thin"/><line x1="230" y1="60" x2="230" y2="95" class="ln thin"/><rect x="25" y="95" width="90" height="34" rx="8" class="f2"/><rect x="185" y="95" width="90" height="34" rx="8" class="f2"/>
        ${dsY(70, 118, sol, i === 0 ? 'ds-parla' : '')}${dsY(230, 118, sag, i === 2 ? 'ds-parla' : '')}
        ${dsY(150, 182, ['Sol: 7 + 5 = 12', 'Sağ da 12 olmalı', '12 − 4 = 8 → ? = 8', 'İki yana +3: 15 = 15, denge bozulmaz'][Math.min(i, 3)], `ds-buyuk ds-gel ${i >= 2 ? 'ds-yesil' : ''}`)}`);
    },
    e_ozellik: (i) => {
      const s = [['4 + 9 = 9 + 4', 'Yerler değişti → değişme'], ['(2 + 5) + 3 = 2 + (5 + 3)', 'Parantez kaydı → birleşme'], ['3 × (4 + 2) = 3 × 4 + 3 × 2', 'Dağıldı → 18 = 12 + 6 → dağılma'], ['8 − 3 ≠ 3 − 8 · 12 ÷ 4 ≠ 4 ÷ 12', 'Çıkarma ve bölmede değişme YOK']][Math.min(i, 3)];
      return DS(300, 150, dsY(150, 60, s[0], `ds-buyuk ds-gel ${i === 3 ? 'ds-kirmizi' : ''}`) + dsY(150, 105, s[1], `ds-gel ${i === 3 ? 'ds-kirmizi' : 'ds-parla'}`));
    },
    e_us: (i) => {
      if (i === 0) { let k = ''; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) k += `<rect x="${30 + c * 26}" y="${30 + r * 26}" width="26" height="26" class="ds-kare" style="animation-delay:${(r * 4 + c) * 0.05}s"/>`; return DS(300, 170, k + dsSol(160, 70, '4² = 4 × 4', 'ds-buyuk') + dsSol(160, 105, '= 16', 'ds-buyuk ds-yesil ds-gel')); }
      if (i === 1) return DS(300, 170, `<polygon points="40,60 100,60 100,120 40,120" class="f2"/><polygon points="40,60 65,38 125,38 100,60" class="f2"/><polygon points="100,60 125,38 125,98 100,120" class="f2"/>` + dsSol(150, 70, '2³ = 2 × 2 × 2', 'ds-buyuk') + dsSol(150, 105, '= 8', 'ds-buyuk ds-yesil ds-gel'));
      return DS(300, 150, dsY(150, 55, '5² = 5 × 5 = 25 ✓', 'ds-buyuk ds-yesil ds-gel') + dsY(150, 100, '5² = 5 × 2 = 10 ✗', 'ds-buyuk ds-kirmizi ds-gel'));
    },
    e_oruntu: (i) => {
      const t = [3, 7, 11, 15], x = [60, 120, 180, 240];
      return DS(300, 180, t.map((v, k) => dsY(x[k], 50, v, `ds-ifade ${(i === 1 && k === 0) || (i === 3 && k === 1) ? 'ds-parla' : ''}`)).join('') + (i === 0 ? [0, 1, 2].map(k => dsY(x[k] + 30, 85, '+4', 'ds-parla ds-gel')).join('') : '')
        + dsY(150, 140, ['Artış: her adımda +4', 'İlk terim: 3', '10. terim = 3 + (10 − 1) × 4 = 39', 'Kontrol: 2. terim = 3 + 1 × 4 = 7 ✓'][Math.min(i, 3)], `ds-buyuk ds-gel ${i >= 2 ? 'ds-yesil' : ''}`));
    },
    e_algoritma: (i) => {
      const k = (n) => i === 0 && n < 3 ? 'on' : (i === 2 && n === 3) ? 'on' : '';
      return DS(300, 210, `${dsKutu(20, 10, 80, 30, 'Başla', k(0))}${dsKutu(20, 55, 80, 30, 'Toplam = 0', k(1))}${dsKutu(20, 100, 80, 30, '+5 ekle', k(2))}
        <polygon points="60,145 105,165 60,185 15,165" class="ds-kutu-r ${k(3)}"/>${dsY(60, 170, '= 15?', 'sm')}${dsKutu(130, 150, 70, 30, 'Bitir')}
        <line x1="60" y1="40" x2="60" y2="55" class="ln thin"/><line x1="60" y1="85" x2="60" y2="100" class="ln thin"/><line x1="60" y1="130" x2="60" y2="145" class="ln thin"/><line x1="105" y1="165" x2="130" y2="165" class="ln thin"/>${dsSol(108, 158, 'evet', 'sm')}
        <path d="M15,165 H5 V115 H20" class="ln thin ${i === 3 ? 'ds-vurgu' : ''}"/>${dsSol(0, 140, 'hayır', 'sm')}
        ${dsSol(140, 40, ['Sırayla uygula', 'Değeri not et: 0 → 5', '5 = 15? Hayır → geri dön', '3 tur: 5, 10, 15 → Bitir'][Math.min(i, 3)], `ds-gel ${i === 3 ? 'ds-yesil' : 'ds-parla'}`)}
        ${i >= 1 ? dsSol(140, 70, i === 1 ? 'Toplam: 5' : i === 2 ? 'Toplam: 5 (tur 1)' : 'Tur 3: toplam 15', 'sm ds-gel') : ''}`);
    },
    p_olay: (i) => {
      const yer = [270, 30, 150][Math.min(i, 2)], m = [['Güneş doğudan doğar', 'Kesin → 1'], ['Sayı küpünden 7 gelir', 'İmkânsız → 0'], ['Para atınca tura gelir', 'Mümkün: olabilir de, olmayabilir de']][Math.min(i, 2)];
      return DS(300, 170, `<line x1="30" y1="60" x2="270" y2="60" class="ln"/>${dsY(30, 90, '0', 'sm')}${dsY(270, 90, '1', 'sm')}${dsY(30, 108, 'imkânsız', 'sm')}${dsY(270, 108, 'kesin', 'sm')}<circle cx="${yer}" cy="60" r="10" class="ds-dolu ds-gel"/>
        ${dsY(150, 30, m[0], 'ds-buyuk ds-gel')}${dsY(150, 150, m[1], `ds-gel ${i === 2 ? 'ds-parla' : 'ds-yesil ds-buyuk'}`)}`);
    },
    p_spektrum: (i) => {
      const yaz = (j, k) => { const [x, y] = dsKol(150, 62, 90 - 22.5 - j * 45, 34); return `<text x="${x}" y="${y + 5}" text-anchor="middle" class="tx ${k}">${j + 1}</text>`; };
      return DS(300, 210, `${dsPasta(150, 62, 52, 8, [0, 1, 2])}${i === 0 ? [0, 1, 2].map(j => yaz(j, 'w')).join('') : ''}${i === 1 ? Array.from({ length: 8 }, (_, j) => yaz(j, j < 3 ? 'w sm' : 'sm')).join('') : ''}
        ${dsY(150, 145, ['Mavi: 3 dilim (parça)', 'Bütün: 8 dilim', 'Mavi, bütünün 3/8\'i', '3/8 &lt; 4/8 (yarım) → az olası'][Math.min(i, 3)], `ds-buyuk ds-gel ${i === 3 ? 'ds-yesil' : 'ds-parla'}`)}
        ${i === 3 ? `<line x1="40" y1="180" x2="260" y2="180" class="ln thin"/><circle cx="${(40 + 220 * 3 / 8).toFixed(1)}" cy="180" r="7" class="ds-dolu ds-gel"/>${dsY(40, 200, '0', 'sm')}${dsY(150, 200, '½', 'sm')}${dsY(260, 200, '1', 'sm')}` : ''}`);
    },
  });
  const parcala = (html) => String(html).replace(/([.!?])\s+(?=[A-ZÇĞİÖŞÜ0-9<"(])/g, '$1\u0001').split('\u0001').map(x => `<span class="dp">${x}</span>`).join(' ');
  const cizimHazirla = (kok) => (kok || document).querySelectorAll('.visbox.cizim svg').forEach(sv => {
    let i = 0; sv.querySelectorAll('path,line,polyline,polygon,rect,circle,ellipse').forEach(el => { if (!el.classList.contains('dash')) el.setAttribute('pathLength', '1'); el.style.setProperty('--g', (0.15 + 0.12 * i++).toFixed(2) + 's'); });
    sv.querySelectorAll('text').forEach((el, k) => el.style.setProperty('--g', (0.5 + 0.1 * k).toFixed(2) + 's')); sv.classList.add('ciz');
  });
  // Metni değişen anlatım kartının sesi yeni sürüm adıyla üretilir (telefonda saklanan eski ses çalınmasın)
  const KART_SES_SURUM = { g_cokgen_hikaye: 2, g_cokgen_adim: 2, g_cokgen_kural: 2, p_spektrum_adim: 2, p_spektrum_gorsel: 2, e_oncelik_hikaye: 2, g_aci_adim: 2, f_tur_adim: 2, g_aci_gorsel: 2, g_aci_iliski_gorsel: 2, g_aci_iliski_hikaye: 2, g_ucgen_adim: 2, n_okuma_gorsel: 2, n_okuma_adim: 2, n_basamak_adim: 2, n_carpbol_hikaye: 2, n_tahmin_hikaye: 2, n_tahmin_kural: 2, a_cevre_kural: 2, a_alan_adim: 2, a_alan_kural: 2, f_denk_kural: 2, e_ozellik_kural: 2, e_us_kural: 2, p_olay_hikaye: 2 };  // 10.11.2026: 17 kartın dili düzeltildi
  const kartSes = (id, f) => `kart_${id}_${f}${KART_SES_SURUM[id + '_' + f] ? '_' + KART_SES_SURUM[id + '_' + f] : ''}`;
  const sayCard = (id, f) => {
    const kart = document.querySelector('.modal .lcard') || document.querySelector('.lcard');
    const parts = kart ? [...kart.querySelectorAll('.dp')] : [];
    if (!parts.length) return say(kartSes(id, f), cardText(id, f));
    cizimHazirla(kart);
    const agirlik = parts.map(p => Math.max(6, toSpeech(p.innerHTML).length)), top = agirlik.reduce((a, b) => a + b, 0);
    const bas = agirlik.map((_, i) => agirlik.slice(0, i).reduce((a, b) => a + b, 0) / top);
    const sahneKutu = kart.querySelector('.ders-sahne'), sahneFn = sahneKutu && DERS_SAHNE[sahneKutu.dataset.sahne];
    let son = -2; const isaret = (i) => { if (i === son) return; son = i; if (sahneFn && i >= 0) sahneKutu.innerHTML = sahneFn(Math.min(i, parts.length - 1)); parts.forEach((p, k) => { p.classList.toggle('simdi', k === i); p.classList.toggle('gecti', k < i); p.classList.toggle('gelecek', k > i); }); const sp = parts[i]; if (sp && sp.scrollIntoView && i > 0) try { sp.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { } };
    stopVoice(); const tok = AUDIO.tok; isaret(-1); kart.classList.add('oynuyor');
    const bitir = () => { if (tok === AUDIO.tok) { isaret(parts.length); kart.classList.remove('oynuyor'); } };
    // Sessiz yol: okuma hızı (~14 harf/sn), ağız ritimle oynar
    const zamanla = () => { if (tok !== AUDIO.tok) return; let i = 0; const ilerle = () => { if (tok !== AUDIO.tok) return; if (i >= parts.length) return bitir(); isaret(i); const sure = Math.max(1400, agirlik[i] / 14 * 1000); i++; setTimeout(ilerle, sure); }; ilerle(); };
    const key = kartSes(id, f);
    const sesli = () => sesAl(key).then(u => {
      if (tok !== AUDIO.tok) return; const a = new Audio(u); AUDIO.cur = a; dudakBagla(a);
      a.addEventListener('timeupdate', () => { if (tok !== AUDIO.tok || !a.duration) return; const t = a.currentTime / a.duration; let i = 0; while (i + 1 < bas.length && bas[i + 1] <= t) i++; isaret(i); });
      a.addEventListener('ended', bitir, { once: true }); return a.play();
    }).catch(zamanla);
    if (!A.st.settings.voice) return zamanla();
    if (AUDIO.durum === 'yukleniyor') AUDIO.hazir.then(() => (AUDIO.keys && AUDIO.keys.has(key) ? sesli() : zamanla()));
    else if (AUDIO.keys && AUDIO.keys.has(key)) sesli(); else zamanla();
  };
  const PI = window.MY_PI_LINES;
  // haric: o anki duruma uymayan repliklerin sırası (ör. cevap uzakken "Neredeyse!", en kolay seviyede "daha kolay bir soru") (25.10.2026)
  const piSay = (group, haric = []) => { const arr = PI[group]; if (!arr) return null; const uygun = arr.map((_, j) => j).filter(j => !haric.includes(j)); if (!uygun.length) return null; const i = uygun[Math.floor(Math.random() * uygun.length)]; say(`pi_${group}_${i + 1}`, arr[i], false); return arr[i]; };

  /* ---------------- Maskot: Pi ---------------- */
  const mascotSvg = (state = '', w = 110) => `<div class="mascot ${state}" style="width:${w}px" aria-hidden="true"><svg viewBox="0 0 120 124"><g class="m-body">
    <path d="M44 20 H78" stroke="#5B4BFF" stroke-width="7" stroke-linecap="round"/><path d="M52 21 V36" stroke="#5B4BFF" stroke-width="6" stroke-linecap="round"/><path d="M70 21 C70 30 71 35 77 36" stroke="#5B4BFF" stroke-width="6" stroke-linecap="round" fill="none"/>
    <ellipse cx="60" cy="74" rx="46" ry="44" fill="#22CDBE"/><ellipse cx="60" cy="86" rx="28" ry="24" fill="#BFF5EE"/>
    <ellipse cx="24" cy="80" rx="9" ry="14" fill="#1BAE9F" transform="rotate(20 24 80)"/><ellipse cx="96" cy="80" rx="9" ry="14" fill="#1BAE9F" transform="rotate(-20 96 80)"/>
    <g class="eye"><ellipse cx="44" cy="62" rx="11" ry="13" fill="#fff"/><circle cx="46" cy="64" r="6" fill="#1E1B4B"/><circle cx="48" cy="61" r="2" fill="#fff"/></g>
    <g class="eye"><ellipse cx="76" cy="62" rx="11" ry="13" fill="#fff"/><circle cx="78" cy="64" r="6" fill="#1E1B4B"/><circle cx="80" cy="61" r="2" fill="#fff"/></g>
    <circle cx="33" cy="80" r="5" fill="#FF8FB1" opacity=".7"/><circle cx="87" cy="80" r="5" fill="#FF8FB1" opacity=".7"/>
    <path class="mouth m-smile" d="M50 82 Q60 91 70 82" stroke="#1E1B4B" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path class="mouth m-grin" d="M47 79 Q60 98 73 79 Z" fill="#1E1B4B"/>
    <path class="mouth m-oh" d="M52 88 Q60 82 68 88" stroke="#1E1B4B" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path class="mouth m-hmm" d="M52 85 L68 83" stroke="#1E1B4B" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="44" cy="117" rx="12" ry="5" fill="#1BAE9F"/><ellipse cx="76" cy="117" rx="12" ry="5" fill="#1BAE9F"/></g></svg></div>`;
  // Pi'nin çizim seti: her duygu için ayrı görsel (aynı karakter). Görsel yüklenemezse eski SVG Pi'ye döner.
  const PI_DURUM = { '': 'pi_bekle', happy: 'pi_sevin', think: 'pi_dusun', sad: 'pi_uzgun', talk: 'pi_konus', rocket: 'pi_roket' };
  // Görseller uygulamanın kendi 'img/' klasöründe (aynı adres: hızlı açılır, internetsiz de çalışır)
  const PI_GORSEL = 'img/';
  window.MY_MASCOT_SVG = mascotSvg;
  // Konuşan Pi (büst): 3 ağız karesi üst üste; hangisinin görüneceğini data-agiz belirler
  // 21.10.2026: kostüm giyiliyse derste de kostümlü Pi görünür (çocuk aldığı kıyafeti her yerde görsün). Ağız kareleri yalnız
  // normal Pi için var; kostümlüde konuşma, sesin şiddetiyle hafif büyüme/zıplama olarak görünür (data-agiz yine işler).
  const piKonus = (w = 76, act = '') => { const k = dolap().giyili; if (k && k !== 'normal' && KOSTUM_KOK) return `<button class="pikonus kostumlu" data-agiz="0" style="width:${w}px;height:${Math.round(w * 1.18)}px" ${act ? `data-act="${act}"` : 'tabindex="-1"'} aria-label="Pi"><img class="a0" src="${kostumSrc(k)}" alt="" draggable="false" decoding="async" onerror="this.onerror=null;this.src='img/pi_govde_agiz0.webp'"></button>`;
    // 03.11.2026: boydan Pi (proje sahibi: derste yalnız kafası görünüyordu). Ağız kareleri pi_bekle'nin yüzüne büstteki ağızlar aktarılarak üretildi (tasarim/kaynak/pi_govde_agiz*.png)
    return `<button class="pikonus govde" data-agiz="0" style="width:${w}px;height:${Math.round(w * 1.3)}px" ${act ? `data-act="${act}"` : 'tabindex="-1"'} aria-label="Pi">${[0, 1, 2].map(i => `<img class="a${i}" src="img/pi_govde_agiz${i}.webp" alt="" draggable="false" decoding="async" onerror="this.closest('.pikonus').classList.add('yedek')">`).join('')}</button>`; };
  const mascot = (state = '', w = 110) => PI_GORSEL
    ? (() => { const k = dolap().giyili, durum = `${PI_GORSEL}${PI_DURUM[state] || 'pi_bekle'}.webp`;  // kostüm giyiliyse her yerde kostümlü; duygu zıplama/sallanma animasyonuyla görünür
      return k && k !== 'normal' && KOSTUM_KOK ? `<div class="mascot pim ${state}" style="width:${w}px" aria-hidden="true"><img src="${kostumSrc(k)}" alt="" draggable="false" decoding="async" onerror="this.onerror=null;this.src='${durum}'"></div>`
        : `<div class="mascot pim ${state}" style="width:${w}px" aria-hidden="true"><img src="${durum}" alt="" draggable="false" decoding="async" onerror="this.parentNode.outerHTML=window.MY_MASCOT_SVG('${state}',${w})"></div>`; })()
    : mascotSvg(state, w);
  /* ---------------- Pi'nin dolabı: elmasla kostüm ve iz rengi (para ile satılmaz, §1-7) ---------------- */
  const KOSTUMLER = [
    { id: 'normal', ad: 'Her günkü Pi', fiyat: 0 }, { id: 'astronot', ad: 'Astronot', fiyat: 60 }, { id: 'kahraman', ad: 'Süper kahraman', fiyat: 80 },
    { id: 'futbol', ad: 'Futbolcu', fiyat: 80 }, { id: 'mucit', ad: 'Mucit', fiyat: 90 }, { id: 'sihirbaz', ad: 'Sihirbaz', fiyat: 100 },
    { id: 'dedektif', ad: 'Dedektif', fiyat: 100 }, { id: 'korsan', ad: 'Korsan', fiyat: 120 }, { id: 'kral', ad: 'Kral', fiyat: 200 }];
  const IZLER = [{ id: 'altin', ad: 'Altın iz', fiyat: 0, renk: '#FFB020' }, { id: 'neon', ad: 'Neon mavi', fiyat: 30, renk: '#2EC5FF' },
    { id: 'pembe', ad: 'Şeker pembe', fiyat: 30, renk: '#FF5FA8' }, { id: 'gokkusagi', ad: 'Gökkuşağı', fiyat: 40, renk: 'linear-gradient(90deg,#FF4D4D,#FFB020,#3DDC84,#2EC5FF,#8B5CFF)' }];
  const KOSTUM_KOK = (window.MY_CONFIG && MY_CONFIG.supabaseUrl) ? MY_CONFIG.supabaseUrl + '/storage/v1/object/public/gorsel/kostum_' : '';
  const kostumSrc = (id) => id === 'normal' || !KOSTUM_KOK ? PI_GORSEL + 'pi_bekle.webp' : KOSTUM_KOK + id + '.png';
  const dolap = () => { const d = A.st.dolap = A.st.dolap || {}; d.sahip = d.sahip || ['normal']; d.giyili = d.giyili || 'normal'; d.izler = d.izler || ['altin']; d.iz = d.iz || 'altin'; return d; };
  // Ana sayfada ve profilde görünen Pi: giydiği kostümle; görsel gelmezse her günkü Pi
  const giyiliPi = (w, state = '') => { const k = dolap().giyili; return `<div class="mascot pim ${state}" style="width:${w}px" aria-hidden="true"><img src="${k === 'normal' ? PI_GORSEL + (PI_DURUM[state] || 'pi_bekle') + '.webp' : kostumSrc(k)}" alt="" draggable="false" decoding="async" onerror="this.onerror=null;this.src='${PI_GORSEL}pi_bekle.webp'"></div>`; };
  const dolapPi = (w, state = '') => `<button class="dolap-pi" data-act="dolap" aria-label="Pi'nin dolabı">${giyiliPi(w, state)}<span class="dolap-rozet">👕</span></button>`;
  function dolapModal() {
    const d = dolap(), sec = A.dolapSec || 'k:' + d.giyili, [tur, id] = sec.split(':');
    const liste = tur === 'k' ? KOSTUMLER : IZLER, o = liste.find(x => x.id === id) || liste[0];
    const sahip = (tur === 'k' ? d.sahip : d.izler).includes(o.id), giyili = tur === 'k' ? d.giyili === o.id : d.iz === o.id;
    let dugme;
    if (giyili) dugme = `<button class="btn ghost" disabled>${tur === 'k' ? 'Giyili' : 'Seçili'} ✓</button>`;
    else if (sahip) dugme = `<button class="btn" data-act="dolap-giy">${tur === 'k' ? '👕 Giy' : '✨ Seç'}</button>`;
    else if (A.st.gems < o.fiyat) dugme = `<button class="btn ghost" disabled>💎 ${o.fiyat} · ${o.fiyat - A.st.gems} elmas daha lazım</button><p class="muted sm" style="margin:6px 0 0">Ders bitirip sandık açarak elmas kazanırsın.</p>`;
    else if (A.dolapOnay === sec) dugme = `<div class="row" style="gap:8px"><button class="btn ghost grow" data-act="dolap-vazgec">Vazgeç</button><button class="btn grow" data-act="dolap-al">Evet, 💎 ${o.fiyat} harca</button></div>`;
    else dugme = `<button class="btn" data-act="dolap-onay">💎 ${o.fiyat} elmasla al</button>`;
    const onizleme = tur === 'k' ? `<img src="${kostumSrc(o.id)}" alt="" class="dolap-buyuk" onerror="this.onerror=null;this.src='${PI_GORSEL}pi_bekle.webp'">`
      : `<div class="dolap-izon"><svg viewBox="0 0 220 120" width="220" height="120"><defs><linearGradient id="gkOn" x1="0" x2="1"><stop offset="0" stop-color="#FF4D4D"/><stop offset=".25" stop-color="#FFB020"/><stop offset=".5" stop-color="#3DDC84"/><stop offset=".75" stop-color="#2EC5FF"/><stop offset="1" stop-color="#8B5CFF"/></linearGradient></defs><path d="M20 100 C20 50 200 70 200 20" fill="none" stroke="${o.id === 'gokkusagi' ? 'url(#gkOn)' : o.renk}" stroke-width="9" stroke-linecap="round" stroke-dasharray="2 18"/></svg></div>`;
    const kart = (t, x) => { const own = (t === 'k' ? d.sahip : d.izler).includes(x.id), on = (t === 'k' ? d.giyili : d.iz) === x.id;
      return `<button class="dolap-kart ${sec === t + ':' + x.id ? 'sec' : ''}" data-act="dolap-sec" data-v="${t}:${x.id}">${t === 'k' ? `<img src="${kostumSrc(x.id)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${PI_GORSEL}pi_bekle.webp'">` : `<span class="iz-ornek" style="background:${x.renk}"></span>`}<b>${x.ad}</b><small>${on ? '✓ üzerinde' : own ? 'senin' : '💎 ' + x.fiyat}</small></button>`; };
    return `<div class="modal dolap"><div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">👕 Pi'nin dolabı</h2><span class="tag">💎 ${A.st.gems}</span></div>
      <div class="dolap-sahne">${onizleme}<h3 style="margin:6px 0 10px">${o.ad}</h3>${dugme}</div>
      <h3 class="dolap-baslik">Kostümler</h3><div class="dolap-izgara">${KOSTUMLER.filter(x => KOSTUM_KOK || x.id === 'normal').map(x => kart('k', x)).join('')}</div>
      <h3 class="dolap-baslik">Haritadaki iz</h3><div class="dolap-izgara iz4">${IZLER.map(x => kart('i', x)).join('')}</div>
      <p class="muted sm" style="text-align:center;margin:12px 0 4px">Elmaslar yalnız derslerle kazanılır, parayla satılmaz.</p>
      <button class="btn ghost" data-act="close-modal" style="margin-top:6px">Kapat</button></div>`;
  }
  /* ---------------- Çıkartma albümü: sandıklardan çıkartma, her temaya bir sayfa (para ile satılmaz) ---------------- */
  const CIKARTMA = {
    t1: [['📐', 'Gönye'], ['🧭', 'Pergel'], ['🔺', 'Üçgen'], ['🔷', 'Baklava'], ['⭕', 'Çember'], ['🏰', 'Şekil Kalesi']],
    t2: [['🔢', 'Rakamlar'], ['🧮', 'Abaküs'], ['💯', 'Yüzlük'], ['🏦', 'Kumbara'], ['🛒', 'Market'], ['🚀', 'Milyar Roketi']],
    t3: [['📏', 'Cetvel'], ['🧱', 'Birim Kare'], ['🌳', 'Bahçe'], ['🏡', 'Ev Planı'], ['🪵', 'Parke'], ['🏟️', 'Stadyum']],
    t4: [['🍕', 'Pizza'], ['🥧', 'Pasta'], ['🍫', 'Çikolata'], ['🍉', 'Karpuz'], ['🏷️', 'İndirim'], ['🎂', 'Dev Pasta']],
    t5: [['📊', 'Sütun Grafik'], ['📋', 'Anket'], ['🗳️', 'Oylama'], ['🔍', 'Büyüteç'], ['📈', 'Çizgi Grafik'], ['🏙️', 'Grafik Şehri']],
    t6: [['⚖️', 'Terazi'], ['🧩', 'Örüntü'], ['🔁', 'Döngü'], ['🤖', 'Algoritma'], ['🎯', 'Eşitlik'], ['🐘', 'Denge Fili']],
    t7: [['🎲', 'Sayı Küpü'], ['🎡', 'Çark'], ['🪙', 'Yazı Tura'], ['🌈', 'Gökkuşağı'], ['🎈', 'Balon'], ['🐉', 'Şans Ejderi']]
  };
  const CIK_TOPLAM = Object.values(CIKARTMA).reduce((a, x) => a + x.length, 0), CIK_TEKRAR = 3, CIK_SAYFA = 30;
  const album = () => { const a = A.st.album = A.st.album || {}; a.sahip = a.sahip || {}; a.tamam = a.tamam || {}; return a; };
  // Bir çıkartma ver: son (parlak) çıkartma nadirdir (%12), diğerleri hepsi alındıysa her zaman gelebilir. Aynısı çıkarsa 3 elmas.
  function cikartmaVer(tid) {
    const L = CIKARTMA[tid]; if (!L) return null; const a = album();
    const digerTam = L.slice(0, -1).every((_, i) => a.sahip[`${tid}_${i}`]);
    const i = (Math.random() < 0.12 || (digerTam && !a.sahip[`${tid}_${L.length - 1}`] && Math.random() < 0.5)) ? L.length - 1 : Math.floor(Math.random() * (L.length - 1));
    const id = `${tid}_${i}`, yeni = !a.sahip[id]; a.sahip[id] = (a.sahip[id] || 0) + 1;
    let elmas = yeni ? 0 : CIK_TEKRAR, sayfa = false;
    if (yeni && !a.tamam[tid] && L.every((_, k) => a.sahip[`${tid}_${k}`])) { a.tamam[tid] = Date.now(); elmas += CIK_SAYFA; sayfa = true; }
    A.st.gems += elmas; return { tid, i, e: L[i][0], ad: L[i][1], parlak: i === L.length - 1, yeni, elmas, sayfa };
  }
  const cikSayisi = () => Object.keys(album().sahip).length;
  const cikartmaHtml = (c, buyuk) => `<span class="cik ${c.parlak ? 'parlak' : ''} ${buyuk ? 'buyuk' : ''}">${c.e}</span>`;
  const cikartmaSonuc = (c) => !c ? '' : `<div class="cik-sonuc">${cikartmaHtml(c, true)}<div><b>${c.parlak ? '✨ Parlak ' : ''}${c.ad} çıkartması!</b><div class="muted sm">${c.yeni ? 'Albümüne eklendi 📒' : `Bu sende vardı → +${CIK_TEKRAR} 💎`}${c.sayfa ? `<br><b>🎉 ${bolgeAd(c.tid)} sayfası tamam! +${CIK_SAYFA} 💎</b>` : ''}</div></div></div>`;
  function albumModal() {
    const a = album(), tid = A.albumTema || THEMES[0].id, th = THEMES.find(t => t.id === tid), L = CIKARTMA[tid];
    const n = L.filter((_, i) => a.sahip[`${tid}_${i}`]).length;
    return `<div class="modal album"><div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">📒 Çıkartma albümüm</h2><span class="tag">${cikSayisi()}/${CIK_TOPLAM}</span></div>
      <div class="themes" style="margin:10px 0">${THEMES.map(t => { const k = CIKARTMA[t.id].filter((_, i) => a.sahip[`${t.id}_${i}`]).length; return `<button class="chip ${t.id === tid ? 'on' : ''}" data-act="album-tema" data-v="${t.id}">${t.icon} ${a.tamam[t.id] ? '✅' : k + '/6'}</button>`; }).join('')}</div>
      <div class="album-sayfa bg-${th.color}"><div class="album-baslik">${bolgeAd(th.id)} · ${esc(th.title)}</div><div class="album-izgara">${L.map((x, i) => { const sayi = a.sahip[`${tid}_${i}`], par = i === L.length - 1;
        return sayi ? `<div class="album-yer">${cikartmaHtml({ e: x[0], parlak: par })}<b>${x[1]}</b>${sayi > 1 ? `<small>×${sayi}</small>` : ''}</div>` : `<div class="album-yer bos ${par ? 'parlak-bos' : ''}"><span class="cik-bos">${par ? '✨' : '?'}</span><b>${par ? 'Parlak' : '???'}</b></div>`; }).join('')}</div>
        <div class="album-alt">${a.tamam[tid] ? '🎉 Bu sayfa tamam!' : `${n}/6 · Sayfayı tamamlarsan +${CIK_SAYFA} 💎`}</div></div>
      <p class="muted sm" style="margin:12px 0 4px">Çıkartmalar haritadaki sandıklardan ve ders sonu sandıklarından çıkar. Aynısı çıkarsa ${CIK_TEKRAR} elmasa dönüşür. ✨ Parlak çıkartmalar nadirdir.</p>
      <button class="btn ghost" data-act="close-modal" style="margin-top:6px">Kapat</button></div>`;
  }
  /* ---------------- Haftalık hazine avı: her pazartesi bir temaya altın sandık gizlenir; 3 ders = 3 anahtar ---------------- */
  const HAZINE_ANAHTAR = 3, HAZINE_ELMAS = 40;
  const haftaBas = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };
  function hazine() {
    const ws = haftaBas(); let h = A.st.hazine;
    if (!h || h.hafta !== ws) {
      // Çalıştığı temalardan biri (hiç çalışmadıysa 1. tema); hafta sayısına göre sırayla döner
      const cal = THEMES.filter(t => SKILLS.some(k => k.theme === t.id && A.st.skills[k.id] && A.st.skills[k.id].n > 0)), L = cal.length ? cal : [THEMES[0]];
      h = A.st.hazine = { hafta: ws, anahtar: 0, acildi: false, tema: L[Math.floor(ws / 604800000) % L.length].id };
    }
    return h;
  }
  const hazineDuragi = (th) => { const h = hazine(); if (h.tema !== th.id) return ''; const hazir = h.anahtar >= HAZINE_ANAHTAR && !h.acildi;
    return `<div class="node-wrap sandik-durak" style="transform:translateX(-80px)"><button class="yolsandik hazine ${GORSEL_KOK ? 'altin' : ''} ${h.acildi ? 'acildi' : hazir ? 'hazir' : 'bekliyor'}" data-act="hazine-ac" aria-label="Haftanın hazine sandığı"><img src="${sandikSrc('efsane', h.acildi)}" alt="" draggable="false" onerror="this.onerror=null;this.src='img/sandik_${h.acildi ? 'acik' : 'kapali'}.webp'"></button>${hazir ? '<div class="bubble sb">AÇ!</div>' : ''}<div class="hazine-etiket">${h.acildi ? 'Hazine bulundu ✓' : hazir ? '🌟 Haftanın hazinesi' : `🗝️ ${h.anahtar}/${HAZINE_ANAHTAR} anahtar`}</div></div>`; };
  const hazineKart = () => { const h = hazine(), th = THEMES.find(t => t.id === h.tema), hazir = h.anahtar >= HAZINE_ANAHTAR && !h.acildi;
    const ana = Array.from({ length: HAZINE_ANAHTAR }, (_, i) => `<span class="anahtar ${i < h.anahtar ? 'var' : ''}">🗝️</span>`).join('');
    return `<button class="card hazine-kart ${hazir ? 'hazir' : ''}" data-act="hazine-git"><div class="hazine-ust">🗺️ HAFTANIN HAZİNE AVI</div><div class="row" style="gap:12px"><img src="img/sandik_${h.acildi ? 'acik' : 'kapali'}.webp" alt="" class="hazine-mini"><div class="grow" style="text-align:left">
      ${h.acildi ? `<b>Bu haftanın hazinesini buldun! 🎉</b><div class="muted sm">Pazartesi yeni bir sandık gizlenecek.</div>` : hazir ? `<b>Anahtarlar tamam!</b><div class="muted sm">Hazine sandığı ${bolgeAd(th.id)} bölgesinde seni bekliyor.</div>` : `<b>Hazine sandığı ${bolgeAd(th.id)} bölgesinde gizli</b><div class="muted sm">${HAZINE_ANAHTAR} ders bitir, her ders bir anahtar.</div>`}
      <div class="anahtarlar">${ana}</div></div>${h.acildi ? '' : '<div class="bugun-git">Git ›</div>'}</div></button>`; };
  // Görselleri önceden ısıt (ilk soru/geri bildirimde gecikme olmasın)
  if (PI_GORSEL) setTimeout(() => Object.values(PI_DURUM).forEach(k => { const im = new Image(); im.src = PI_GORSEL + k + '.webp'; }), 1500);
  // Sahip olunan kostümler önceden indirilir: çevrimdışı katman saklar, internet yokken de alınan kostüm görünür
  setTimeout(() => { try { (dolap().sahip || []).filter(k => k !== 'normal').forEach(k => { const im = new Image(); im.src = kostumSrc(k); }); } catch (e) { } }, 2500);

  const PRAISE = window.MY_PI_LINES.bravo;
  const PRAISE_RESCUE = window.MY_PI_LINES.telafi;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const toast = (msg) => { const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = emojiSar(msg); document.body.appendChild(t); setTimeout(() => t.remove(), 2200); };

  /* ---------------- Konfeti ---------------- */
  function confetti() {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = document.createElement('canvas'); c.id = 'confetti'; document.body.appendChild(c); const x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
    const cols = ['#5B4BFF', '#FF9F1C', '#22CDBE', '#EC4899', '#1FBF62', '#FFC531'], P = Array.from({ length: 140 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * .5, vx: (Math.random() - .5) * 4, vy: 2 + Math.random() * 4, r: 4 + Math.random() * 6, a: Math.random() * 6, c: pick(cols) }));
    let f = 0; (function loop() { x.clearRect(0, 0, c.width, c.height); P.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .05; p.a += .1; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); }); if (++f < 200) requestAnimationFrame(loop); else c.remove(); })();
  }

  /* =================== GÖRÜNÜMLER =================== */
  const okulSet = () => new Set((E.okulKonusu(A.st) || { sk: [] }).sk);
  const unlocked = (sk) => { if (!sk.prereq.length || okulSet().has(sk.id)) return true; const p = A.st.skills[sk.prereq[0]]; return p.lessons > 0 || E.eff(p) >= 0.5 || A.st.skills[sk.id].n > 0 || E.eff(A.st.skills[sk.id]) >= 0.3; };
  const goalRing = () => { const v = Math.min(1, todayXP() / A.st.dailyGoal), r = 15, c = 2 * Math.PI * r; return `<svg class="ring" viewBox="0 0 38 38" aria-label="Günlük hedef ${todayXP()}/${A.st.dailyGoal} XP"><circle cx="19" cy="19" r="${r}" fill="none" stroke="var(--line)" stroke-width="5"/><circle cx="19" cy="19" r="${r}" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - v)}" transform="rotate(-90 19 19)"/><image href="img/emo/high_voltage.webp" x="11" y="11" width="16" height="16"/></svg>`; };
  // Üst çubuk: her simgeye dokununca ne olduğunu kısa bir cümleyle söyler (çocuk 🧊'nin ne olduğunu bilemez)
  // Sekme sahnesi (08.12.2026): her sekmenin kendi renginde, karakterli başlık bandı (haritadan çıkınca "oyun" hissi kopmasın)
  const bant = (cls, baslik, alt, sag, ek = '') => `<header class="bant ${cls}"><div class="bant-yazi"><h1>${baslik}</h1>${alt ? `<p>${alt}</p>` : ''}${ek}</div><div class="bant-sag">${sag}</div></header>`;
  const topbar = () => `<div class="topbar"><button class="stat fire" data-act="ust" data-v="seri" aria-label="Seri"><span class="ic">🔥</span>${A.st.streak}</button><button class="stat gem" data-act="ust" data-v="elmas" aria-label="Elmas"><span class="ic">💎</span>${A.st.gems}</button><button class="stat" data-act="ust" data-v="hedef" aria-label="Günlük hedef">${(A.st.roket || {}).kalan > 0 ? '<span class="roket-rozet" aria-hidden="true">🚀</span>' : ''}${goalRing()}<span class="sm">${todayXP()}/${A.st.dailyGoal}</span></button><button class="stat" data-act="ust" data-v="koruyucu" aria-label="Seri koruyucu"><span class="ic">🧊</span>${A.st.freezes}</button></div>`;
  const UST = { seri: () => `🔥 Serin <b>${A.st.streak} gün</b>. Her gün en az bir ders yaparsan büyür.`, elmas: () => `💎 <b>${A.st.gems} elmasın</b> var. Ders sonundaki ve yoldaki sandıklardan kazanırsın. Seri koruyucu alırsın ya da Pi'ye kostüm alırsın (Pi'ye dokun).`,
    hedef: () => `⚡ Bugünkü hedefin: <b>${todayXP()}/${A.st.dailyGoal} XP</b>. Doğru cevaplarla dolar.${(A.st.roket || {}).kalan > 0 ? `<br>🚀 Roket Gücün açık: sonraki <b>${A.st.roket.kalan} dersinde 2 kat XP</b>!` : ''}`, koruyucu: () => `🧊 <b>${A.st.freezes} seri koruyucun</b> var. Ders yapamadığın gün kendiliğinden kullanılır, serin bozulmaz. En fazla ${E.KORUYUCU_EN_FAZLA} tane taşıyabilirsin.` };
  /* Alt menü (11.11.2026): etkin sekme renkli balonda yükselir; sekme değişince bir kez zıplar */
  const nav = () => { const yeni = A._navSon !== A.tab; A._navSon = A.tab; return `<nav class="nav"><div class="nav-logo" aria-hidden="true"><img src="${PI_GORSEL}simge2_192.png" alt="" width="40" height="40"><b>Matematik<span> Yolu</span></b></div>${[['yol', '🏠', 'Yol'], ['kitap', '📚', 'Kitap'], ['pratik', '🎯', 'Görev'], ['lig', '🏆', 'Lig'], ['profil', '🧠', 'Ben'], ['veli', '📊', 'Veli']].map(([k, i, t]) => `<button data-act="tab" data-v="${k}" class="nv-${k}${A.tab === k ? ' on' + (yeni ? ' yeni' : '') : ''}"${A.tab === k ? ' aria-current="page"' : ''}><span class="ic">${i}</span><span class="ad">${t}</span></button>`).join('')}</nav>`; };

  /* Harita mahallesi: her temanın kendine has komşusu (özgün karakterler, ses yok: konuşan tek ses Pi) */
  const KOMSU = {
    t1: { ad: 'Pergo', tur: 'pergelli robot', h: 'sal', soz: ['Merhaba, ben Pergo! Açıları ben ölçerim 📐', 'Dik açı tam 90 derecedir. Köşesi bir kare köşesi gibi!', 'Bir üçgenin iç açılarını topla: hep 180 derece!'] },
    t2: { ad: 'Bilge', tur: 'sayı baykuşu', h: 'egil', soz: ['Ben Bilge! Büyük sayıları bölük bölük okurum 🦉', 'Sayıyı sağdan üçerli ayır, okuması kolaylaşır.', 'Önce tahmin et, sonra hesapla, sonra kontrol et!'] },
    t3: { ad: 'Metre Usta', tur: 'ölçü ustası kunduz', h: 'zipla', soz: ['Ben Metre Usta! Her şeyi ölçerim 📏', 'Çevre için kenarların hepsini topla.', 'Alan, içini kaplayan birim karelerin sayısıdır.'] },
    t4: { ad: 'Aşçı Dilim', tur: 'pizzacı kedi', h: 'sal', soz: ['Ben Aşçı Dilim! Pizzayı hep eşit dilimlerim 🍕', 'Payda: bütün kaç eşit parçaya bölündü?', 'Pay: o parçalardan kaç tane aldın?'] },
    t5: { ad: 'Grafi', tur: 'muhabir tavşan', h: 'zipla', soz: ['Ben Grafi! Herkese soru sorarım 📋', 'Önce veriyi topla, sonra tabloya yaz.', 'Sütun grafiğinde en uzun sütun en çok seçileni gösterir.'] },
    t6: { ad: 'Denge', tur: 'terazici fil', h: 'egil', soz: ['Ben Denge! Teraziyi hiç düşürmem ⚖️', 'Eşittir işareti iki tarafın denk olduğunu söyler.', 'Önce parantez, sonra kare ve küp, sonra çarpma ve bölme, en son toplama ve çıkarma!'] },
    t7: { ad: 'Şans', tur: 'zarcı ejder', h: 'uc', soz: ['Ben Şans! Zarımla ve paramla oynarım 🎲', 'Kesin olan bir olayın olasılığı 1’dir.', 'İmkânsız bir olayın olasılığı 0’dır.'] },
  };
  const komsuHtml = (thId) => { const k = KOMSU[thId]; if (!k) return '';
    return `<button class="komsu k-${k.h}" data-act="komsu" data-v="${thId}" aria-label="${esc(k.ad)}, ${esc(k.tur)}: dokun, konuşsun"><span class="kbal">${esc(k.soz[0])}</span><img src="img/komsu_${thId}.webp" alt="" draggable="false" decoding="async" onerror="this.closest('.komsu').remove()"><span class="kad">${esc(k.ad)}</span></button>`; };
  const komsuSay = {};

  // Yol üstü sandık durağı: önündeki beceride en az 1 yıldız olunca açılır, bir kez elmas verir (para ile satılmaz, §1-7)
  const sandikKey = (th, i) => `${th.id}_${i}`;
  function sandikDuragi(th, s, i) {
    const acik = !!(A.st.sandiklar || {})[sandikKey(th, i)], hazir = !acik && E.crowns(E.eff(A.st.skills[s.id])) >= 1;
    return `<div class="node-wrap sandik-durak" style="transform:translateX(${[-70, 70][Math.floor(i / 3) % 2]}px)"><button class="yolsandik ${hazir ? 'hazir' : acik ? 'acildi' : 'bekliyor'}" data-act="yol-sandik" data-v="${th.id}|${i}" aria-label="${hazir ? 'Sandığı aç' : acik ? 'Açılmış sandık' : 'Kilitli sandık'}"><img src="img/sandik_${acik ? 'acik' : 'kapali'}.webp" alt="" draggable="false"></button>${hazir ? '<div class="bubble sb">AÇ!</div>' : ''}</div>`;
  }
  // Düğümleri birleştiren noktalı iz (ekran çizildikten sonra gerçek konumlardan)
  function izCiz() {
    const yol = document.querySelector('.path.harita'); if (!yol) return;
    const old = yol.querySelector('svg.iz'); if (old) old.remove();
    const R = yol.getBoundingClientRect(), pts = [...yol.querySelectorAll('.node, .yolsandik')].map(n => { const r = n.getBoundingClientRect(); return [r.left + r.width / 2 - R.left, r.top + r.height / 2 - R.top]; });
    if (pts.length < 2) return;
    let d = `M${pts[0][0]},${pts[0][1]}`; for (let k = 1; k < pts.length; k++) { const [x0, y0] = pts[k - 1], [x1, y1] = pts[k], my = (y0 + y1) / 2; d += ` C${x0},${my} ${x1},${my} ${x1},${y1}`; }
    yol.insertAdjacentHTML('afterbegin', `<svg class="iz iz-${dolap().iz}" width="${R.width}" height="${yol.scrollHeight}" aria-hidden="true"><defs><linearGradient id="gkIz" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="324" spreadMethod="repeat"><stop offset="0" stop-color="#FF4D4D"/><stop offset=".2" stop-color="#FFB020"/><stop offset=".4" stop-color="#3DDC84"/><stop offset=".6" stop-color="#2EC5FF"/><stop offset=".8" stop-color="#8B5CFF"/><stop offset="1" stop-color="#FF4D4D"/></linearGradient></defs><path d="${d}" class="iz-golge"/><path d="${d}" class="iz-yol"/></svg>`);
  }
  addEventListener('resize', () => requestAnimationFrame(izCiz));
  // Tek harita: «Matematik Diyarı». Kitabın 7 teması burada 7 bölge olarak arka arkaya dizilir (aynı yol, aynı iz).
  // Bölge adları temanın manzarasından gelir; kitapla köprü için her bölgede «Kitabında: … Tema» etiketi durur.
  const DIYAR = 'Matematik Diyarı';
  const BOLGE = { t1: 'Şekil Kasabası', t2: 'Sayı Adaları', t3: 'Ölçü Bahçesi', t4: 'Kesir Köyü', t5: 'Grafik Şehri', t6: 'Denge Vadisi', t7: 'Şans Lunaparkı' };
  const bolgeAd = (tid) => BOLGE[tid] || '';
  function bolgeHtml(th, curRef) {
    const sks = SKILLS.filter(s => s.theme === th.id), done = sks.filter(s => E.crowns(E.eff(A.st.skills[s.id])) >= 1).length;
    const offs = [0, 62, 88, 62, 0, -62, -88, -62];
    const OK = okulSet();
    const nodes = sks.map((s, i) => {
      const sk = A.st.skills[s.id], cr = E.crowns(E.eff(sk)), un = unlocked(s);
      const isCur = un && !curRef.found && cr < 3; if (isCur) curRef.found = th.id;
      const style = `--c:var(--${th.color});--cd:var(--${th.color}-d)`;
      const sandik = ((i % 3 === 2 && i < sks.length - 1) ? sandikDuragi(th, s, i) : '') + (i === Math.min(3, sks.length - 2) ? hazineDuragi(th) : '');
      const off = offs[i % offs.length], sag = off < 0 || i === 1;  // Pi, düğümün ekranın ortasına bakan yanında durur (komşu 2. düğümün solunda)
      const curEk = isCur ? `<span class="cur-isik" aria-hidden="true"><i></i><i></i><i></i></span><span class="cur-pi ${sag ? 'sag' : 'sol'}" aria-hidden="true">${giyiliPi(70, 'happy')}</span>` : '';
      return `<div class="node-wrap ${isCur ? 'cur-wrap' : ''}" style="transform:translateX(${off}px);${style}">${i === 1 ? komsuHtml(th.id) : ''}${isCur ? `<div class="bubble">${sk.n ? 'DEVAM' : 'BAŞLA'}</div>` : ''}${curEk}<button class="node ${un ? '' : 'locked'} ${isCur ? 'cur' : ''} ${un && cr >= 1 && !isCur ? 'bitti' : ''}" style="${style}" data-act="node" data-v="${s.id}" aria-label="${esc(s.title)}">${un ? (cr >= 5 ? '👑' : cr >= 1 ? '⭐' : th.icon) : '🔒'}${cr ? `<span class="crowns">${cr}</span>` : ''}</button><div class="node-label ${OK.has(s.id) ? 'okul' : ''}">${OK.has(s.id) ? '🏫 ' : ''}${esc(s.title)}</div></div>${sandik}`;
    }).join('');
    const kupa = A.st.trophies[th.id], acik = kupa || done === sks.length;
    return `<section class="bolge" id="bolge-${th.id}" data-c="${th.color}" ${GEC_YUKLU.has('img/fon_' + th.id + '.webp') ? `style="--fon:url(img/fon_${th.id}.webp)"` : `data-fon="img/fon_${th.id}.webp"`}>
      <div class="bolge-kapi bg-${th.color}"><div class="bk-ic">${th.icon}</div><div class="grow"><div class="bk-ust">${th.no}. BÖLGE · ${done}/${sks.length} konu</div><h2>${bolgeAd(th.id)}</h2><div class="bk-alt">${esc(th.title)} · <span>📗 Kitabında: ${th.book}. Kitap, ${th.no}. Tema</span></div></div>${kupa ? '<div class="bk-kupa" aria-label="Kupa kazanıldı">🏆</div>' : ''}</div>
      ${nodes}<div class="node-wrap"><button class="node ${acik ? '' : 'locked'}" style="${kupa ? 'background:var(--gold);box-shadow:0 7px 0 #C79400' : acik ? 'background:var(--brand);box-shadow:0 7px 0 var(--brand-d)' : ''}" data-act="trophy" data-v="${th.id}" aria-label="${bolgeAd(th.id)} sınavı">${kupa ? '🏆' : '🎓'}</button><div class="node-label">${kupa ? 'Kupa kazanıldı!' : 'Bölge Sınavı'}</div></div>
    </section>`;
  }
  function viewHome() {
    const curRef = { found: null }, bolgeler = THEMES.map(th => bolgeHtml(th, curRef)).join('');
    const done = SKILLS.filter(s => E.crowns(E.eff(A.st.skills[s.id])) >= 1).length;
    const greet = A.st.profile ? `Merhaba ${esc(A.st.profile.name.split(' ')[0])}!` : 'Merhaba!';
    const due = E.dueSkills(A.st).length, simdiki = curRef.found || A.theme;
    return `${topbar()}<div class="scroll">
      <div class="row" style="margin:4px 0 10px">${dolapPi(64)}<div class="speech grow">${greet} ${due ? (due === 1 ? 'Bir konunu tazeleme zamanı geldi 🔁' : 'Bugün kısa bir tekrar yapalım mı? 🔁') : A.st.streak ? `Serin ${A.st.streak} gün, devam! 🔥` : 'Bugün bir ders yapalım mı? 🚀'}</div></div>
      <div class="diyar-bas"><div><b>🗺️ ${DIYAR}</b><span class="muted sm"> · ${done}/${SKILLS.length} konu · ${Object.keys(A.st.trophies).length}/7 kupa</span></div><div class="bar"><i style="width:${Math.round(100 * done / SKILLS.length)}%"></i></div></div>
      ${odevKart()}${okulKart()}${pilotTestKart()}${yedekUyari()}
      <div class="themes bolge-atla">${THEMES.map(t => `<button class="chip ${t.id === simdiki ? 'on' : ''}" data-act="theme" data-v="${t.id}">${t.icon} ${bolgeAd(t.id)}</button>`).join('')}</div>
      <div class="path harita tek">${bolgeler}</div>
    </div>${bolgeSabitHtml()}<button class="yer-git" data-act="yer-git" aria-label="Kaldığım yere git" hidden><span class="yg-ok">⬇</span><span class="yg-yazi">Kaldığım yer</span></button>${sinifGitHtml()}${nav()}`;
  }
  /* Sabit bölge başlığı (11.11.2026, proje sahibinin isteği): haritada aşağı inince bölgenin kapı kartı kaybolur;
     üstte küçük, bölge renginde bir başlık kalır ve kaydırdıkça bulunulan bölgeye göre değişir. Dokununca bölgenin başına gider. */
  function bolgeSabitHtml() {
    return `<div class="bolge-sabit" hidden>${THEMES.map(th => { const sks = SKILLS.filter(s => s.theme === th.id), done = sks.filter(s => E.crowns(E.eff(A.st.skills[s.id])) >= 1).length;
      return `<button class="bs bg-${th.color}" data-act="theme" data-v="${th.id}" hidden><span class="bs-ic">${th.icon}</span><span class="grow"><span class="bs-ust">${th.no}. BÖLGE · ${done}/${sks.length} konu</span><b>${bolgeAd(th.id)}</b></span>${A.st.trophies[th.id] ? '<span class="bs-kupa">🏆</span>' : ''}</button>`; }).join('')}</div>`;
  }
  // Kaydırırken: hangi bölgedeyiz (sabit başlık), kalınan düğüm ekranda mı («kaldığım yere git» düğmesi), kaydırma yeri (yenilemede geri dönmek için)
  let izleBekle = false, yerZ = 0;
  function haritaIzle() {
    izleBekle = false; if (!yerZ) yerZ = setTimeout(() => { yerZ = 0; yerYaz(); }, 300);  // kaydırma yeri en çok 300 ms'de bir yazılır (her karede değil)
    const sabit = document.querySelector('.bolge-sabit'), git = document.querySelector('.yer-git'); if (!sabit || !git) return;
    const tb = document.querySelector('.topbar'), nv = document.querySelector('.nav'), yol = document.querySelector('.path.harita'); if (!yol) return;
    const masa = $app.classList.contains('masa'), R = yol.getBoundingClientRect();
    const tbR = tb ? tb.getBoundingClientRect() : { bottom: 0, left: 0, right: 0 }, ustte = !masa || (tbR.left < R.right && tbR.right > R.left);
    const ust = ustte ? tbR.bottom : 0, alt = masa || !nv ? (window.innerHeight || 0) : nv.getBoundingClientRect().top;
    let hangi = null;
    yol.querySelectorAll('.bolge').forEach(b => { const r = b.getBoundingClientRect(), k = b.querySelector('.bolge-kapi'); if (r.top < ust + 70 && r.bottom > ust + 70 && k && k.getBoundingClientRect().bottom < ust + 6) hangi = b.id.slice(6); });
    sabit.hidden = !hangi; sabit.querySelectorAll('.bs').forEach(b => { b.hidden = b.dataset.v !== hangi; });
    if (masa) { sabit.style.cssText = `top:${ust}px;left:${R.left + 8}px;width:${R.width - 16}px;transform:none`; git.style.cssText = `right:auto;left:${R.right - 168}px;bottom:24px`; const sg = document.querySelector('.sinif-git'); if (sg) sg.style.cssText = `left:${R.left + 12}px;bottom:24px`; } else { sabit.style.cssText = ''; git.style.cssText = ''; const sg = document.querySelector('.sinif-git'); if (sg) sg.style.cssText = ''; }
    const cur = yol.querySelector('.node.cur'); let yon = 0;
    if (cur) { const c = cur.getBoundingClientRect(); if (c.bottom < ust + (hangi ? 60 : 0)) yon = -1; else if (c.top > alt - 10) yon = 1; }
    git.hidden = !yon; git.classList.toggle('yukari', yon < 0);
  }
  addEventListener('scroll', () => { if (!izleBekle) { izleBekle = true; requestAnimationFrame(haritaIzle); } }, { passive: true });
  addEventListener('resize', () => requestAnimationFrame(haritaIzle));
  /* Yenilemede yer kaybolmasın (11.11.2026): sayfa yanlışlıkla yenilenirse (aşağı çekme vb.) aynı sekmede aynı oyuncu
     «Kim oynuyor?» ekranını görmeden, kaldığı sekmeye ve kaydırma yerine döner. Yalnız bu sekmede (sessionStorage) tutulur;
     uygulama kapatılıp açılınca her zamanki açılış olur. */
  const YER_ANAHTAR = 'my_yer';
  function yerYaz() { try { if (A.secici || !A.st.profile || A.view !== 'home' || A._ekran === 'pdavet') return; sessionStorage.setItem(YER_ANAHTAR, JSON.stringify({ p: E.profilId(), tab: A.tab, y: Math.round(scrollY), t: Date.now() })); } catch (e) { } }
  function yerOku() { try { const nv = (performance.getEntriesByType('navigation')[0] || {}).type; if (nv && nv !== 'reload') return null;  // yalnız yenilemede; bağlantıyla (ör. pilot daveti) gelince her zamanki açılış
    const o = JSON.parse(sessionStorage.getItem(YER_ANAHTAR) || 'null'); return o && o.p === E.profilId() && Date.now() - o.t < 30 * 60e3 && ['yol', 'kitap', 'pratik', 'lig', 'profil'].includes(o.tab) ? o : null; } catch (e) { return null; } }

  /* Okul takvimi kartı: MEB taslak yıllık planına göre o haftanın konusu ya da çocuğun/velinin seçtiği konu.
     Dokununca haritada o konuya gider; «Değiştir» okul konusunu seçtirir. */
  // Yedek kapalıysa (ikinci dersten sonra) haritada küçük uyarı; ✕ ile 7 gün gizlenir. İki gerçek olayda çocuk ilerlemesini kaybetti (03.11.2026)
  const yedekUyari = () => { if (!aileHazir() || (A.st.aile && A.st.aile.kod) || (A.st.sessions || []).length < 2 || Date.now() - (A.st.yedekUyariKapat || 0) < 7 * 864e5) return '';
    return `<div class="card yedek-uyari"><span class="yu-ikon">🛡️</span><div class="grow sm"><b>İlerlemen korunsun!</b> Velinden <b>Veli</b> bölümünde yedeği açmasını ve sana bir <b>oyuncu adı</b> oluşturmasını iste. Telefon değişse de kaldığın yerden devam edersin.</div><button class="btn ghost small" data-act="yedek-uyari-kapat" aria-label="Uyarıyı kapat">✕</button></div>`; };
  function okulKart() {
    const ok = E.okulKonusu(A.st), o = A.st.okul || { mod: 'takvim' };
    if (!ok) return o.mod === 'kapali' ? '<button class="okul-kucuk" data-act="okul">🏫 Okulla eşleştir</button>' : `<button class="okul-kart bos" data-act="okul">🏫 <span class="grow">Okulda hangi konudasınız? <b>Seç</b>, haritan okulla aynı yerden gitsin.</span></button>`;
    const ad = ok.sk.map(id => SKILL[id].title).join(' · ');
    return `<div class="okul-kart"><button class="okul-git grow" data-act="okul-git" data-v="${ok.sk[0]}"><span class="okul-ust">🏫 OKULDA ${ok.tatil ? 'SON İŞLENEN' : 'BU HAFTA'}</span><b>${esc(ad)}</b><span class="muted sm">${ok.kaynak === 'elle' ? 'Senin seçimin' : `MEB yıllık planına göre${ok.tatil ? ` · ${ok.tatil}` : ''}`}</span></button><button class="okul-degis" data-act="okul">Değiştir</button></div>`;
  }
  function okulModal() {
    const o = A.st.okul || { mod: 'takvim' }, h = E.okulHafta();
    const konu = (s) => `<button class="okul-sec ${o.mod === 'elle' && o.sk === s.id ? 'on' : ''}" data-act="okul-sec" data-v="${s.id}">${esc(s.title)}</button>`;
    return `<div class="modal okul-modal"><h2 style="margin:0 0 4px">🏫 Okulda hangi konudasınız?</h2><p class="muted sm" style="margin:0 0 10px">Seçtiğin konu haritada «🏫» ile görünür ve önerilerde öne çıkar. Okulda işlenmiş ama çalışmadığın konular da plana girer.</p>
      <button class="okul-sec genis ${o.mod === 'takvim' || !o.mod ? 'on' : ''}" data-act="okul-mod" data-v="takvim">📅 <b>MEB yıllık planına göre ilerlesin</b><br><span class="muted sm">${h ? `Bu hafta: ${h.sk.map(id => SKILL[id].title).join(' · ')}${h.tatil ? ` (${h.tatil})` : ''}` : `${E.OKUL_YIL} planı şu an dışında`}. Öğretmenin farklı sırada işliyorsa aşağıdan seç.</span></button>
      ${THEMES.map(t => `<div class="okul-grup"><div class="okul-grup-ad">${t.icon} ${t.no}. Tema · ${esc(t.title)}</div><div class="okul-izgara">${SKILLS.filter(s => s.theme === t.id).map(konu).join('')}</div></div>`).join('')}
      <button class="btn ghost small" data-act="okul-mod" data-v="kapali" style="margin-top:10px">Okulla eşleştirme olmasın</button>
      <button class="btn" data-act="close-modal" style="margin-top:8px">Tamam</button></div>`;
  }
  // Harita açılınca çocuğun bulunduğu yere (sıradaki düğüm) kaydır; bölge düğmesi o bölgeye götürür
  function haritaKaydir(hedef, yumusak) {
    const el = hedef ? document.getElementById('bolge-' + hedef) : (document.querySelector('.path.harita .node.cur') || null);
    if (!el) return; el.scrollIntoView({ behavior: yumusak && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto', block: hedef ? 'start' : 'center' });
  }

  // "Bugün bunu yap": tek, net öneri (Duolingo'nun "sonraki adım" fikri). Öncelik: unutulmaya yüz tutmuş konu →
  // birikmiş hatalar → yoldaki sıradaki konu. Gerekçesi çocuğa tek cümleyle söylenir.
  /* Bilgisayar düzeni (07.11.2026): 820 px ve üstünde sekmeli ekranlarda iki, 1180 px ve üstünde üç sütun: solda menü (alt menünün dikey hâli),
     ortada asıl içerik, sağda sayaçlar + yan panel (günlük hedef, bugün bunu yap, günlük görevler, lig sıran). Telefonda
     yan panel hiç çizilmez. Ders, kayıt ve tanıtım ekranları tek sütun kalır. */
  /* Telefonda Chrome «Masaüstü sitesi» (07.11.2026, proje sahibinin iki ekran görüntüsü): tarayıcı sayfayı ~980 px sanıp
     küçültüyor, uygulama ekranın ortasında minicik bir şerit kalıyordu. Dokunmatik ekranda sayfa genişliği telefonun gerçek
     genişliğinin 1,3 katından fazlaysa uygulama ekranlarına CSS zoom verilir: uygulama telefondaki gibi tam ekran görünür.
     Tanıtım sayfası (kendi geniş düzeni var) yakınlaştırılmaz. Genişlik kararları yakınlaştırılmış genişlikle verilir. */
  const masaustuOran = () => { try { const sw = Math.min(screen.width, screen.height), dok = matchMedia('(pointer:coarse)').matches; return dok && sw > 0 && window.innerWidth > sw * 1.3 ? window.innerWidth / sw : 1; } catch (e) { return 1; } };
  let yakinOran = 1;
  const yakinlastir = (acik) => { const o = acik ? masaustuOran() : 1; if (o !== yakinOran) { yakinOran = o; document.documentElement.style.zoom = o === 1 ? '' : String(o); vhAyarla(); document.documentElement.classList.toggle('masaustu-modu', o !== 1); } };
  // Yakınlaştırılmış sayfada vh birimi de yakınlaşır (ekranın 2,4 katı yükseklik çıkıyordu); bu yüzden CSS vh yerine --vh1/--dvh1 kullanır.
  function vhAyarla() { const r = document.documentElement.style; if (yakinOran === 1) { r.removeProperty('--vh1'); r.removeProperty('--dvh1'); return; } const v = (window.innerHeight / yakinOran / 100) + 'px'; r.setProperty('--vh1', v); r.setProperty('--dvh1', v); }
  const etkinGen = () => window.innerWidth / yakinOran, etkinYuk = () => window.innerHeight / yakinOran;
  const masaGenis = () => etkinGen() >= 820;
  const dersGenis = () => masaGenis() && etkinGen() >= etkinYuk() * 0.9;  // derste iki sütun yalnız yatay ekranda (dik tablette ve telefonda «Masaüstü sitesi»nde boşluk kalmasın)  // 820–1179 iki sütun (tablet, «Masaüstü sitesi»), 1180+ üç sütun (CSS)
  let masaSon = masaGenis(); addEventListener('resize', () => { if (yakinOran !== 1) vhAyarla(); if (yakinOran !== 1 || masaustuOran() !== 1) { const o = yakinOran; yakinOran = 0; yakinlastir(o !== 1 || !(vitrinGoster() && !A.st.profile)); } const m = masaGenis(); if (m !== masaSon) { masaSon = m; if (A.view !== 'lesson') render(); } if (A.view === 'lesson') $app.classList.toggle('ders-genis', dersGenis() && !!A.st.profile); });
  function yanPanel() {
    const st = A.st, txp = todayXP(), hedef = st.dailyGoal, gorevde = A.tab === 'pratik', ligde = A.tab === 'lig', O = gorevde ? null : bugunOneri(), Q = E.quests(st), L = E.league(st), sira = L.rows.findIndex(r => r.me) + 1;
    const yuzde = Math.min(100, Math.round(100 * txp / hedef));
    return `<aside class="yan" aria-label="Özet">
      <div class="card yan-kart"><div class="yan-bas">⚡ Günlük hedef</div><div class="qbar"><i style="width:${yuzde}%"></i><span>${txp} / ${hedef} XP</span></div><p class="sm muted" style="margin:8px 0 0">${txp >= hedef ? 'Bugünkü hedefin tamam! 🎉' : `Hedefe ${hedef - txp} XP kaldı.`}</p></div>
      ${O ? `<button class="card yan-kart yan-oneri" data-act="${O.act}" ${O.v ? `data-v="${O.v}"` : ''}><div class="yan-bas">BUGÜN BUNU YAP</div><div class="row" style="gap:10px;align-items:center"><span class="yan-ic">${O.ic}</span><b style="text-align:left">${esc(O.t)}</b></div><span class="yan-git">Başla ›</span></button>` : ''}
      ${gorevde ? '' : `<div class="card yan-kart"><div class="yan-bas">🎯 Günlük görevler</div>${Q.list.map(q => `<div class="yan-gorev ${q.ok ? 'tamam' : ''}"><span>${q.ikon}</span><div class="grow"><div class="sm" style="font-weight:800">${q.ad}</div><div class="qbar"><i style="width:${Math.round(100 * q.v / q.hedef)}%"></i><span>${q.v} / ${q.hedef}</span></div></div></div>`).join('')}</div>`}
      ${ligde ? '' : `<button class="card yan-kart" data-act="tab" data-v="lig"><div class="yan-bas">🏆 ${L.tier} Ligi</div><p style="margin:4px 0 0;font-weight:800">Bu hafta ${sira}. sıradasın</p><p class="sm muted" style="margin:2px 0 0">${L.daysLeft} gün kaldı</p></button>`}
    </aside>`;
  }
  function bugunOneri() {
    const st = A.st, calisilan = SKILLS.filter(s => st.skills[s.id].n > 0), due = E.dueSkills(st), ms = st.mistakes.length;
    const siradaki = SKILLS.find(s => unlocked(s) && E.eff(st.skills[s.id]) < 0.7) || SKILLS.find(s => E.eff(st.skills[s.id]) < 0.85);
    const hedefTamam = todayXP() >= st.dailyGoal;
    const okul = E.okulKonusu(st), okulSk = okul && okul.sk.map(id => SKILL[id]).find(s => E.eff(st.skills[s.id]) < 0.7), te = E.temelEksikler(st)[0];
    if (!calisilan.length && okulSk) return { act: 'learn', v: okulSk.id, ic: '🏫', t: okulSk.title, n: 'Okulda bu hafta bu konu işleniyor. Pi önce anlatacak, sonra 5 soru.' };
    if (!calisilan.length) return siradaki ? { act: 'learn', v: siradaki.id, ic: '🌱', t: siradaki.title, n: 'İlk konunla başla. Pi önce anlatacak, sonra 5 soru.' } : null;
    if (due.length && due[0].r < 0.5) return { act: 'p-review', ic: '⏰', t: `Tekrar: ${SKILL[due[0].id].title}`, n: due.length > 1 ? `${due.length} konu unutulmaya başladı. Kısa bir tekrarla tazele.` : 'Bu konu unutulmaya başladı. Kısa bir tekrarla tazele.' };
    if (te) { const yeni = st.skills[te.pre].n < 3; return { act: yeni ? 'learn' : 'start', v: te.pre, ic: '🧱', t: `Önce temel: ${SKILL[te.pre].title}`, n: `«${SKILL[te.sk].title}» konusunda zorlanmanın sebebi bu olabilir. Temeli sağlamlaşınca o konu da kolaylaşır.` }; }
    if (ms >= 3) return { act: 'p-mistakes', ic: '🕵️', t: `Hatalarımı Çalış (${ms})`, n: 'Birkaç tuzak birikti. Onları birlikte aşalım.' };
    if (hedefTamam && due.length) return { act: 'p-review', ic: '⏰', t: `Tekrar: ${SKILL[due[0].id].title}`, n: 'Bugünkü hedefin tamam! İstersen bir konuyu tazele.' };
    if (okulSk && !hedefTamam) { const yeni = st.skills[okulSk.id].n === 0; return { act: yeni ? 'learn' : 'start', v: okulSk.id, ic: '🏫', t: okulSk.title, n: okul.kaynak === 'elle' ? 'Okulda şu an bu konudasınız. Evde de çalışınca daha iyi oturur.' : 'Okulda bu hafta bu konu işleniyor (MEB yıllık planı). Evde de çalışınca daha iyi oturur.' }; }
    if (siradaki) { const yeni = st.skills[siradaki.id].n === 0; return { act: yeni ? 'learn' : 'start', v: siradaki.id, ic: yeni ? '✨' : '📘', t: siradaki.title, n: hedefTamam ? 'Bugünkü hedefin tamam! Devam etmek istersen sıradaki konu bu.' : yeni ? 'Yolundaki sıradaki yeni konu. Pi önce anlatacak.' : 'Yolundaki sıradaki konu. Biraz daha çalışınca yıldızı dolacak.' }; }
    return { act: 'p-mix', ic: '🎲', t: 'Karışık Pratik', n: 'Bütün konularda çok iyisin! Karışık sorularla formunu koru.' };
  }
  /* Haftalık plan kartı: pazartesi çocuğun verisinden çıkan 3 hedef. Her satır dokununca o işi başlatır. */
  const PLAN_YAZI = {
    okul: (h) => ['🏫', `Okul konusu: ${SKILL[h.sk].title}`, `${h.hedef} yıldıza çıkar`],
    yol: (h) => ['🗺️', SKILL[h.sk].title, `${h.hedef} yıldıza çıkar`],
    temel: (h) => ['🧱', `Temeli güçlendir: ${SKILL[h.sk].title}`, `«${SKILL[h.icin].title}» için · ${h.hedef} yıldız`],
    guclen: (h) => ['💪', `Güçlendir: ${SKILL[h.sk].title}`, `${h.hedef} yıldıza çıkar`],
    geride: (h) => ['📌', `Okulda geçtiniz: ${SKILL[h.sk].title}`, 'Bir ders yap, geride kalmasın'],
    tekrar: (h) => ['⏰', 'Tekrar dersi', `${h.hedef} tekrar ya da hata dersi`],
    gun: (h) => ['📅', `Haftada ${h.hedef} gün çalış`, 'Kısa da olsa her gün biraz'],
  };
  const planHedefAct = (h) => h.sk ? `data-act="${A.st.skills[h.sk].n < 3 ? 'learn' : 'start'}" data-v="${h.sk}"` : h.tip === 'tekrar' ? `data-act="${A.st.mistakes.length ? 'p-mistakes' : 'p-review'}"` : '';
  function planKart() {
    const once = A.st.plan && A.st.plan.hafta, P = E.haftalikPlan(A.st); if (A.st.plan.hafta !== once) save();
    const bitti = P.liste.filter(h => h.tamam).length;
    const satir = (h) => { const [ic, t, alt] = PLAN_YAZI[h.tip](h), act = h.tamam ? '' : planHedefAct(h);
      return `<${act ? 'button' : 'div'} class="plan-satir ${h.tamam ? 'tamam' : ''}" ${act}><span class="plan-ic">${h.tamam ? '✅' : ic}</span><span class="grow"><b>${esc(t)}</b><span class="muted sm">${esc(alt)}</span><span class="qbar"><i style="width:${Math.round(100 * h.v / h.hedef)}%"></i><span>${h.v} / ${h.hedef}</span></span></span></${act ? 'button' : 'div'}>`; };
    return `<div class="card plan-kart"><div class="plan-ust"><span>📋 BU HAFTAKİ PLANIN</span><span>${bitti}/${P.liste.length}${P.odul ? ' · +' + E.PLAN_ODUL + '💎 alındı' : ` · bitince +${E.PLAN_ODUL}💎`}</span></div>${P.liste.map(satir).join('')}<div class="muted sm plan-not">Plan her pazartesi senin cevaplarına göre yenilenir.</div></div>`;
  }
  function viewPractice() {
    const due = E.dueSkills(A.st), ms = A.st.mistakes.length, any = SKILLS.some(s => A.st.skills[s.id].n > 0);
    const item = (act, ic, bg, title, sub, dis) => `<button class="card prac" data-act="${act}" ${dis ? 'disabled style="opacity:.5"' : ''}><div class="ic" style="background:${bg}">${ic}</div><div class="grow"><h3>${title}</h3><div class="muted sm">${sub}</div></div><div style="font-size:22px">›</div></button>`;
    const Q = E.quests(A.st), qrow = (q) => `<div class="quest ${q.ok ? 'done' : ''}"><div class="qi">${q.ikon}</div><div class="grow"><b>${q.ad}</b><div class="qbar"><i style="width:${Math.round(100 * q.v / q.hedef)}%"></i><span>${q.v} / ${q.hedef}</span></div></div><div class="qr">${q.ok ? '✅' : '🎁'}<small>${q.odul}💎</small></div></div>`;
    const mo = Q.month, now = new Date(), left = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate();
    const O = bugunOneri();
    const qOk = Q.list.filter(q => q.ok).length, hy = Math.min(100, Math.round(100 * todayXP() / A.st.dailyGoal));
    return `${topbar()}<div class="scroll">${bant('b-gorev', 'Görevler', `Bugün ${todayXP()} / ${A.st.dailyGoal} XP · ${qOk}/${Q.list.length} günlük görev`, `<img class="bant-img" src="${PI_GORSEL}pi_roket.webp" alt="" width="132" height="132" decoding="async">`, `<div class="bant-bar" role="progressbar" aria-label="Günlük hedef" aria-valuenow="${hy}" aria-valuemin="0" aria-valuemax="100"><i style="width:${hy}%"></i></div>`)}
      ${O ? `<button class="card bugun" data-act="${O.act}" ${O.v ? `data-v="${O.v}"` : ''}><img class="bugun-pi" src="${PI_GORSEL}pi_konus.webp" alt="" width="64" height="64" decoding="async"><div class="sm bugun-ust">BUGÜN BUNU YAP</div><div class="row"><div class="bugun-ic">${O.ic}</div><div class="grow"><h3>${esc(O.t)}</h3><div class="muted sm">${O.n}</div></div><div class="bugun-git">Başla ›</div></div></button>` : ''}
      ${planKart()}
      ${hazineKart()}
      <div class="mbanner"><div class="grow"><div class="sm" style="font-weight:900;opacity:.9">${left} GÜN KALDI</div><h2>${mo.ad}</h2><div class="sm" style="font-weight:800">Günlük görevleri tamamla, ${mo.hedef} göreve ulaş!</div><div class="qbar light"><i style="width:${Math.min(100, Math.round(100 * mo.done / mo.hedef))}%"></i><span>${mo.done} / ${mo.hedef}</span></div></div>${mascot(mo.claimed ? 'happy' : '', 70)}</div>
      <h2 class="sect">Günlük Görevler <span class="muted sm">· gece yarısı yenilenir</span></h2><div class="card list" style="gap:4px">${Q.list.map(qrow).join('')}</div>
      <h2 class="sect">Pratik Merkezi</h2><div class="list">
      ${item('p-mistakes', '🕵️', '#FFE5E8', `Hatalarımı Çalış (${ms})`, ms ? 'Yanlış yaptığın soru tiplerini yeniden dene, yanılgıları kapat.' : 'Henüz hata yok. Harika!', !ms)}
      ${item('p-review', '⏰', '#E0F8EA', `Tekrar Zamanı (${due.length})`, due.length ? 'Unutma eğrine göre tazelenmesi gereken konular.' : 'Şimdilik her şey taze.', !any)}
      ${item('p-atolye', '🧩', '#E0F2FE', 'Problem Atölyesi', 'Gerçek hayat problemlerini adım adım çöz: anla, planla, çöz, kontrol et.', false)}
      ${item('p-hata', '🔍', '#FFF4D6', 'Hata Avcısı', 'Arkadaşlarının çözümündeki hatayı bul, kim haklı sen karar ver.', false)}
      ${item('p-speed', '⚡', '#FFF0DB', 'Hızlı Yarış · 60 sn', `En iyi skorun: ${A.st.speedBest} doğru. Rekorunu kır!`, false)}
      ${item('p-mix', '🎲', '#E8E5FF', 'Karışık Pratik', 'Çalıştığın tüm konulardan karışık sorular.', !any)}
      ${item('p-place', '🧭', '#E3F1FF', 'Seviye Belirleme', '7 soruda her bölgedeki seviyeni yeniden ölç.', false)}
    </div></div>${nav()}`;
  }

  function viewBooks() {
    const b = A.book || 1, K = KITAP[b];
    const tag = { hazir: ['🧭', 'Hazır mıyız?', 'Ön bilgini 5 soruda kontrol et'], izleme: ['📝', 'İzleme testi', 'Bölge sınavıyla kendini dene'], olcme: ['🎓', 'Ölçme', 'Bölge sınavı (10 soru)'], performans: ['🛠️', 'Performans görevi', 'Gerçek hayat görevi'], bilgi: ['📖', '', 'Konuya giriş'] };
    const themeBlock = (T) => { const th = THEMES.find(t => t.id === T.tema), sks = SKILLS.filter(s => s.theme === th.id), avg = sks.reduce((a, s) => a + E.eff(A.st.skills[s.id]), 0) / sks.length;
      return `<div class="bk-theme"><div class="banner bg-${th.color}" style="padding:14px"><div class="sub">${th.no}. TEMA</div><h2 style="font-size:19px">${th.title}</h2><div class="bar" style="margin-top:8px;background:rgba(255,255,255,.3)"><i style="width:${Math.round(avg * 100)}%;background:#fff"></i></div><div class="sub" style="margin-top:4px">Ustalık %${Math.round(avg * 100)}${A.st.trophies[th.id] ? ' · 🏆 kupa' : ''}</div><div class="big">${th.icon}</div></div>
        <div class="toc">${T.ic.map(it => { const t = tag[it.tur]; const act = it.tur === 'konu' ? `data-act="node" data-v="${it.sk[0]}"` : it.tur === 'hazir' ? `data-act="hazir" data-v="${th.id}"` : (it.tur === 'izleme' || it.tur === 'olcme') ? `data-act="exam" data-v="${th.id}"` : it.tur === 'performans' ? `data-act="task" data-v="${th.id}"` : '';
          const chips = it.sk.map(id => { const c = E.crowns(E.eff(A.st.skills[id])); return `<span class="skc ${c ? 'on' : ''}">${'⭐'.repeat(Math.min(c, 3)) || '○'} ${esc(SKILL[id].title)}</span>`; }).join('');
          return `<button class="tocrow ${it.tur}" ${act} ${act ? '' : 'disabled'}><span class="grow"><b>${t && t[1] && it.tur !== 'konu' ? t[0] + ' ' : ''}${esc(it.b)}</b>${it.tur === 'konu' ? `<span class="skcs">${chips}</span>` : t ? `<span class="muted sm">${t[2]}</span>` : ''}</span>${act ? '<span class="chev">›</span>' : ''}</button>`; }).join('')}</div>
        <div class="row" style="flex-wrap:wrap;gap:8px;margin:10px 0 4px"><a class="chip" href="${T.eba[0]}" target="_blank" rel="noopener">📺 EBA içeriği 1</a><a class="chip" href="${T.eba[1]}" target="_blank" rel="noopener">📺 EBA içeriği 2</a></div></div>`; };
    return `${topbar()}<div class="scroll">${bant('b-kitap', 'Kitaplarım', 'Maarif Modeli 5. sınıf · iki kitabın bütün başlıkları', `<img class="bant-img" src="${PI_GORSEL}komsu_t2.webp" alt="" width="120" height="120" decoding="async">`)}
      <div class="seg">${[1, 2].map(n => `<button class="${n === b ? 'on' : ''}" data-act="book" data-v="${n}">📗 ${KITAP[n].ad}</button>`).join('')}</div>
      <p class="muted sm" style="margin:8px 0 12px">Maarif Modeli müfredatındaki her başlık burada, kendi anlatımımızla. Bir başlığa dokun, o konunun dersine git.</p>
      ${K.temalar.map(themeBlock).join('')}</div>${nav()}`;
  }
  function taskModal(tid) {
    const g = GOREV[tid], th = THEMES.find(t => t.id === tid), done = A.st.tasks[tid];
    return `<div class="scrim" data-act="close-modal"></div><div class="modal"><span class="tag">🛠️ ${th.no}. Tema · Gerçek Hayat Görevi</span><h2 style="margin:8px 0">${g.ad}</h2><p style="font-weight:700;font-size:17px">${g.is}</p><div class="speech">✅ ${g.kanit}</div>
      <div class="list" style="margin-top:14px">${done ? '<div class="tag ok" style="text-align:center;padding:10px">Bu görevi tamamladın 🎉</div>' : `<button class="btn ok" data-act="task-done" data-v="${tid}">Tamamladım · +30 XP</button>`}<button class="btn ghost" data-act="close-modal">Kapat</button></div></div>`;
  }

  function viewLeague() {
    const L0 = E.league(A.st), srv = CL && CL.lig, L = srv ? { tier: E.TIERS[srv[0].kademe || 0], daysLeft: L0.daysLeft, rows: srv.map(r => ({ name: r.ben ? ((A.st.profile && A.st.profile.name.split(' ')[0]) || 'Sen') : r.takma_ad, xp: r.xp, me: r.ben })) } : L0, colors = ['#5B4BFF', '#FF9F1C', '#14B8A6', '#EC4899', '#3B82F6', '#22C55E', '#8B5CF6', '#F97316', '#EAB308', '#0EA5E9'];
    const ti = A.st.league.tier || 0, last = A.st.league.last, gems = ['🥉', '🥈', '🥇', '💚', '💎'];
    const av = (r, i) => `<div class="av" style="background:${colors[i % 10]}">${L.gercek && tlEmoji(r.name) ? tlEmoji(r.name) : esc(r.name[0])}</div>`;
    const satir = (r, i) => i < 3
      ? `<div class="lrow pod p${i + 1} ${r.me ? 'me' : ''}">${av(r, i)}<b class="pod-ad">${esc(r.name)}</b>${r.demo ? '<span class="muted sm">(demo)</span>' : ''}<span class="pod-xp">${r.xp} XP</span><div class="pod-blok"><span>${i + 1}</span></div></div>`
      : `${i === 3 ? '<div class="zone up">▲ YÜKSELME BÖLGESİ ▲</div>' : ''}${i === 7 && !L.ilkHafta ? '<div class="zone down">▼ DÜŞME BÖLGESİ ▼</div>' : ''}<div class="lrow ${r.me ? 'me' : ''}"><div class="rk">${i + 1}</div>${av(r, i)}<div class="grow"><b>${esc(r.name)}</b>${r.demo ? ' <span class="muted sm">(demo)</span>' : ''}</div><b>${r.xp} XP</b></div>`;
    return `${topbar()}<div class="scroll">${bant('b-lig', `${L.tier} Ligi`, `Hafta bitimine ${L.daysLeft} gün · ilk 3 yükselir${L.ilkHafta ? '' : ', son 3 düşer'}`, `<span class="bant-kupa">${gems[ti]}</span>`, `<div class="tiers">${E.TIERS.map((t, i) => `<div class="tier ${i === ti ? 'on' : i < ti ? 'past' : ''}"><span>${gems[i]}</span><small>${t}</small></div>`).join('')}</div>`)}
      ${last ? `<div class="speech" style="margin-bottom:10px">Geçen hafta <b>${last.rank}.</b> oldun${last.to > last.from ? ' ve <b>' + E.TIERS[last.to] + ' Ligi</b>\'ne yükseldin! 🎉' : last.to < last.from ? '; bu hafta geri dönme zamanı! 💪' : '.'}</div>` : ''}
      ${tlSecKart()}${L.rows.length ? `<div class="podyum">${L.rows.slice(0, 3).map(satir).join('')}</div>` : ''}${L.rows.length > 3 ? `<div class="card" style="padding:8px">${L.rows.slice(3).map((r, j) => satir(r, j + 3)).join('')}</div>` : ''}
      ${L.ilkHafta ? '<p class="center sm" style="font-weight:800">🌱 İlk haftan: bu hafta ligden düşmezsin. İlk 3\'e girersen yükselirsin!</p>' : ''}<p class="muted sm center">${srv ? 'Rakiplerin aynı ligdeki gerçek öğrenciler; sadece takma adları görünür.' : L.gercek ? '🏆 Rakiplerin bu hafta seninle aynı gruptaki gerçek oyuncular. Onlar seni yalnız rumuzunla ve bu haftaki XP\'nle görür.' : 'Rakipler örnek (demo) öğrencilerdir.'}</p>${L.gercek && tlAd() ? '<p class="center" style="margin:0"><button class="btn small ghost" data-act="tl-degis">✏️ Rumuzumu değiştir</button></p>' : ''}</div>${nav()}`;
  }

  function viewProfile() {
    const fp = E.fingerprint(A.st), p = A.st.profile || {};
    // Ölçülmemiş göstergeyi sayı gibi göstermiyoruz: anlatım biçimi en az 2 karttan sonra görünür
    const fbars = fp.formats.map(f => `<div class="row" style="margin:6px 0"><div style="width:120px" class="sm"><b>${FORMATS[f.f].icon} ${FORMATS[f.f].name}</b></div>${f.n >= 2 ? `<div class="bar grow"><i style="width:${Math.round(f.m * 100)}%"></i></div><div class="sm" style="width:38px;text-align:right">%${Math.round(f.m * 100)}</div>` : '<div class="grow muted sm">henüz ölçülmedi</div>'}</div>`).join('');
    const K = fp.kanit, kbar = K && K.n >= 5 ? `<div class="kanitbar"><i class="k1" style="width:${K.ilk * 100}%"></i><i class="k2" style="width:${K.ipucu * 100}%"></i><i class="k3" style="width:${K.cozum * 100}%"></i></div><div class="kanitlej sm"><span><b class="k1"></b>İlk denemede doğru %${Math.round(K.ilk * 100)}</span><span><b class="k2"></b>İpucuyla doğru %${Math.round(K.ipucu * 100)}</span><span><b class="k3"></b>Çözüm gösterildi %${Math.round(K.cozum * 100)}</span><span>(${K.n} cevaba göre)</span></div>` : '<div class="muted sm">En az 5 cevaptan sonra görünür.</div>';
    const nasil = `<details class="nasil"><summary>ℹ️ Bu sayılar nasıl hesaplanıyor?</summary><ul>
      <li><b>Çalışma tarzı:</b> son 60 cevabın süresinin ortancası. 9 saniyeden kısaysa "hızlı karar veren", 22 saniyeye kadar "dengeli", daha uzunsa "derin düşünen". En az 5 cevap gerekir.</li>
      <li><b>İlk denemede doğru:</b> ipucu almadan, ilk denemede doğru verilen cevapların oranı. İpucuyla ya da ikinci denemede bulunanlar ayrı sayılır.</li>
      <li><b>Hatadan dönüş gücü:</b> yanlıştan sonra gelen benzer (telafi) sorularda doğru oranı.</li>
      <li><b>İpucu kullanımı:</b> 💡 ipucuna bakılan soruların oranı.</li>
      <li><b>Anlatım:</b> bir anlatım kartından sonraki ilk 3 sorudan en az 2'sinin doğru olma oranı. En az 2 kart gösterilince ölçülmüş sayılır.</li>
      <li><b>Problem adımları:</b> atölyede her adımın ilk denemede doğru oranı. "Kendin dene", benzer yeni problemi tek başına çözmektir.</li>
      <li>XP çalışmayı ödüllendirir; öğrenmeyi gösteren ustalık ve ilk deneme oranıdır.</li></ul></details>`;
    const mis = fp.misList.slice(0, 6).map(m => `<div class="misrow"><span>${esc(m.t)}</span><span class="tag ${!m.active ? 'ok' : m.kesin ? 'warm' : ''}">${!m.active ? 'aştın ✓' : m.kesin ? 'çalışıyoruz' : 'göz kulak'}</span></div>`).join('') || '<div class="muted sm">Henüz bir tuzak görmedik. 🙌</div>';
    return `${topbar()}<div class="scroll">${bant('b-ben', esc(p.name || 'Öğrenci'), `5. sınıf · ${A.st.xp} XP toplam`, dolapPi(104, 'happy'), `<button class="chip bant-chip" data-act="oyuncu-ac">👥 ${E.profiller().liste.length > 1 ? 'Değiştir' : 'Kardeş ekle'}</button>`)}
      <div class="stats4"><div><span>🔥</span><b>${A.st.streak} gün</b><small>Seri</small></div><div><span>⚡</span><b>${A.st.xp}</b><small>Toplam XP</small></div><div><span>🏆</span><b>${E.TIERS[A.st.league.tier || 0]}</b><small>Lig</small></div><div><span>🥇</span><b>${A.st.top3 || 0} kez</b><small>İlk 3</small></div><div><span>🎓</span><b>${Object.keys(A.st.trophies).length}/7</b><small>Bölge kupası</small></div><div><span>🛠️</span><b>${Object.keys(A.st.tasks).length}/7</b><small>Gerçek görev</small></div></div>
      <button class="card album-kart" data-act="album"><span class="album-ikon">📒</span><div class="grow" style="text-align:left"><b>Çıkartma albümüm</b><div class="qbar"><i style="--hedef:${Math.round(100 * cikSayisi() / CIK_TOPLAM)}%"></i><span>${cikSayisi()} / ${CIK_TOPLAM}</span></div></div><span>›</span></button>
      <div class="card"><h3>🧬 Öğrenme Parmak İzim</h3><p class="muted sm" style="margin:4px 0 10px">Sistem cevaplarından seni tanıyor ve anlatımı sana göre seçiyor.</p>
        <div class="kv"><div class="card"><span class="muted sm">Çalışma tarzı</span><b style="font-size:17px">${fp.pace}</b></div><div class="card"><span class="muted sm">İlk denemede doğru</span><b>${fp.ilkAcc === null ? '–' : '%' + Math.round(fp.ilkAcc * 100)}</b><small class="muted">${fp.ilkAcc === null ? 'en az 5 cevap' : fp.ilkSay.ok + '/' + fp.ilkSay.n + ' cevap'}</small></div>
        <div class="card"><span class="muted sm">Hatadan dönüş gücü</span><b>${fp.resil === null ? '–' : '%' + Math.round(fp.resil * 100)}</b></div><div class="card"><span class="muted sm">İpucu kullanımı</span><b>%${Math.round(fp.hintRate * 100)}</b></div></div>
        <h3 style="font-size:15px;margin:14px 0 4px">Cevaplarım nasıl geldi?</h3>${kbar}
        <h3 style="font-size:15px;margin:14px 0 4px">Bana en iyi gelen anlatım</h3>${fbars}
        ${fp.problem.sayi ? `<h3 style="font-size:15px;margin:14px 0 4px">Problem çözme adımlarım <span class="muted sm">(ilk denemede)</span></h3>${fp.problem.asamalar.some(a => a.n && a.n < 5) ? '<div class="muted sm">Ön değerlendirme: henüz az veri var, sayılar çözdükçe netleşir.</div>' : ''}${fp.problem.asamalar.filter(a => !a.ek || a.n).concat(fp.problem.bagimsiz ? [{ ad: '🎯 Kendin dene', acc: fp.problem.bagimsiz.acc, ok: fp.problem.bagimsiz.ok, n: fp.problem.bagimsiz.n }] : []).map(a => `<div class="row" style="margin:6px 0"><div style="width:120px" class="sm"><b>${a.ad}</b></div><div class="bar grow"><i style="width:${a.acc === null ? 0 : Math.round(a.acc * 100)}%"></i></div><div class="sm" style="width:74px;text-align:right">${a.acc === null ? '–' : '%' + Math.round(a.acc * 100) + ` <small class="muted">${a.ok}/${a.n}</small>`}</div></div>`).join('')}` : ''}
        <h3 style="font-size:15px;margin:14px 0 4px">🪤 Pi ile üzerinde çalıştığımız tuzaklar</h3><p class="muted sm" style="margin:0 0 6px">Tuzak, herkesin düşebileceği yaygın bir hatadır. Benzer soruları doğru yapınca "aştın ✓" olur.</p>${mis}${nasil}</div>
      <h2 class="sect">Rozetler</h2><div class="badges">${E.BADGES.map(b => `<div class="badge ${A.st.badges.includes(b.id) ? '' : 'off'}" title="${esc(b.desc)}"><div class="i">${b.icon}</div><div class="n">${b.name}</div></div>`).join('')}</div>
      <h2 class="sect">Ayarlar</h2><div class="card list">
        <label class="check"><input type="checkbox" data-act="set-sound" ${A.st.settings.sound ? 'checked' : ''}> Ses efektleri</label>
        <label class="check"><input type="checkbox" data-act="set-voice" ${A.st.settings.voice ? 'checked' : ''}> Sesli anlatım (Pi soruları okusun)</label>
        <label class="check"><input type="checkbox" data-act="set-siklar" ${A.st.settings.siklar ? 'checked' : ''} ${A.st.settings.voice ? '' : 'disabled'}> <span>Pi şıkları da okusun <span class="muted sm">(🔊'ya dokununca)</span></span></label>
        <label class="check"><input type="checkbox" data-act="set-istat" ${A.st.settings.istat !== false ? 'checked' : ''}> <span>Uygulamayı geliştirmemize yardım et <span class="muted sm">(isimsiz soru istatistiği: hangi soru kalıbı kaç kez doğru/yanlış, ne kadar sürdü; kim olduğun gönderilmez)</span></span></label>
        <label class="check"><input type="checkbox" data-act="set-kolay" ${A.st.settings.kolay ? 'checked' : ''}> <span>Okuma kolaylığı <span class="muted sm">(büyük ve aralıklı yazı)</span></span></label>
        ${(() => { const d = AUDIO.durum, n = AUDIO.keys ? AUDIO.keys.size : 0; const [c, t] = d === 'hazir' ? ['ok', `Pi'nin sesi hazır (${n} kayıt)`] : d === 'yukleniyor' ? ['', 'Pi\'nin sesi yükleniyor…'] : ['bad', 'Pi\'nin sesi yüklenemedi; internet bağlantını kontrol et']; return `<div class="vstat ${c}"><span class="dot"></span>${t}<button class="say" style="margin-left:auto" data-act="pi-hello" aria-label="Pi'yi dinle">🔊</button></div>${CEVRIMDISI.toplam ? `<p class="sm muted" style="margin:4px 0 0">📴 İnternetsiz kullanım için: konu anlatımı ve açıklama sesleri ${CEVRIMDISI.hazir}/${CEVRIMDISI.toplam} indirildi${CEVRIMDISI.hazir < CEVRIMDISI.toplam ? (CEVRIMDISI.bekle ? ' (Wi-Fi bekleniyor)' : '') : ' ✓'}</p>` : ''}`; })()}
        <div><b class="sm">Günlük hedef</b><div class="row" style="margin-top:6px;flex-wrap:wrap">${[...new Set([A.st.dailyGoal, ...ONB_HEDEF.map(x => x[0])])].sort((a, b) => a - b).map(g => `<button class="chip ${A.st.dailyGoal === g ? 'on' : ''}" data-act="goal" data-v="${g}">${hedefDk(g) ? hedefDk(g) + ' · ' : ''}${g} XP</button>`).join('')}</div></div>
        <button class="btn ghost small" data-act="buy-freeze">🧊 Seri koruyucu al (50 💎)</button>
        <button class="btn ghost small" data-act="oyuncu-ac">👥 ${E.profiller().liste.length > 1 ? 'Oyuncu değiştir' : 'Kardeş ekle (aynı telefonda)'}</button>
        <div class="row" style="gap:8px;flex-wrap:wrap"><a class="btn ghost small grow" href="gizlilik/" target="_blank" rel="noopener">🔒 Gizlilik politikası</a><a class="btn ghost small grow" href="cocuklar/" target="_blank" rel="noopener">🧒 Çocuklar ve veliler için</a><a class="btn ghost small grow" href="veri-sil/" target="_blank" rel="noopener">🗑️ Verileri silme</a></div>
        ${aileHazir() ? `<div class="oy-ben">${A.st.oyuncu ? `<span class="sm">🧒 Oyuncu adın: ${oyYaz(A.st.oyuncu)}</span>` : ''}<button class="btn ghost small" data-act="oy-ac">📲 Başka telefondaki ilerlememi getir</button></div>` : ''}
      </div></div>${nav()}`;
  }

  function cloudCard() {
    if (!CL || !CL.ayarli) return `<div class="card" style="margin-top:14px"><b>☁️ Bulut hesabı</b><p class="muted sm" style="margin:6px 0 0">Sunucu henüz bağlanmadı. Bağlanınca ilerleme buluta kaydedilir, telefon değişse de kaybolmaz; lig gerçek öğrencilerle oynanır ve rapor her pazar kendiliğinden gider.</p></div>`;
    if (CL.durum === 'hata') return `<div class="card" style="margin-top:14px"><b>☁️ Bulut hesabı</b><p class="muted sm">Sunucuya şu an ulaşılamıyor. Uygulama çevrimdışı çalışmaya devam ediyor.</p></div>`;
    if (!CL.oturum) return `<div class="card" style="margin-top:14px"><b>☁️ Bulut hesabı (veli)</b><p class="muted sm" style="margin:6px 0 10px">E-posta adresinize bir giriş bağlantısı gönderelim. Şifre gerekmez.</p><div class="field"><input id="f-cloudmail" type="email" placeholder="veli@ornek.com" value="${esc((A.st.profile || {}).parentEmail || '')}"></div><button class="btn small" style="margin-top:8px" data-act="cloud-login">Giriş bağlantısı gönder</button></div>`;
    return `<div class="card" style="margin-top:14px"><b>☁️ Bulut hesabı bağlı</b><p class="muted sm" style="margin:6px 0 10px">${esc(CL.oturum.user.email)} · ${CL.sonKayit ? 'son kayıt ' + new Date(CL.sonKayit).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : 'kaydediliyor'}</p><button class="btn ghost small" data-act="cloud-logout">Çıkış yap</button></div>`;
  }
  // Veli alanı şifreli: çocuk kendi hakkındaki veli raporunu (zayıf konular, yanılgılar) görmesin diye.
  // Bu bir "çocuk kapısı"dır, kriptografik güvenlik değildir (veri zaten bu cihazda).
  const pinOzet = (tuz, pin) => { let h = 2166136261 >>> 0; const m = 'my-veli|' + tuz + '|' + pin; for (let k = 0; k < 2000; k++) for (let i = 0; i < m.length; i++) { h ^= m.charCodeAt(i) + k; h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
  function veliKapisi() {
    const V = A.st.veli, ad = esc((A.st.profile || {}).name || 'Çocuğunuz');
    const ust = `${bant('b-veli', 'Veli alanı', 'Haftalık rapor, yedek ve izinler burada. Anne-babalar için.', '<span class="bant-kupa">🔒</span>')}
      <div class="card veli-cocuk"><b>Merhaba ${ad}! 🙂</b> Burası anne-baban için. Kendi gelişimini görmek istersen <b>Ben</b> sekmesine bak.<button class="btn small" style="margin-top:10px" data-act="tab" data-v="profil">🧠 Ben sekmesine git</button></div>`;
    if (!V || !V.pin) return `${topbar()}<div class="scroll">${ust}
      <div class="card"><b>Velisi misiniz? Önce bir şifre belirleyin.</b><p class="muted sm" style="margin:6px 0 10px">Haftalık gelişim raporu, veli bilgileri ve onaylar bu şifrenin arkasında durur. 4 rakam; çocuğunuzun bilmediği bir şifre seçin.</p>
        <div class="field"><label for="f-pin1">Şifre (4 rakam)</label><input id="f-pin1" class="pin-gizli" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" data-lpignore="true"></div>
        <div class="field"><label for="f-pin2">Şifre tekrar</label><input id="f-pin2" class="pin-gizli" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" data-lpignore="true"></div>
        <button class="btn" style="margin-top:8px" data-act="veli-pin-kur">Şifreyi belirle ve gir</button></div></div>${nav()}`;
    return `${topbar()}<div class="scroll">${ust}
      <div class="card"><b>Veli şifresi</b>
        <div class="field"><input id="f-pin" class="pin-gizli" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" aria-label="Veli şifresi" placeholder="• • • •"></div>
        <button class="btn" style="margin-top:8px" data-act="veli-pin-gir">Gir</button>
        <button class="btn ghost small" style="margin-top:8px" data-act="veli-unuttum">Şifremi unuttum</button></div></div>${nav()}`;
  }
  function veliBilgiFormu(p) {
    return `<div class="card" style="margin-top:14px"><b>Bilgileri düzenle</b>
      <div class="field"><label>Çocuğun adı (uygulamada görünen)</label><input id="f-cname" value="${esc(p.name || '')}" maxlength="30"></div>
      <div class="field"><label>Velinin adı soyadı</label><input id="f-pname" value="${esc(p.parentName || '')}"></div>
      <div class="field"><label>Velinin telefonu (WhatsApp)</label><input id="f-pphone" type="tel" inputmode="tel" value="${esc(p.parentPhone || '')}" placeholder="05xx xxx xx xx"></div>
      <div class="field"><label>Velinin e-postası (isteğe bağlı)</label><input id="f-pmail" type="email" value="${esc(p.parentEmail || '')}"></div>
      <label class="check"><input type="checkbox" id="f-kvkk" ${p.kvkk ? 'checked' : ''}> Velisi olarak, bu bilgilerin yalnızca gelişim raporu göndermek amacıyla kullanılmasına onay veriyorum. (Prototipte veriler sadece bu cihazda saklanır.)</label>
      <div class="row" style="margin-top:10px"><button class="btn small" data-act="veli-kaydet">Kaydet</button><button class="btn ghost small" data-act="veli-vazgec">Vazgeç</button></div></div>`;
  }
  // Veli raporunun görsel hali: kartlar ve çubuklar. Metin hali (paylaşılan) değişmedi, altta açılır kutuda.
  // Veli: okul konusu, ön bilgi kontrolleri ve haftalık plan (24.10.2026)
  function veliPlanKart(R) {
    const ok = R.okul ? `<div class="rsat"><span class="sm"><b>🏫 Okulda ${R.okul.tatil ? 'son işlenen' : 'bu hafta'}</b> <span class="muted">(${R.okul.kaynak === 'elle' ? 'sizin seçiminiz' : 'MEB taslak yıllık planı'})</span></span> ${R.okul.sk.map(id => `<span class="tag">${esc(SKILL[id].title)} · ${E.crowns(E.eff(A.st.skills[id]))}/5 ⭐</span>`).join(' ')}</div>` : '';
    const ger = R.geride.length ? `<div class="rsat"><span class="sm"><b>📌 Okulda geçildi, uygulamada henüz çalışılmadı</b></span> ${R.geride.map(id => `<span class="tag warm">${esc(SKILL[id].title)}</span>`).join(' ')}</div>` : '';
    const tem = R.temelL.length ? `<div class="rsat"><span class="sm"><b>🧱 Ön bilgi kontrolleri</b> <span class="muted">(zorlandığı konunun temeli 2 soruyla yoklanır)</span></span><ul class="rmis">${R.temelL.slice(0, 3).map(t => `<li>${t.sonuc === 'eksik' ? `«${esc(SKILL[t.sk].title)}» → temeli «${esc(SKILL[t.pre].title)}» <b>eksik görünüyor</b>${t.simdi >= 0.5 ? ' (sonra toparlandı ✓)' : ''}` : `«${esc(SKILL[t.sk].title)}» → temeli «${esc(SKILL[t.pre].title)}» <b>sağlam</b>`}</li>`).join('')}</ul></div>` : '';
    const pl = `<div class="rsat"><span class="sm"><b>📋 Bu haftanın planı</b> <span class="muted">(${R.plan.liste.filter(h => h.tamam).length}/${R.plan.liste.length} tamam)</span></span><ul class="rmis">${R.plan.liste.map(h => { const [ic, t] = PLAN_YAZI[h.tip](h); return `<li>${h.tamam ? '✅' : ic} ${esc(t)} <span class="muted">${h.v}/${h.hedef}</span></li>`; }).join('')}</ul></div>`;
    return `<div class="card rkart"><h3>🎯 Kişisel plan</h3>${ok}${ger}${tem}${pl}</div>`;
  }
  function veliGorsel(R) {
    const fp = R.fp, yz = x => Math.round(x * 100), GUN = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
    const enCok = Math.max(10, ...R.gunluk.map(g => g.dk));
    const gunler = `<div class="rgun">${R.gunluk.map(g => `<div><div class="rgun-c"><i style="height:${g.dk ? Math.max(6, Math.round(100 * g.dk / enCok)) : 0}%"></i></div><b>${g.dk || ''}</b><small>${GUN[new Date(g.at).getDay()]}</small></div>`).join('')}</div><div class="muted sm">Günlük çalışma (dakika). Günde 10–15 dakika yeterli.</div>`;
    const tema = R.temalar.filter(t => t.n).map(t => `<div class="row rbar"><div class="rbar-ad sm"><b>${t.ikon} ${esc(t.ad)}</b><small class="muted">${t.n}/${t.top} konu</small></div><div class="bar grow"><i style="width:${yz(t.m)}%;background:var(--${t.renk})"></i></div><div class="sm rbar-y">%${yz(t.m)}</div></div>`).join('') || '<div class="muted sm">Henüz çalışılan tema yok.</div>';
    const chip = (arr, cls) => arr.map(x => `<span class="tag ${cls}">${esc(x.title || x.t)}</span>`).join(' ');
    const konular = (fp.strong.length || fp.weak.length) ? `${fp.strong.length ? `<div class="rsat"><span class="sm"><b>💪 Güçlü</b></span> ${chip(fp.strong, 'ok')}</div>` : ''}${fp.weak.length ? `<div class="rsat"><span class="sm"><b>🎯 Destek gereken</b></span> ${chip(fp.weak, 'warm')}</div>` : ''}` : '<div class="muted sm">Güçlü/zayıf konu için bir konuda en az 4 cevap gerekir.</div>';
    const K = fp.kanit, kanit = K && K.n >= 5 ? `<div class="kanitbar"><i class="k1" style="width:${K.ilk * 100}%"></i><i class="k2" style="width:${K.ipucu * 100}%"></i><i class="k3" style="width:${K.cozum * 100}%"></i></div><div class="kanitlej sm"><span><b class="k1"></b>İlk denemede %${yz(K.ilk)}</span><span><b class="k2"></b>İpucuyla %${yz(K.ipucu)}</span><span><b class="k3"></b>Çözüm gösterildi %${yz(K.cozum)}</span><span>(${K.n} cevap)</span></div>` : '<div class="muted sm">En az 5 cevaptan sonra görünür.</div>';
    const pr = fp.problem, prob = pr.sayi >= 2 ? `<div class="card rkart"><h3>🧩 Problem çözme <span class="muted sm">(${pr.sayi} problem)</span></h3>${pr.asamalar.filter(a => a.n).map(a => `<div class="row rbar"><div class="rbar-ad sm"><b>${a.ad}</b></div><div class="bar grow"><i style="width:${yz(a.acc)}%"></i></div><div class="sm rbar-y">%${yz(a.acc)} <small class="muted">${a.ok}/${a.n}</small></div></div>`).join('')}${pr.bagimsiz ? `<div class="row rbar"><div class="rbar-ad sm"><b>🎯 Tek başına</b></div><div class="bar grow"><i style="width:${yz(pr.bagimsiz.acc)}%;background:var(--ok)"></i></div><div class="sm rbar-y">%${yz(pr.bagimsiz.acc)} <small class="muted">${pr.bagimsiz.ok}/${pr.bagimsiz.n}</small></div></div>` : ''}${R.probIcgoru ? `<div class="ricgoru">💡 ${esc(R.probIcgoru)}</div>` : ''}</div>` : '';
    const misSat = (arr, ic, bas) => arr.length ? `<div class="rsat"><span class="sm"><b>${ic} ${bas}</b></span><ul class="rmis">${arr.map(m => `<li>${esc(m.t)}</li>`).join('')}</ul></div>` : '';
    const mis = misSat(R.act, '🧩', 'Üzerinde çalışılıyor (farklı sorularda tekrarladı)') + misSat(R.olasi, '🔎', 'Olası güçlük (bir kez görüldü, izleniyor)') + misSat(R.fixed, '🌟', 'Düzeltti');
    return `<div class="card rkart"><h3>📅 Bu hafta</h3>${gunler}</div>
      <div class="card rkart"><h3>📚 Konulara göre ustalık</h3>${tema}${konular}</div>
      <div class="card rkart"><h3>🧾 Cevaplar nasıl geldi?</h3>${kanit}</div>
      ${prob}
      ${veliPlanKart(R)}
      ${mis ? `<div class="card rkart"><h3>🧠 Kavram yanılgıları</h3>${mis}</div>` : ''}
      <div class="card rkart roneri"><h3>👨‍👩‍👧 Bu hafta için öneri</h3><p style="margin:4px 0 0">${esc(R.tip)}</p>${fp.bestFormat ? `<p class="muted sm" style="margin:8px 0 0">En iyi öğrendiği anlatım: <b>${FORMATS[fp.bestFormat].name}</b> · Çalışma tarzı: <b>${fp.pace}</b></p>` : ''}</div>`;
  }
  /* ---------------- Hatırlatma bildirimleri (Web Push, 20.10.2026) ----------------
     Veli açar (şifreli Veli alanı). O gün hiç ders yapılmadıysa günde en fazla 2 bildirim: okul sonrası + yatmadan önce,
     20.30'dan sonra asla (CLAUDE.md §2). Sunucuda yalnız bildirim adresi, saatler, son ders günü ve seri sayısı durur; isim yok. */
  const BIL_SAAT1 = ['15:30', '16:30', '17:30', '18:30'], BIL_SAAT2 = ['19:00', '19:30', '20:00', '20:30'];
  const bilDestek = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const bil = () => A.st.bildirim || (A.st.bildirim = { acik: false, saat1: '17:30', saat2: '20:00', abone: null });
  const dkS = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
  const rpc = (fn, args) => fetch(MY_CONFIG.supabaseUrl + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: MY_CONFIG.anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) })
    .then(r => r.ok ? r.text().then(t => t ? JSON.parse(t) : null) : Promise.reject(new Error('sunucu ' + r.status)));
  /* ---------------- Aile kodu ile bulut yedeği (25.10.2026) ----------------
     E-posta/şifre yok. Veli onay verir, cihaz tahmin edilemez 16 karakterlik bir kod üretir; sunucu yalnız kodun özetini saklar.
     Yeni telefonda kod girilince ilerleme geri gelir. Veli adı, telefon, e-posta, veli şifresi ve bildirim adresi buluta GİTMEZ.
     Eşitleme: her kayıttan 4 sn sonra gönderilir; açılışta ve uygulamaya dönülünce başka cihazın daha yeni kaydı var mı bakılır.
     İki cihaz arada ayrı ayrı ilerlediyse (çakışma) toplam XP'si fazla olan tutulur (tek çocuk için nadir durum). */
  const AILE_RIZA = 'aile-yedek-v1', AILE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // karışan harfler yok: I L O 0 1
  const aileAyarli = () => !!(window.MY_CONFIG && MY_CONFIG.supabaseUrl && MY_CONFIG.anonKey);
  // Sunucuda yedek fonksiyonları kurulu mu? (yan etkisi olmayan çağrı: geçersiz kodla kaydet → {hata:'kod'}). Kurulu değilse kart görünmez.
  let aileSunucu = null;
  const aileSunucuBak = () => aileAyarli() ? rpc('aile_yedek_kaydet', { p_kod: 'x', p_durum: {}, p_surum: 0, p_onceki: 0, p_riza: 'yoklama', p_zorla: false }).then(() => { const ilk = aileSunucu !== true; aileSunucu = true; if (ilk && A.view !== 'lesson') render(); }, () => { aileSunucu = false; }) : Promise.resolve();
  const aileHazir = () => aileAyarli() && (aileSunucu === true || !!(A.st.aile && A.st.aile.kod));
  const aileKodUret = () => { let k = ''; while (k.length < 16) { const b = new Uint8Array(32); crypto.getRandomValues(b); for (const x of b) if (x < 248 && k.length < 16) k += AILE_ABC[x % 31]; } return k; };
  const aileKodYaz = (k) => (k || '').match(/.{1,4}/g).join('-');
  const aileKodTemiz = (k) => String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  const aileKodGecerli = (k) => /^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{16}$/.test(k);
  // Buluta giden kopya: veliye ait iletişim ve güvenlik bilgileri çıkarılır
  const aileTemiz = (st) => { const c = JSON.parse(JSON.stringify(st)); delete c.veli; delete c.bildirim; delete c.aile; delete c.pilot; delete c.eposta; delete c.testLig; delete c.sinif;
    if (c.profile) { delete c.profile.parentName; delete c.profile.parentPhone; delete c.profile.parentEmail; delete c.profile.kvkk; } return c; };
  /* Buluttan gelen durum güvenilmez veridir (güvenlik denetimi 16.11.2026): şekli E.fresh() kalıbına uydurulur.
     Kalıpta sayı olan alan sayıya çevrilir (sayı değilse varsayılan), nesne beklenen yere nesne olmayan gelmez,
     __proto__/constructor anahtarları atılır. Böylece xp/streak/gems gibi alanlarla sayfaya HTML sızdırılamaz. */
  const KOTU_ANAHTAR = new Set(['__proto__', 'constructor', 'prototype']);
  const kalibaUydur = (v, t, derin) => {
    if (typeof t === 'number') { const n = Number(v); return Number.isFinite(n) ? n : t; }
    if (typeof t === 'boolean') return typeof v === 'boolean' ? v : t;
    if (t && typeof t === 'object') {
      if (!v || typeof v !== 'object' || Array.isArray(v) !== Array.isArray(t)) return JSON.parse(JSON.stringify(t));
      if (Array.isArray(t) || derin > 4) return v;
      const o = JSON.parse(JSON.stringify(t)); for (const k of Object.keys(v)) { if (KOTU_ANAHTAR.has(k)) continue; o[k] = Object.prototype.hasOwnProperty.call(t, k) ? kalibaUydur(v[k], t[k], derin + 1) : v[k]; } return o;
    }
    return v;
  };
  const durumTemizle = (d) => { const f = E.fresh(); if (!d || typeof d !== 'object' || Array.isArray(d)) return f;
    const o = kalibaUydur(d, f, 0);
    if (o.profile && typeof o.profile === 'object' && !Array.isArray(o.profile)) { const pr = {}; for (const k of Object.keys(o.profile)) if (!KOTU_ANAHTAR.has(k)) pr[k] = o.profile[k]; pr.name = String(pr.name == null ? '' : pr.name).slice(0, 40); o.profile = pr; }
    else o.profile = null;
    return o; };
  const aileOzet = (dd) => { const d = durumTemizle(dd); return ({ ad: (d.profile || {}).name || '—', xp: d.xp || 0, konu: SKILLS.filter(s => d.skills && d.skills[s.id] && d.skills[s.id].n > 0).length, seri: d.streak || 0 }); };
  let aileZaman = null, aileGidiyor = false;
  const aileZamanla = () => { clearTimeout(aileZaman); aileZaman = setTimeout(() => aileGonder().catch(() => { }), 4000); };
  // Yereli buluttan gelenle değiştir: bu cihaza ait veli bilgileri, şifre, bildirim ve aile kodu korunur
  function aileYukle(uzak, kod, surum) {
    const yerel = A.st, p = yerel.profile || {};
    uzak = durumTemizle(uzak);
    A.st = Object.assign(E.fresh(), uzak);
    A.st.profile = Object.assign({}, uzak.profile || {}, { parentName: p.parentName, parentPhone: p.parentPhone, parentEmail: p.parentEmail, kvkk: p.kvkk });
    if (yerel.veli) A.st.veli = yerel.veli; if (yerel.bildirim) A.st.bildirim = yerel.bildirim; if (yerel.pilot) A.st.pilot = yerel.pilot; else delete A.st.pilot; if (yerel.eposta) A.st.eposta = yerel.eposta; else delete A.st.eposta; if (yerel.testLig) A.st.testLig = yerel.testLig; else delete A.st.testLig; if (yerel.sinif) A.st.sinif = yerel.sinif; else delete A.st.sinif;
    A.st.aile = { kod, onay: (yerel.aile && yerel.aile.onay) || Date.now(), surum, son: Date.now(), kirli: false };
    E.save(A.st);
  }
  async function aileGonder(zorla) {
    const a = A.st.aile; if (!a || !a.kod || !aileHazir() || aileGidiyor) return;
    if (!a.kirli && !zorla) return;
    aileGidiyor = true; a.kirli = false; const surum = Math.max(A.st.savedAt || Date.now(), (a.surum || 0) + 1);  // sürüm hep bilinen bulut sürümünden büyük: zorla yazınca diğer cihaz çakışmayı görsün
    try {
      const r = await rpc('aile_yedek_kaydet', { p_kod: a.kod, p_durum: aileTemiz(A.st), p_surum: surum, p_onceki: a.surum || 0, p_riza: AILE_RIZA, p_zorla: !!zorla });
      if (r && r.ok) { a.surum = r.surum; a.son = Date.now(); a.hata = null; E.save(A.st); }
      else if (r && r.cakisma) await aileCakisma();
      else { a.kirli = true; a.hata = (r && r.hata) || 'bilinmiyor'; E.save(A.st); }
    } catch (e) { a.kirli = true; a.hata = 'ag'; E.save(A.st); }
    finally { aileGidiyor = false; }
  }
  // Başka cihaz arada kaydetti: toplam XP'si fazla olan tutulur
  async function aileCakisma() {
    const a = A.st.aile, r = await rpc('aile_yedek_getir', { p_kod: a.kod, p_ozet: false });
    if (!r || !r.ok) return;
    if ((r.durum.xp || 0) > (A.st.xp || 0)) { aileYukle(r.durum, a.kod, r.surum); if (A.view !== 'lesson') render(); toast('☁️ Diğer cihazdaki daha ileri ilerlemen yüklendi.'); }
    else { a.surum = r.surum; a.kirli = true; aileGidiyor = false; await aileGonder(true); }
  }
  // Açılışta ve geri dönünce: başka cihaz daha yeni bir kayıt yaptı mı?
  async function aileKontrol() {
    const a = A.st.aile; if (!a || !a.kod || !aileHazir() || A.view === 'lesson') return;
    try {
      const r = await rpc('aile_yedek_getir', { p_kod: a.kod, p_ozet: true });
      if (!r || !r.ok) { if (r && r.hata === 'yok') { a.hata = 'yok'; E.save(A.st); } return; }
      if (r.surum > (a.surum || 0)) { if (a.kirli) return aileCakisma(); const t = await rpc('aile_yedek_getir', { p_kod: a.kod, p_ozet: false }); if (t && t.ok) { aileYukle(t.durum, a.kod, t.surum); render(); toast('☁️ Diğer cihazdaki ilerlemen yüklendi.'); } }
      else if (a.kirli) aileGonder();
    } catch (e) { }
  }
  async function aileAc(sessiz) {
    if (!aileHazir()) return sessiz ? null : toast('Sunucu bağlantısı yok. İnternetini kontrol et.');
    const kod = aileKodUret(); A.st.aile = { kod, onay: Date.now(), surum: 0, kirli: true }; save();
    await aileGonder(true); if (sessiz) { if (A.tab === 'veli' && A.view !== 'lesson') render(); return; } render();
    if (A.st.aile && A.st.aile.son) toast('☁️ Yedek açıldı. Aile kodunu güvenli bir yere kaydedin.'); else toast('Yedek kaydedilemedi, internet gelince tekrar denenecek.');
  }
  // Kodla geri yükleme: önce özet gösterilir, onaylanınca yüklenir
  async function aileKodBul(ham) {
    const kod = aileKodTemiz(ham);
    if (!aileKodGecerli(kod)) { toast('Aile kodu 16 karakter olmalı (ör. ABCD-EFGH-JKMN-PQRS).'); return null; }
    if (!aileHazir()) { toast('Sunucu bağlantısı yok.'); return null; }
    try { const r = await rpc('aile_yedek_getir', { p_kod: kod, p_ozet: false });
      if (r && r.ok) return { kod, surum: r.surum, durum: r.durum };
      toast(r && r.hata === 'cok_deneme' ? 'Bugün çok fazla deneme yapıldı. Yarın tekrar deneyin.' : 'Bu koda ait bir yedek bulunamadı. Kodu kontrol edin.'); }
    catch (e) { toast('Sunucuya ulaşılamadı. İnternetini kontrol et.'); }
    return null;
  }
  const aileBulunanKart = (b, iptal) => { const o = aileOzet(b.durum); return `<div class="card aile-bulunan"><b>☁️ Yedek bulundu</b><div class="aile-ozet"><span>👤 ${esc(o.ad)}</span><span>⚡ ${esc(o.xp)} XP</span><span>📚 ${esc(o.konu)} konu</span><span>🔥 ${esc(o.seri)} gün</span></div><p class="muted sm" style="margin:6px 0 10px">Bu ilerleme bu telefona yüklenecek${A.st.profile && (A.st.xp || 0) > 0 ? `; bu telefondaki ilerlemenin (⚡ ${A.st.xp} XP) yerini alacak` : ''}.</p><button class="btn" data-act="aile-yukle">Evet, yükle</button><button class="btn ghost small" data-act="${iptal}" style="margin-top:6px">Vazgeç</button></div>`; };
  /* ---------------- Pilot çalışma: isimsiz kullanım kaydı (03.11.2026) ----------------
     Yalnız veli, şifreli Veli alanında onay verirse açılır (sunucu/supabase/pilot.sql). Bu telefona rastgele 22 karakterlik bir
     numara verilir; ad, telefon, e-posta, aile kodu, oyuncu adı ya da yazılan metin GİTMEZ. Olaylar cihazda sıraya alınır,
     ders bitince ve 30 sn'de bir toplu gönderilir; internet yoksa bekler. Pilottan ayrılınca sunucudaki kayıtlar silinir. */
  const PILOT_RIZA = 'pilot-v1', PILOT_KUYRUK = 'my_pilot_kuyruk';
  let pilotSunucu = null, pilotGidiyor = false, pilotZaman = null, pilotIlkMis = null, pilotSonAcilis = 0;
  const pilotAcik = () => !!(A.st && A.st.pilot && A.st.pilot.acik && A.st.pilot.cihaz);
  const pilotSunucuBak = () => aileAyarli() ? rpc('pilot_kaydet', { p_cihaz: 'x', p_olaylar: [] }).then(r => { const once = pilotSunucu; pilotSunucu = !!(r && r.hata === 'cihaz'); if (once !== pilotSunucu && A.tab === 'veli' && A.view !== 'lesson') render(); }, () => { pilotSunucu = false; }) : Promise.resolve();
  const pilotCihazUret = () => { const b = new Uint8Array(16); crypto.getRandomValues(b); return btoa(String.fromCharCode.apply(null, b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  // Kuyruk her çocuk için ayrı (aynı telefonda kardeşler, 04.11.2026)
  const pilotKuyrukAnahtar = () => { const id = E.profilId(); return id === '0' ? PILOT_KUYRUK : PILOT_KUYRUK + ':' + id; };
  const pilotKuyruk = (an = pilotKuyrukAnahtar()) => { try { const k = JSON.parse(localStorage.getItem(an) || '[]'); return Array.isArray(k) ? k : []; } catch (e) { return []; } };
  const pilotKuyrukYaz = (k, an = pilotKuyrukAnahtar()) => { try { localStorage.setItem(an, JSON.stringify(k.slice(-2000))); } catch (e) { } };
  // Soru kalıbının kısa özeti (sayılar atılmış metin): hangi soru türünde zorlanıldığını görmek için, metnin kendisi gitmez
  const pilotKalip = (q) => { const t = E.kalipAnahtari(q); let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, '0'); };
  function pilot(tur, veri) {
    istatOlay(tur, veri);
    if (!pilotAcik()) return;
    const k = pilotKuyruk(); k.push({ tur, veri: veri || {}, z: Date.now() }); pilotKuyrukYaz(k);
    clearTimeout(pilotZaman); pilotZaman = setTimeout(() => pilotGonder(), ['ders_bitti', 'ders_birak', 'test'].includes(tur) ? 1500 : 30000);
  }
  async function pilotGonder() {
    if (!pilotAcik() || pilotGidiyor || !aileAyarli()) return;
    const an = pilotKuyrukAnahtar(), st0 = A.st, p = st0.pilot; let k = pilotKuyruk(an); if (!k.length) return;
    pilotGidiyor = true; let yeniden = false;
    try {
      while (k.length && p.acik) {
        const parca = k.slice(0, 100);
        const r = await rpc('pilot_kaydet', { p_cihaz: p.cihaz, p_olaylar: parca });
        if (r && r.hata === 'katilim_yok' && !yeniden) { yeniden = true; await rpc('pilot_katil', { p_cihaz: p.cihaz, p_riza: PILOT_RIZA, p_grup: p.grup || null }); continue; }
        if (!r || !r.ok) { p.hata = (r && r.hata) || 'bilinmiyor'; break; }
        k = pilotKuyruk(an).slice(parca.length); pilotKuyrukYaz(k, an); p.gonderilen = (p.gonderilen || 0) + (r.alindi || 0); p.son = Date.now(); p.hata = null;
      }
    } catch (e) { p.hata = 'ag'; }
    finally { pilotGidiyor = false; if (A.st === st0) E.save(A.st); }
  }
  const pilotAcilis = () => { if (pilotAcik() && Date.now() - pilotSonAcilis > 30 * 60000) { pilotSonAcilis = Date.now(); pilot('acilis', { surum: PILOT_RIZA }); } };
  // Cevaplar motorun kendi kaydından alınır (ikinci şanstaki ilk yanılgı da: yanilgiNotu)
  const pilotKayit0 = E.record, pilotYanilgi0 = E.yanilgiNotu;
  E.yanilgiNotu = (st, q, mis) => { pilotIlkMis = mis || pilotIlkMis; return pilotYanilgi0(st, q, mis); };
  E.record = (st, ses, q, res, ms, hinted, kanit) => {
    const n0 = ses.answered.length, g = pilotKayit0(st, ses, q, res, ms, hinted, kanit);
    if (pilotAcik() || istatAcik()) { const a = ses.answered.length > n0 ? ses.answered[ses.answered.length - 1] : null;
      const veri = { mod: ses.mode, beceri: q.skill, sev: q.level, tur: q.type || 'mc', hata: q.hata, asama: q.atolye ? q.atolye.asama : undefined,
        ok: !!res.ok, kanit: a ? a.kanit : 'tahmin', mis: res.mis || pilotIlkMis || undefined, ms: Math.min(600000, Math.round((ms || 0) / 100) * 100), telafi: q.rescue ? 1 : undefined, kalip: pilotKalip(q) };
      istatCevap(veri, q); if (pilotAcik()) pilot('cevap', veri); }
    pilotIlkMis = null; return g;
  };
  /* İsimsiz soru istatistiği (06.11.2026, proje sahibinin isteği: pilot şart olmadan herkes için; sunucu/supabase/istatistik.sql).
     Telefon cevapları kalıp kalıp TOPLAR (kaç cevap, kaçı ilk denemede doğru, toplam süre, süre dağılımı, yanılgı sayıları)
     ve yalnız toplamları gönderir; cihaz numarası, ad, zaman damgası, cevap sırası gitmez. Kardeşler aynı kovayı kullanır
     (zaten kimse ayırt edilmez). Ayarlar → "Uygulamayı geliştirmemize yardım et" ile kapanır (A.st.settings.istat === false). */
  const ISTAT = 'my_istat';
  let istatGidiyor = false, istatZaman = null;
  const istatAcik = () => !!(A.st && A.st.profile && A.st.settings && A.st.settings.istat !== false);
  const istatOku = () => { try { const v = JSON.parse(localStorage.getItem(ISTAT) || '{}'); return { soru: v.soru || {}, ders: v.ders || {} }; } catch (e) { return { soru: {}, ders: {} }; } };
  const istatYaz = (v) => { try { localStorage.setItem(ISTAT, JSON.stringify(v)); } catch (e) { } };
  const istatPlanla = (sn) => { clearTimeout(istatZaman); istatZaman = setTimeout(() => istatGonder(), sn * 1000); };
  function istatCevap(v, q) {
    if (!istatAcik() || !v.beceri || !v.sev || v.kanit === 'tahmin') return;
    const b = istatOku(), an = [v.mod, v.beceri, v.sev, v.tur, v.kalip].join('|');
    const s = b.soru[an] || (b.soru[an] = { mod: v.mod, beceri: v.beceri, sev: v.sev, tur: v.tur, kalip: v.kalip, metin: E.kalipAnahtari(q).slice(0, 300), n: 0, ilk: 0, ipucu: 0, cozum: 0, ms: 0, kova: [0, 0, 0, 0, 0], mis: {} });
    if (s.n >= 300) return;
    s.n++; if (v.kanit === 'ilk') s.ilk++; else if (v.kanit === 'ipucu') s.ipucu++; else if (v.kanit === 'cozum') s.cozum++;
    s.ms += v.ms; s.kova[v.ms < 10000 ? 0 : v.ms < 30000 ? 1 : v.ms < 60000 ? 2 : v.ms < 120000 ? 3 : 4]++;
    if (v.mis && /^[a-z_]{2,40}$/.test(v.mis)) s.mis[v.mis] = (s.mis[v.mis] || 0) + 1;
    istatYaz(b); istatPlanla(60);
  }
  function istatOlay(tur, v) {
    if (!istatAcik() || !['ders_basla', 'ders_bitti', 'ders_birak'].includes(tur) || !v || !v.mod) return;
    const b = istatOku(), bec = v.beceri || '-', an = v.mod + '|' + bec;
    const d = b.ders[an] || (b.ders[an] = { mod: v.mod, beceri: bec, basla: 0, bitti: 0, birak: 0, bs: {} });
    if (tur === 'ders_basla') d.basla++; else if (tur === 'ders_bitti') d.bitti++;
    else { d.birak++; const no = String(Math.min(99, (v.n || 0) + 1)); d.bs[no] = (d.bs[no] || 0) + 1; }
    istatYaz(b); istatPlanla(tur === 'ders_basla' ? 60 : 3);
  }
  async function istatGonder() {
    if (istatGidiyor || !aileAyarli()) return;
    const b = istatOku(), soru = Object.values(b.soru), ders = Object.values(b.ders);
    if (!soru.length && !ders.length) return;
    if (!istatAcik()) { istatYaz({ soru: {}, ders: {} }); return; }
    istatGidiyor = true; istatYaz({ soru: {}, ders: {} });
    const geriKoy = (sx, dx) => { const y = istatOku();
      sx.forEach(s => { const an = [s.mod, s.beceri, s.sev, s.tur, s.kalip].join('|'), o = y.soru[an];
        if (!o) { y.soru[an] = s; return; } ['n', 'ilk', 'ipucu', 'cozum', 'ms'].forEach(k => o[k] += s[k]); s.kova.forEach((x, i) => o.kova[i] += x); Object.entries(s.mis).forEach(([k, x]) => o.mis[k] = (o.mis[k] || 0) + x); });
      dx.forEach(d => { const an = d.mod + '|' + d.beceri, o = y.ders[an];
        if (!o) { y.ders[an] = d; return; } ['basla', 'bitti', 'birak'].forEach(k => o[k] += d[k]); Object.entries(d.bs).forEach(([k, x]) => o.bs[k] = (o.bs[k] || 0) + x); });
      istatYaz(y); };
    try {
      for (let i = 0; i < Math.max(soru.length, 1); i += 200) {
        const sx = soru.slice(i, i + 200), dx = i === 0 ? ders.slice(0, 50) : [];
        let r = null; try { r = await rpc('istatistik_kaydet', { p: { soru: sx, ders: dx } }); } catch (e) { }
        if (!r || !r.ok) { geriKoy(soru.slice(i), i === 0 ? ders : []); return; }
      }
      if (ders.length > 50) geriKoy([], ders.slice(50));
    } finally { istatGidiyor = false; }
  }
  /* İsimsiz kullanıcı sayacı (09.11.2026, proje sahibi: "kaç kişi sistemi kullanıyor bilelim").
     IP ya da cihaz numarası SAKLANMADAN sayar: telefon kendi içinde "bugün / bu hafta / bu ay sayıldım mı" bilgisini tutar
     (localStorage my_ziyaret) ve günün ilk açılışında yalnız evet/hayır bayrakları gönderir. Sunucu sadece sayıları artırır;
     bir sayının hangi telefondan geldiği bilinemez. Telefonun ilk açılış günü telefonda kalır, sunucuya yalnız
     "kaç gün sonra geri geldi" kovası gider (geri gelme oranı için). Ayarlar'daki istatistik düğmesi kapalıysa gönderilmez. */
  const ZIYARET = 'my_ziyaret';
  let ziyaretGidiyor = false;
  const yerelGun = (t) => { const d = t || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  async function ziyaretSay() {
    if (ziyaretGidiyor || !aileAyarli()) return;
    if (A.st && A.st.settings && A.st.settings.istat === false) return;
    let z = {}; try { z = JSON.parse(localStorage.getItem(ZIYARET) || '{}') || {}; } catch (e) { }
    const now = new Date(), gun = yerelGun(now);
    if (z.gun === gun) return;
    const pzt = new Date(now); pzt.setDate(now.getDate() - ((now.getDay() + 6) % 7)); const hafta = yerelGun(pzt), ay = gun.slice(0, 7);
    const kur = z.kurulum || gun, fark = Math.round((new Date(gun) - new Date(kur)) / 864e5);
    const v = { gun: 1, hafta: z.hafta === hafta ? 0 : 1, ay: z.ay === ay ? 0 : 1, yeni: z.kurulum ? 0 : 1,
      donus: !z.kurulum ? '' : fark <= 1 ? 'd1' : fark <= 7 ? 'd2_7' : fark <= 30 ? 'd8_30' : 'd31',
      kayitli: A.st && A.st.profile ? 1 : 0 };
    ziyaretGidiyor = true;
    try { const r = await rpc('istatistik_kaydet', { p: { ziyaret: v } });
      if (r && r.ok) { try { localStorage.setItem(ZIYARET, JSON.stringify({ gun, hafta, ay, kurulum: kur })); } catch (e) { } }
    } catch (e) { } finally { ziyaretGidiyor = false; }
  }
  const pilotDers = (tur) => { const s = A.ses; if (!s) return; pilot(tur, { mod: s.mode, beceri: s.skill || undefined, n: s.answered.length, ilk: s.answered.filter(a => a.kanit === 'ilk').length, sure: Math.round((Date.now() - s.start) / 1000) }); };
  function pilotKart() {
    if (!pilotAcik() && pilotSunucu !== true) return '';
    const p = A.st.pilot;
    if (pilotAcik()) { const bekleyen = pilotKuyruk().length;
      return `<div class="card aile-kart"><b>🔬 Geliştirme katkısı açık</b>${p.grup ? ` <span class="muted sm">· grup ${esc(p.grup)}</span>` : ''}
      <p class="muted sm" style="margin:6px 0 6px">Çocuğunuzun uygulamayı nasıl kullandığı isimsiz olarak kaydediliyor. Katkınız için teşekkürler!</p>
      <p class="sm muted" style="margin:0 0 8px">Gönderilen kayıt: <b>${p.gonderilen || 0}</b>${bekleyen ? ` · gönderilmeyi bekleyen: ${bekleyen}` : ''}${p.hata ? ' · ⏳ internet gelince gönderilecek' : ''}</p>
      ${olcmeBolum()}
      <button class="btn ghost small" data-act="pilot-ayril" style="margin-top:10px">Kaydı durdur ve sil</button></div>`; }
    return '';
  }
  // Ön test / son test: aynı 10 konudan iki paralel form; son test, başlangıç testinden en az OLCME_ARA_GUN gün sonra açılır
  const OLCME_ARA_GUN = 14;
  function olcmeBolum() {
    const o = A.st.olcme || {}, tarih = (t) => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }), n = E.OLCME_PLAN.length;
    const satir = (ad, r) => `<div class="olcme-satir"><span>${ad}</span><b>${r.dogru}/${r.n}</b><span class="muted sm">${tarih(r.at)}</span></div>`;
    let ic = '';
    if (!o.on) ic = `<p class="sm muted" style="margin:4px 0 8px">Pilotun başında bir kez: ${n} soruluk kısa bir test (yaklaşık 10 dakika). Telefonu çocuğunuza verin; ipucu yoktur, yanlış yapmak sorun değildir.</p><button class="btn small" data-act="olcme" data-v="on">📝 Başlangıç testini başlat</button>`;
    else {
      ic = satir('Başlangıç testi', o.on);
      if (o.son) { const fark = o.son.dogru - o.on.dogru; ic += satir('Bitiş testi', o.son) + `<p class="sm" style="margin:6px 0 0">${fark > 0 ? `📈 ${fark} soru daha fazla doğru.` : fark === 0 ? 'Doğru sayısı aynı kaldı.' : `Bitiş testinde ${-fark} soru daha az doğru; tek bir test günlük duruma bağlı olabilir.`}</p>`; }
      else { const kalan = Math.ceil(OLCME_ARA_GUN - (Date.now() - o.on.at) / 86400000);
        ic += kalan > 0 ? `<p class="sm muted" style="margin:6px 0 0">Bitiş testi ${kalan} gün sonra açılır (pilotun sonunda, aynı konulardan yeni sayılarla).</p>` : `<button class="btn small" data-act="olcme" data-v="son" style="margin-top:8px">📝 Bitiş testini başlat</button>`; }
    }
    return `<div class="olcme-kutu"><b class="sm">📝 Başlangıç ve bitiş testi</b>${ic}</div>`;
  }
  async function pilotKatil(grup) {
    const cihaz = (A.st.pilot && A.st.pilot.cihaz) || pilotCihazUret();
    try { const r = await rpc('pilot_katil', { p_cihaz: cihaz, p_riza: PILOT_RIZA, p_grup: grup || null });
      if (!r || !r.ok) { toast(r && r.hata === 'grup' ? 'Grup kodu en fazla 12 harf ya da rakam olabilir.' : 'Katılım kaydedilemedi, biraz sonra tekrar deneyin.'); return false; }
      A.st.pilot = { acik: true, karar: 'evet', cihaz, grup: (grup || '').toUpperCase().replace(/[^A-Z0-9-]/g, '') || null, onay: { surum: PILOT_RIZA, at: Date.now() }, gonderilen: 0 }; pilotKuyrukYaz([]); save(); pilotSonAcilis = 0; pilotAcilis(); render(); toast('💙 Teşekkürler!'); return true;
    } catch (e) { toast('İnternete bağlanılamadı, biraz sonra tekrar deneyin.'); return false; }
  }
  /* Aynı telefonda kardeşler (04.11.2026, §3.8): «Kim oynuyor?» seçicisi. Her çocuğun ilerlemesi, veli raporu, yedeği ve pilot
     kaydı ayrıdır; yalnız veli şifresi yeni kardeşe kopyalanır (veli tek). Birden çok çocuk varsa uygulama açılınca seçici gelir. */
  const SEC_RENK = ['#5B4BFF', '#FF8A00', '#12B76A', '#E0457B', '#0BA5EC', '#8E5CF7'];
  function secListe() { const p = E.profiller(); return p.liste.map((id, i) => { const s = id === p.aktif ? A.st : E.profilOku(id); return { id, i, s, aktif: id === p.aktif }; }).filter(o => o.s && o.s.profile || o.aktif); }
  const rumuzNorm = (t) => String(t || '').normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR');
  const rumuzBul = (ad) => { const n = rumuzNorm(ad); return n ? (secListe().find(o => o.s && o.s.profile && rumuzNorm(o.s.profile.name) === n) || null) : null; };
  function viewSecici() {
    const L = secListe().filter(o => o.s && o.s.profile);
    return `<div class="onb secici"><div class="center" style="margin-top:10px">${mascot('happy', 100)}</div><h2 class="center" style="margin:6px 0 4px">Kim oynuyor?</h2>
      <p class="muted center sm" style="margin:0 0 12px">Her oyuncunun ilerlemesi ayrı tutulur.</p>
      <div class="sec-liste">${L.map(o => `<button class="card sec-kart ${o.aktif ? 'on' : ''}" data-act="oyuncu-sec" data-v="${o.id}"><span class="sec-av" style="background:${SEC_RENK[o.i % SEC_RENK.length]}">${esc([...(o.s.profile.name || '?').normalize('NFC').trim()][0].toLocaleUpperCase('tr-TR'))}</span><span class="grow"><b>${esc(o.s.profile.name || 'Oyuncu')}</b><br><span class="muted sm">⚡ ${o.s.xp || 0} XP · 🔥 ${o.s.streak || 0} gün</span></span>${o.aktif ? '<span class="sm muted">şimdiki</span>' : ''}</button>`).join('')}</div>
      <button class="btn ghost" data-act="oyuncu-ekle" style="margin-top:6px">➕ Kardeş ekle</button>
      <div class="card sec-yeni"><b class="sm">Listede yok musun? Rumuzunu yaz</b>
        <div class="row" style="margin-top:8px;gap:8px"><input id="f-sec-ad" class="grow" maxlength="20" autocomplete="off" placeholder="Örn: Kaplan Ela"><button class="btn small" data-act="sec-gir" style="width:auto">Gir</button></div>
        <p class="muted sm" style="margin:6px 0 0">Her rumuzun ilerlemesi ayrı tutulur. Aynı rumuzu yazan, kaldığı yerden devam eder.</p></div>
      ${L.length < 2 && A.st.profile && !A.seciciAcilis ? `<button class="btn ghost" data-act="secici-kapat">Geri</button>` : ''}</div>`;
  }
  async function oyuncuGec(id, rumuz) {
    A.modal = null; $app.innerHTML = `<div class="mid">${mascot('', 100)}<div class="muted" style="font-weight:900">Hazırlanıyor…</div></div>`;
    const bekle = (pr) => Promise.race([pr, new Promise(r => setTimeout(r, 4000))]);
    try { if (A.st.aile && A.st.aile.kirli) await bekle(aileGonder()); await bekle(pilotGonder()); } catch (e) { }
    if (A.st.profile) E.save(A.st);
    const veli = A.st.veli;
    A.st = id ? E.profilSec(id) : E.profilYeni();
    if (!id && veli) { A.st.veli = JSON.parse(JSON.stringify(veli)); }
    A.secici = false; A.view = 'home'; A.tab = 'yol'; A.ses = null; A.q = null; A.fb = null; A.veliAcik = false; A.onb = { step: 0, data: {} };
    A.oy = null; A.oyModal = null; A.oyBulunan = null; A.aileBulunan = null; A._ekran = null; pilotSonAcilis = 0;
    if (!id && rumuz) { A.onb.data.name = rumuz; A.onb.rumuzlu = true; if (!pilotDavet()) A.onb.step = 'his'; }
    if (A.st.profile) { E.save(A.st); pilotAcilis(); setTimeout(aileKontrol, 500); setTimeout(epostaRaporYukle, 3000); seriBak(); }
    render();
  }
  /* Davet bağlantısı (04.11.2026, proje sahibinin önerisi): pilot ailesine …/?pilot=5A bağlantısı gider. İlk açılışta, kayıttan
     önce veliye sıcak dilli bir karşılama ekranı çıkar: ne kaydedilir, ne asla kaydedilmez, onay kutusu, "Katılıyorum" /
     "Katılmadan devam et". Davet telefonda kalır; karar her çocuk için ayrıdır (aynı telefona eklenen kardeş de bu ekranı görür, §3.8). Bağlantıyı
     almayan kullanıcı bu ekranı hiç görmez. Katılan çocuğa kayıttan sonra 10 soruluk başlangıç testi önerilir. */
  const PILOT_DAVET = 'my_pilot_davet';
  try { const g = new URLSearchParams(location.search).get('pilot'); if (g !== null) { localStorage.setItem(PILOT_DAVET, g.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12) || 'GENEL'); history.replaceState(null, '', location.pathname + location.hash); } } catch (e) { }
  const pilotDavet = () => { try { return localStorage.getItem(PILOT_DAVET); } catch (e) { return null; } };
  function pilotDavetSil() { try { localStorage.removeItem(PILOT_DAVET); } catch (e) { } }
  // Davet ekranındaki rumuz: kayıtlı değilse zorunlu. Bu telefonda aynı rumuzlu öğrenci varsa ona geçilir (kaldığı yerden).
  function pdRumuz() { if (A.st.profile || !pilotDavet()) return true; const ad = ((document.getElementById('f-pd-ad') || {}).value || '').trim();
    if (ad.length < 2) { toast('Öğrencinin rumuzunu yazın (en az 2 harf).'); const i = document.getElementById('f-pd-ad'); if (i) i.focus(); return false; }
    A.onb.data.name = ad; A.onb.rumuzlu = true; A.onb.step = 'his'; return true; }
  function pdMevcut(karar) { if (A.st.profile || !pilotDavet()) return false; const o = rumuzBul(A.onb.data.name); if (!o || o.aktif) return false;
    const bos = E.profilId(); A.st = E.profilSec(o.id); E.profilSil(bos); A.onb = { step: 0, data: {} }; A.secici = false;
    if (!(A.st.pilot && (A.st.pilot.acik || A.st.pilot.karar))) { if (karar === 'evet') { izinVer(pilotDavet()); return true; } A.st.pilot = { acik: false, karar: 'hayir', at: Date.now() }; A.st.izin = A.st.izin || { karar: 'hayir', at: Date.now() }; save(); }
    toast(`👋 Tekrar hoş geldin, ${esc(A.st.profile.name)}!`); render(); return true; }
  const izinKarar = () => !!(A.st.izin || (A.st.pilot && (A.st.pilot.acik || A.st.pilot.karar)) || (A.st.aile && A.st.aile.kod));
  // Davetle gelende her zaman (kayıtlı çocukta da); davetsiz ilk açılışta tanıtım sayfasından sonra, kayıttan önce
  const pilotDavetGoster = () => !A.secici && (pilotDavet() ? !(A.st.pilot && (A.st.pilot.acik || A.st.pilot.karar)) : (aileAyarli() && !A.st.profile && (A.onb.rol === 'veli' ? A.onb.step === 'vpin' : A.onb.step === 0 && A.onb.rol !== 'ogrenci') && !izinKarar() && !vitrinGoster() && !rolGoster()));
  /* Tek izin ekranı (07.11.2026, proje sahibinin isteği): veli uygulamayı ilk açtığında (kayıttan önce) tek bir onay kutusuyla
     hem ilerlemenin bulut yedeğine hem kullanımın isimsiz kaydına (pilot kaydı) izin verir; Veli bölümünde ayrı ayrı onay
     formları yok. Onay şart değildir ("Onay vermeden devam et"), uygulama onaysız da tamamen çalışır (KVKK: özgür irade).
     Yedek, kayıt bitince açılır (profil olmadan gönderilecek ilerleme yok). Pilot bağlantısıyla gelene rumuz da sorulur. */
  const IZIN_RIZA = 'izin-v1';
  function viewPilotDavet() {
    const davet = !!pilotDavet();
    return `<div class="onb pdavet">
      <div class="pd-veli">🏡 ${A.onb.rol === 'veli' ? 'Bu ekran veliler için.' : 'Bu ekran veliler için. Lütfen çocuğunuzla birlikte açın.'}</div>
      <div class="center" style="margin-top:12px">${mascot('happy', 110)}</div>
      <h2 class="center" style="margin:6px 0 8px">Hoş geldiniz! Başlamadan tek bir izin</h2>
      <p style="margin:0 0 12px">Matematik Yolu ücretsiz ve eğitim odaklı bir uygulamadır. Sizden yalnız iki şey için izin istiyoruz; ikisi de çocuğunuzun yararına:</p>
      <div class="card pd-liste"><b>☁️ İlerlemesi kaybolmasın</b><ul><li>Telefon değişir ya da uygulama silinirse çocuğunuz kaldığı yerden devam edebilsin diye ilerlemesi yedeklenir.</li></ul>
      <b>🔬 Uygulama daha iyi olsun</b><ul><li>Hangi soruda zorlandığı, ne kadar düşündüğü, dersi nerede bıraktığı <b>isimsiz</b> olarak kaydedilir; zor gelen soruları ve anlatımları buna göre düzeltiriz.</li></ul>
      <b>🚫 Asla kaydetmediklerimiz</b><ul><li>Sizin adınız, telefonunuz, e-postanız, konumunuz</li><li>Uygulamaya yazılan herhangi bir metin</li></ul></div>
      <details class="aile-detay"><summary class="sm"><b>Ayrıntılar</b></summary><p class="sm muted" style="margin:6px 0 0">Yedekte çocuğunuzun uygulamadaki adı ve öğrenme durumu (konular, yıldızlar, rozetler) saklanır; size özel bir aile koduyla açılır, kod sunucuda tutulmaz. Kullanım kaydı bu telefona verilen rastgele bir numarayla tutulur, numaradan kim olduğunuz anlaşılmaz. Veriler Almanya'daki (Frankfurt) sunucularda saklanır, reklam ya da pazarlama için kullanılmaz, kimseyle paylaşılmaz. İstediğiniz an Veli bölümünden kapatıp sildirebilirsiniz. <a href="gizlilik/" target="_blank" rel="noopener">Gizlilik politikası</a></p></details>
      ${A.st.profile ? `<p class="sm" style="margin:10px 0 0">Öğrenci: <b>${esc(A.st.profile.name)}</b></p>` : davet ? `<div class="field" style="margin-top:10px"><label for="f-pd-ad"><b>Öğrencinin rumuzu</b> <span class="muted sm">(takma ad; gerçek adı yazmanız gerekmez)</span></label><input id="f-pd-ad" maxlength="20" autocomplete="off" placeholder="Örn: Kaplan Ela" value="${esc(A.onb.data.name || '')}"></div>` : ''}
      <label class="aile-onay" style="margin-top:10px"><input type="checkbox" id="f-pd-onay"> <span class="sm">Velisi olarak bu açıklamayı okudum; çocuğumun ilerlemesinin yedeklenmesine ve uygulama kullanımının isimsiz kaydedilmesine onay veriyorum.</span></label>
      <button class="btn" data-act="pd-katil" style="margin-top:10px">Onaylıyorum, başlayalım 💙</button>
      <button class="btn ghost" data-act="pd-hayir">Onay vermeden devam et</button>${A.onb.rol === 'veli' ? '<button class="btn ghost small" data-act="rol-geri" style="margin-top:6px">← Geri</button>' : ''}${!A.st.profile && E.profiller().liste.length > 1 ? '<button class="btn ghost small" data-act="onb-iptal" style="margin-top:6px">← Oyunculara dön</button>' : ''}</div>`;
  }
  // Çocuğun haritasında: başlangıç testi bekliyorsa ya da bitiş testinin zamanı geldiyse küçük bir davet kartı
  function pilotTestKart() {
    if (!pilotAcik()) return ''; const o = A.st.olcme || {};
    if (!o.on) return `<div class="card pilot-test"><b>📝 Kısa bir test seni bekliyor!</b><p class="sm muted" style="margin:4px 0 8px">10 soru. Pi'ye şu an nerede olduğunu göster; ipucu yok, yanlış yapmak hiç sorun değil.</p><button class="btn small" data-act="olcme" data-v="on">Başla</button></div>`;
    if (!o.son && Date.now() - o.on.at >= OLCME_ARA_GUN * 86400000) return `<div class="card pilot-test"><b>🎯 Bitiş testi zamanı!</b><p class="sm muted" style="margin:4px 0 8px">İki hafta önce çözdüğün testin yeni sayılı hâli. Bakalım ne kadar ilerledin!</p><button class="btn small" data-act="olcme" data-v="son">Başla</button></div>`;
    return '';
  }
  // Tek onay: pilot kaydı hemen, yedek kayıt varsa hemen, yoksa kayıt bitince (onb-finish) açılır
  async function izinVer(grup) {
    await pilotKatil(grup || null); // sunucuya ulaşılamazsa kayıt kapalı kalır; Veli bölümündeki kart yeniden dener
    A.st.izin = { karar: 'evet', surum: IZIN_RIZA, at: Date.now() }; save();
    if (A.st.profile) yedekIzinle();
    return true;
  }
  function yedekIzinle() {
    if (!A.st.izin || A.st.izin.karar !== 'evet' || (A.st.aile && A.st.aile.kod) || !A.st.profile) return;
    const ac = () => aileHazir() ? aileAc(true) : null;
    if (aileHazir()) ac(); else aileSunucuBak().then(ac);
  }
  async function pilotAyril(sessiz) {
    const p = A.st.pilot; if (!p || !p.cihaz) return true;
    let silindi = false; try { const r = await rpc('pilot_ayril', { p_cihaz: p.cihaz }); silindi = !!(r && r.ok); } catch (e) { }
    if (!silindi) { if (!sessiz) toast('Sunucuya ulaşılamadı; kayıtlar silinemedi. İnternete bağlanıp tekrar deneyin.'); return false; }
    A.st.pilot = { acik: false }; pilotKuyrukYaz([]); E.save(A.st); if (!sessiz) { render(); toast('Pilottan ayrıldınız, kayıtlar silindi.'); } return true;
  }
  // Veli bölümü: onay verilmemişse (ya da biri kapatılmışsa) tek kutulu tek kart
  function izinKart() {
    if (!aileAyarli() || ((A.st.aile && A.st.aile.kod) && pilotAcik())) return '';
    return `<div class="card aile-kart"><b>☁️ Yedek ve geliştirme izni</b>
      <p class="muted sm" style="margin:6px 0 8px">İzin verirseniz çocuğunuzun ilerlemesi yedeklenir (telefon değişirse kaybolmaz) ve hangi sorularda zorlandığı <b>isimsiz</b> olarak kaydedilir. Adınız, telefonunuz, e-postanız kaydedilmez. <a href="gizlilik/" target="_blank" rel="noopener">Ayrıntılar</a></p>
      <label class="aile-onay"><input type="checkbox" id="f-izin-onay"> <span class="sm">Velisi olarak çocuğumun ilerlemesinin yedeklenmesine ve uygulama kullanımının isimsiz kaydedilmesine onay veriyorum.</span></label>
      <button class="btn" data-act="izin-ver" style="margin-top:8px">İzin ver</button>
      <details class="aile-detay" style="margin-top:10px"><summary class="sm"><b>Başka telefonda kullanıyordum, kodum var</b></summary><div class="field"><input id="f-aile-kod" placeholder="ABCD-EFGH-JKMN-PQRS" autocomplete="off" autocapitalize="characters" maxlength="19"></div><button class="btn ghost small" data-act="aile-bul" data-v="veli">Yedeği bul</button></details></div>`;
  }
  function aileKart() {
    if (!aileHazir()) return '';
    const a = A.st.aile;
    if (A.aileBulunan && !A.oyModal) return aileBulunanKart(A.aileBulunan, 'aile-vazgec');
    if (a && a.kod && A.oy && A.oy.mod === 'kur') return oyKurHtml();
    if (!a || !a.kod) return '';
    const ne = a.hata === 'yok' ? '⚠️ Bu kodun yedeği sunucuda yok (silinmiş olabilir). "Şimdi yedekle" ile yeniden oluşturun.' : a.hata ? '⏳ Son yedekleme olmadı; internet gelince tekrar denenecek.' : a.son ? `✓ Son yedek: ${new Date(a.son).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}` : '⏳ Yedekleniyor…';
    const mesaj = encodeURIComponent(`Matematik Yolu aile kodu: ${aileKodYaz(a.kod)}\nYeni telefonda uygulamayı açıp "Başka telefonda kullanıyordum" deyin ve bu kodu yazın. Kodu kimseyle paylaşmayın.`);
    return `<div class="card aile-kart"><b>☁️ Yedek açık</b>
      <p class="muted sm" style="margin:6px 0 6px">Aile kodunuz. Kaybetmemek için kendinize gönderin ya da bir yere yazın. <b>Kodu bilen, ilerlemeyi yükleyebilir; kimseyle paylaşmayın.</b></p>
      <div class="aile-kod" aria-label="Aile kodu">${aileKodYaz(a.kod)}</div>
      <div class="row" style="gap:8px;margin-top:8px"><button class="btn ghost small grow" data-act="aile-kopyala">📋 Kopyala</button><a class="btn ghost small grow" href="https://wa.me/?text=${mesaj}" target="_blank" rel="noopener">💬 Kendime gönder</a></div>
      <p class="sm ${a.hata ? 'warn-t' : 'muted'}" style="margin:8px 0 6px">${ne}</p>
      <div class="row" style="gap:8px"><button class="btn ghost small grow" data-act="aile-simdi">🔄 Şimdi yedekle</button><button class="btn ghost small grow" data-act="aile-sil">🗑️ Yedeği sil</button></div>${oyBolum()}</div>`;
  }
  /* ---------------- Oyuncu adı + resimli şifre (03.11.2026) ----------------
     Çocuk başka bir telefonda kendi başına ilerlemesine dönsün diye. Aile kodu yedeğinin üstüne kurulu (sunucu/supabase/oyuncu_giris.sql):
     giriş doğruysa sunucu aile kodunu verir, yedek bugünkü yoldan (özet → "Evet, yükle") gelir. Oyuncu adı = ad · hayvan · sayı
     (isimler çakışmasın), şifre = 16 resimden sırayla 3'ü. Tahminle deneme sunucuda frenlenir (5 yanlışta 15 dk, günde 15).
     Oyuncu adını yalnız veli oluşturur (şifreli Veli alanı, yedek açık = veli onayı var). Resimler cihazda saklanmaz. */
  const OY_HAYVAN = [['kaplan', 'Kaplan', '🐯'], ['aslan', 'Aslan', '🦁'], ['panda', 'Panda', '🐼'], ['tilki', 'Tilki', '🦊'], ['baykus', 'Baykuş', '🦉'], ['penguen', 'Penguen', '🐧'], ['yunus', 'Yunus', '🐬'], ['kartal', 'Kartal', '🦅'],
    ['fil', 'Fil', '🐘'], ['zurafa', 'Zürafa', '🦒'], ['koala', 'Koala', '🐨'], ['kirpi', 'Kirpi', '🦔'], ['tavsan', 'Tavşan', '🐰'], ['ahtapot', 'Ahtapot', '🐙'], ['kelebek', 'Kelebek', '🦋'], ['kaplumbaga', 'Kaplumbağa', '🐢']];
  const OY_RESIM = ['🍕', '🍎', '🍦', '🍩', '⚽', '🏀', '🎈', '🎨', '🚀', '🚗', '🚲', '⭐', '🌈', '🌻', '🎵', '🧸'];
  // "Elif", "ELİF", "elif" ve "Elıf" aynı oyuncu adına gider (Türkçe harfler sadeleşir; yalnız ilk kelime)
  const oySade = (s) => (String(s || '').trim().split(/\s+/)[0] || '').toLocaleLowerCase('tr').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
    .replace(/[âà]/g, 'a').replace(/[îì]/g, 'i').replace(/[ûù]/g, 'u').replace(/[^a-z]/g, '').slice(0, 12);
  const oyIlkAd = (s) => { const w = (String(s || '').trim().split(/\s+/)[0] || '').slice(0, 20); return w ? w.charAt(0).toLocaleUpperCase('tr') + w.slice(1).toLocaleLowerCase('tr') : ''; };
  const oyHayvan = (id) => OY_HAYVAN.find(h => h[0] === id) || OY_HAYVAN[0];
  const oyAnahtar = (ad, hayvan, sayi) => `${oySade(ad)}|${hayvan}|${sayi}`;
  const oyYaz = (o) => { const h = oyHayvan(o.hayvan); return `<b>${esc(oyIlkAd(o.ad))}</b> · ${h[2]} ${h[1]} · <b>${o.sayi}</b>`; };
  const oyResimKod = (r) => r.map(i => i.toString(16)).join('');
  const oyRastgele = () => { const b = new Uint8Array(2); crypto.getRandomValues(b); return { hayvan: OY_HAYVAN[b[0] % OY_HAYVAN.length][0], sayi: 10 + (b[1] % 90) }; };
  const oyHata = (t) => t ? `<p class="oy-hata" role="alert">${t}</p>` : '';
  const oyResimSec = (secili) => `<div class="oy-resim"><div class="oy-yuva">${[0, 1, 2].map(i => `<span class="${secili[i] != null ? 'dolu' : ''}">${secili[i] != null ? OY_RESIM[secili[i]] : i + 1}</span>`).join('')}<button class="btn ghost small oy-sil" data-act="oy-resim-sil" aria-label="Son resmi sil" ${secili.length ? '' : 'disabled'}>⌫</button></div>
    <div class="oy-izgara">${OY_RESIM.map((r, i) => `<button data-act="oy-resim" data-v="${i}" aria-label="resim ${i + 1}">${r}</button>`).join('')}</div></div>`;
  // Yazılanlar yeniden çizimde kaybolmasın
  const oyOku = () => { const o = A.oy; if (!o) return; const a = document.getElementById('f-oy-ad'), s = document.getElementById('f-oy-sayi'); if (a) o.ad = a.value; if (s) o.sayi = s.value.replace(/\D/g, '').slice(0, 2); };
  // Giriş ekranı: karşılamada (yeni telefon) ve Ben sekmesinden (zaten kayıt olmuş çocuk) aynı
  function oyGirisHtml(alt) {
    const o = A.oy;
    return `<div class="oy-giris"><div class="field"><label>Adın</label><input id="f-oy-ad" value="${esc(o.ad || '')}" placeholder="Örn: Elif" autocomplete="off" maxlength="20"></div>
      <label class="oy-et">Hayvanın</label><div class="oy-hayvanlar">${OY_HAYVAN.map(h => `<button class="chip ${o.hayvan === h[0] ? 'on' : ''}" data-act="oy-hayvan" data-v="${h[0]}">${h[2]} ${h[1]}</button>`).join('')}</div>
      <div class="field"><label>Sayın</label><input id="f-oy-sayi" value="${esc(o.sayi || '')}" placeholder="Örn: 27" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off"></div>
      <label class="oy-et">Resimli şifren <span class="muted sm">(sırasıyla 3 resim)</span></label>${oyResimSec(o.resim)}
      ${oyHata(o.hata)}<button class="btn" data-act="oy-giris" ${o.bekle ? 'disabled' : ''}>${o.bekle ? 'Bakılıyor…' : 'Giriş yap'}</button>${alt || ''}</div>`;
  }
  // Ben sekmesinden açılan pencere: bulununca yedek özeti aynı pencerede
  const oyModal = () => `<div class="modal oy-modal"><div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">📲 İlerlememi getir</h2><button class="btn ghost small" data-act="close-modal" aria-label="Kapat">✕</button></div>
    ${A.aileBulunan ? aileBulunanKart(A.aileBulunan, 'close-modal') : `<p class="muted sm" style="margin:6px 0 10px">Başka bir telefonda oynuyorsan oyuncu adını ve 3 resmini gir; ilerlemen buraya gelsin.</p>${oyGirisHtml('<p class="muted sm" style="margin-top:8px">Oyuncu adın yoksa velin Veli bölümünden oluşturabilir.</p>')}`}</div>`;
  // Yeniden çizerken kaydırma yerinde kalsın (her resim dokunuşunda sayfa başa zıplamasın); hata varsa görünür alana gelsin
  const oyCiz = () => { const kut = ['.oy-modal', '.scroll'].map(q => { const e = document.querySelector(q); return e ? e.scrollTop : 0; }), y = scrollY;
    if (A.oyModal) A.modal = oyModal(); render();
    ['.oy-modal', '.scroll'].forEach((q, i) => { const e = document.querySelector(q); if (e) e.scrollTop = kut[i]; }); scrollTo(0, y);
    const h = A.oy && A.oy.hata && document.querySelector('.oy-hata'); if (h && h.scrollIntoView) h.scrollIntoView({ block: 'nearest' }); };
  async function oyGiris() {
    const o = A.oy; oyOku();
    if (oySade(o.ad).length < 2) { o.hata = 'Adını yaz.'; return oyCiz(); }
    if (!o.hayvan) { o.hata = 'Hayvanını seç.'; return oyCiz(); }
    if (!/^[1-9][0-9]$/.test(o.sayi || '')) { o.hata = 'Sayın iki basamaklı olmalı (ör. 27).'; return oyCiz(); }
    if (o.resim.length !== 3) { o.hata = '3 resmini sırasıyla seç.'; return oyCiz(); }
    if (!aileHazir()) { o.hata = 'İnternete bağlanamadık. Bağlantını kontrol et.'; return oyCiz(); }
    o.bekle = true; o.hata = ''; oyCiz();
    let r = null; try { r = await rpc('oyuncu_giris', { p_ad: oyAnahtar(o.ad, o.hayvan, o.sayi), p_resim: oyResimKod(o.resim) }); } catch (e) { }
    o.bekle = false;
    if (r && r.ok && r.kod) { const b = await aileKodBul(r.kod); if (b) { A.aileBulunan = b; A.oyBulunan = { ad: o.ad, hayvan: o.hayvan, sayi: +o.sayi }; A.oy = null; return oyCiz(); } o.hata = 'İlerlemen bulunamadı. Velinden aile kodunu iste.'; return oyCiz(); }
    o.resim = [];
    o.hata = !r ? 'Sunucuya ulaşılamadı. İnternetini kontrol et.' : r.hata === 'kilit' ? `Çok fazla yanlış deneme oldu. ${r.dakika || 15} dakika sonra tekrar dene.`
      : r.hata === 'kilit_gun' || r.hata === 'cok_deneme' ? 'Bugünlük deneme hakkın bitti. Yarın tekrar dene ya da velinden aile kodunu iste.' : 'Oyuncu adın ya da resimlerin eşleşmedi. Bir daha dene.';
    oyCiz();
  }
  // Veli alanında oluşturma: ad → 3 resim → aynı 3 resim tekrar → sunucuya kayıt
  const oyBolum = () => { const y = A.st.oyuncu; return `<div class="oy-bolum"><b class="sm">🧒 Oyuncu adı ve resimli şifre</b>${y ? `<div class="oy-adkart kucuk">${oyYaz(y)}</div><button class="btn ghost small" data-act="oy-kur-basla" data-v="degis">🖼️ Resimli şifreyi değiştir</button>`
    : `<p class="muted sm" style="margin:4px 0 8px">Çocuğunuz başka bir telefonda aile koduna gerek kalmadan, kendi oyuncu adı ve 3 resimle girebilsin.</p><button class="btn small" data-act="oy-kur-basla">Oyuncu adı oluştur</button>`}</div>`; };
  function oyKurHtml() {
    const o = A.oy;
    if (o.adim === 'ad') return `<div class="card aile-kart oy-kur"><b>🧒 Oyuncu adı</b><p class="muted sm" style="margin:6px 0 8px">Adın yanına bir hayvan ve sayı eklenir; böylece aynı adı taşıyan çocuklar karışmaz.</p>
      <div class="field"><label>Çocuğun adı</label><input id="f-oy-ad" value="${esc(o.ad || '')}" maxlength="20" autocomplete="off"></div>
      <div class="oy-adkart">${oyYaz(o)}</div>${oyHata(o.hata)}
      <div class="row" style="gap:8px;margin-top:8px"><button class="btn ghost small grow" data-act="oy-yenile">🔄 Başka hayvan ve sayı</button><button class="btn small grow" data-act="oy-ad-tamam">Bunu seç</button></div>
      <button class="btn ghost small" data-act="oy-vazgec" style="margin-top:6px">Vazgeç</button></div>`;
    if (o.adim === 'resim' || o.adim === 'tekrar') return `<div class="card aile-kart oy-kur"><b>${o.adim === 'resim' ? '🖼️ Çocuğunuz 3 resim seçsin' : '🔁 Aynı 3 resmi aynı sırayla bir daha seçsin'}</b>
      <p class="muted sm" style="margin:6px 0 8px">${o.adim === 'resim' ? 'Sırası önemli. Çocuğun kolay hatırlayacağı resimler olsun.' : 'Resimleri hatırladığından emin olalım.'}</p>
      <div class="oy-adkart">${oyYaz(o)}</div>${oyResimSec(o.resim)}${oyHata(o.hata)}<button class="btn ghost small" data-act="oy-vazgec" style="margin-top:6px">Vazgeç</button></div>`;
    if (o.adim === 'gonder') return `<div class="card aile-kart oy-kur"><b>⏳ Kaydediliyor…</b></div>`;
    return `<div class="card aile-kart oy-kur"><b>✅ Oyuncu adı hazır</b><div class="oy-adkart">${oyYaz(o)}</div><div class="oy-yuva buyuk">${o.ilk.map(i => `<span class="dolu">${OY_RESIM[i]}</span>`).join('')}</div>
      <p class="muted sm" style="margin:8px 0">Bu kartın <b>ekran görüntüsünü alın</b> ya da bir kâğıda yazın. Başka telefonda: uygulamayı açın → <b>"📲 Başka telefonda kullanıyordum"</b> → adı, hayvanı, sayıyı ve 3 resmi girin.</p>
      <button class="btn" data-act="oy-bitti">Tamam</button></div>`;
  }
  async function oyKurResim() {
    const o = A.oy;
    if (o.adim === 'resim') { o.ilk = o.resim.slice(); o.resim = []; o.adim = 'tekrar'; o.hata = ''; return oyCiz(); }
    if (o.resim.join() !== o.ilk.join()) { Object.assign(o, { resim: [], ilk: null, adim: 'resim', hata: 'Resimler aynı değildi. Baştan seçelim.' }); return oyCiz(); }
    const a = A.st.aile; if (!a || !a.kod) { A.oy = null; return oyCiz(); }
    o.adim = 'gonder'; oyCiz();
    if (!a.son) await aileGonder(true);   // sunucuda yedek olmadan oyuncu adı kurulamaz
    for (let deneme = 0; deneme < 6; deneme++) {
      let r = null; try { r = await rpc('oyuncu_olustur', { p_kod: a.kod, p_ad: oyAnahtar(o.ad, o.hayvan, o.sayi), p_resim: oyResimKod(o.ilk) }); } catch (e) { }
      if (r && r.ok) { A.st.oyuncu = { ad: oyIlkAd(o.ad), hayvan: o.hayvan, sayi: +o.sayi, at: Date.now() }; save(); o.adim = 'bitti'; oyCiz(); sfx.badge(); return; }
      if (r && r.hata === 'alinmis') { o.sayi = oyRastgele().sayi; continue; }   // aynı ad·hayvan·sayı başka ailede: yeni sayı
      Object.assign(o, { adim: 'resim', resim: [], ilk: null, hata: r && r.hata === 'yedek_yok' ? 'Yedek henüz sunucuya ulaşmadı. "Şimdi yedekle" deyip tekrar deneyin.' : 'Kaydedilemedi. İnternetinizi kontrol edip tekrar deneyin.' }); return oyCiz();
    }
    Object.assign(o, { adim: 'ad', resim: [], ilk: null, hata: 'Bu ad çok kullanılıyor, başka bir hayvan seçin.' }); oyCiz();
  }
  const b64u = (x) => { const b = atob((x + '='.repeat((4 - x.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
  async function bildirimAboneOl() {
    if (!bilDestek() || !window.MY_CONFIG || !MY_CONFIG.supabaseUrl) throw new Error('destek');
    if ((await Notification.requestPermission()) !== 'granted') throw new Error('izin');
    const kayit = await navigator.serviceWorker.ready, pub = await rpc('bildirim_acik_anahtar');
    if (!pub) throw new Error('anahtar');
    const abone = (await kayit.pushManager.getSubscription()) || await kayit.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(pub) });
    return abone.toJSON();
  }
  const bildirimKaydet = () => { const b = bil(); if (!b.abone) return Promise.resolve(); return rpc('bildirim_kaydet', { p_endpoint: b.abone.endpoint, p_p256dh: b.abone.keys.p256dh, p_auth: b.abone.keys.auth, p_saat1: b.saat1, p_saat2: b.saat2, p_acik: b.acik, p_son_ders: A.st.lastDay, p_seri: A.st.streak }); };
  // Ders bitince ve uygulama açılınca: bugün çalıştıysa sunucu hatırlatma göndermez
  const bildirimDers = () => { const b = A.st.bildirim; if (b && b.acik && b.abone && A.st.lastDay) rpc('bildirim_ders', { p_endpoint: b.abone.endpoint, p_gun: A.st.lastDay, p_seri: A.st.streak }).catch(() => { }); };
  /* =================== HAFTALIK RAPOR E-POSTASI (06.11.2026) ===================
     Veli, şifreli Veli alanında e-postasını yazar ve onay verir; adrese gelen bağlantıyla doğrulanır. Raporu telefon hazırlar
     (E.parentReport) ve ders sonlarında en çok 3 saatte bir sunucuya yükler; sunucu her pazar 18.00'de gönderir.
     O hafta çalışılmadıysa yüklenmez, e-posta da gitmez. Kimlik: telefonda rastgele cihaz + gizli anahtar (st.eposta);
     bulut yedeğine girmez. Sunucu: functions/veli-eposta, veli_eposta.sql. Fonksiyon kurulu değilse kart görünmez. */
  const EPOSTA_RIZA = 'rapor-eposta-v1';
  let epostaKurulu = null;
  const epostaAdres = () => MY_CONFIG.supabaseUrl + '/functions/v1/veli-eposta';
  const epostaCagir = (govde) => fetch(epostaAdres(), { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: MY_CONFIG.anonKey }, body: JSON.stringify(govde) }).then(r => r.json());
  const epostaRastgele = (n) => { const b = new Uint8Array(n); crypto.getRandomValues(b); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  /* ---------------- Lig (22.11.2026 test ligi; 08.12.2026 üretim: 20 kişilik haftalık gruplar, sayılı rumuz) ----------------
     Play kapalı testindekiler birbirini görüp yarışsın. Yalnız Play'den kurulan uygulama katılır: Play uygulamayı açarken
     referrer «android-app://com.matematikyolu.app» olur, telefona bir kez not edilir. Web'den açan listeye girmez, listeyi görmez.
     Çocuk ligde gerçek adıyla değil, hazır listeden seçtiği RUMUZLA görünür («Hızlı Kaplan»; 24 sıfat × 16 hayvan = 384).
     Serbest metin yok; sunucu da yalnız bu listeyi kabul eder ve aynı rumuzu iki cihaza vermez («alinmis»).
     Sunucuya giden: rastgele cihaz numarası + gizli anahtar, rumuz, haftanın pazartesisi, bu haftaki XP. Ad gitmez.
     Katılım otomatik; veli Veli alanından kapatabilir, kapatınca satır silinir. */
  const TL_SIFAT = ['Hızlı', 'Parlak', 'Cesur', 'Neşeli', 'Meraklı', 'Çevik', 'Sakin', 'Şanslı', 'Güçlü', 'Uçan', 'Minik', 'Kocaman', 'Gizemli', 'Altın', 'Gümüş', 'Mavi', 'Mor', 'Turuncu', 'Yeşil', 'Pembe', 'Kahraman', 'Bilge', 'Yıldız', 'Şimşek'];
  // sayili: rumuz başkasındaysa «Hızlı Kaplan 27» gibi 10–99 arası sayı eklenir (sunucu da kabul eder; havuz ~35 000)
  const tlOner = (sayili) => { const o = new Set(), b = new Uint8Array(36); crypto.getRandomValues(b); for (let i = 0; o.size < 3 && i < 36; i += 3) o.add(TL_SIFAT[b[i] % TL_SIFAT.length] + ' ' + OY_HAYVAN[b[i + 1] % OY_HAYVAN.length][1] + (sayili ? ' ' + (10 + b[i + 2] % 90) : '')); return [...o]; };
  const tlEmoji = (ad) => { const h = OY_HAYVAN.find(x => String(ad || '').split(' ')[1] === x[1]); return h ? h[2] : ''; };
  try { if (document.referrer.indexOf('android-app://com.matematikyolu.app') === 0) localStorage.setItem('my_play', '1'); } catch (e) { }
  const tlPlay = () => { try { return localStorage.getItem('my_play') === '1'; } catch (e) { return false; } };
  const tlAd = () => (A.st.testLig && A.st.testLig.rumuz) || '';
  const tlKatilabilir = () => aileAyarli() && tlPlay() && !!A.st.profile && !(A.st.settings && A.st.settings.testLig === false);
  const tlAcik = () => tlKatilabilir() && !!tlAd();
  const tlHafta = (ws) => { const d = new Date(ws); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  let tlSon = 0, tlYolda = false;
  async function tlGonder(zorla) {
    if (!tlAcik() || tlYolda || (!zorla && Date.now() - tlSon < 3 * 60e3)) return;
    tlYolda = true; tlSon = Date.now();
    try {
      const t = A.st.testLig || (A.st.testLig = {}); if (!t.cihaz) { t.cihaz = epostaRastgele(16); t.gizli = epostaRastgele(24); }
      const ws = A.st.week.start;
      const r = await rpc('test_lig_kaydet', { p_cihaz: t.cihaz, p_gizli: t.gizli, p_ad: tlAd(), p_hafta: tlHafta(ws), p_xp: Math.max(0, A.st.week.xp | 0) });
      if (r && r.hata === 'alinmis' && A.st.testLig === t) { delete t.rumuz; A.tlOneri = tlOner(true); E.save(A.st); toast('Bu rumuzu başka biri almış. Sana yeni öneriler hazırladım! 🙂'); if (A.tab === 'lig' && A.view === 'home') render(); }
      if (r && r.ok && Array.isArray(r.liste) && A.st.testLig === t) {
        t.son = { hafta: ws, rows: r.liste.slice(0, 50).map(x => ({ ad: String((x && x.ad) || '?').slice(0, 24), xp: Math.max(0, (x && x.xp) | 0), ben: !!(x && x.ben) })) };
        E.save(A.st); if (A.tab === 'lig' && A.view === 'home' && !A.modal) render();
      }
    } catch (e) { } finally { tlYolda = false; }
  }
  async function tlKapat() {
    const t = A.st.testLig; A.st.settings.testLig = false; delete A.st.testLig; E.save(A.st); render();
    if (t && t.cihaz) { try { await rpc('test_lig_sil', { p_cihaz: t.cihaz, p_gizli: t.gizli }); } catch (e) { } }
    toast('Ligden çıkıldı; rumuz listeden silindi.');
  }
  /* ---------------- Öğretmenin sınıfı (08.12.2026, §3.17) ----------------
     Öğretmen matematikyolu.com/sinif/ adresinde sınıf açar, 6 harfli kod verir. Veli, şifreli Veli alanında kodu ve
     çocuğun öğretmenin tanıyacağı adını yazıp onay verir. Öğretmen çocuğun adını ve öğrenme özetini (E.sinifOzet:
     konu ustalıkları, haftalık süre, yanılgı kimlikleri) görür; soru metni, cevaplar, veli bilgisi gitmez.
     st.sinif = {cihaz, gizli, uyelik:[{sinif, sinif_ad, ogretmen}], gonderildi}; kardeş başına ayrı, bulut yedeğine girmez. */
  const SINIF_RIZA = 'sinif-v2';  // v2 (12.12.2026): ödevde zorlanılan soruların metni de gider
  const sinifKimlik = () => { if (!A.st.sinif || !A.st.sinif.cihaz) A.st.sinif = { cihaz: epostaRastgele(18), gizli: epostaRastgele(24), uyelik: [] }; return A.st.sinif; };
  const sinifVar = () => !!(A.st.sinif && A.st.sinif.uyelik && A.st.sinif.uyelik.length);
  let sinifYolda = false;
  function sinifOzetGonder(zorla) {
    const s = A.st.sinif; if (!aileAyarli() || !sinifVar() || sinifYolda || !A.st.profile) return;
    if (!zorla && s.gonderildi && Date.now() - s.gonderildi < 20 * 60e3) return;
    sinifYolda = true;
    rpc('sinif_ozet_gonder', { p_cihaz: s.cihaz, p_gizli: s.gizli, p_ozet: E.sinifOzet(A.st) }).then(r => {
      if (r && r.ok) { s.gonderildi = Date.now(); if (r.n === 0) sinifUyelikBak(); E.save(A.st); }
    }).catch(() => { }).finally(() => { sinifYolda = false; });
  }
  // Öğretmen sınıfı sildiyse ya da öğrenciyi çıkardıysa listeden düşer
  function sinifUyelikBak() {
    const s = A.st.sinif; if (!aileAyarli() || !s || !s.cihaz) return;
    rpc('sinif_uyeliklerim', { p_cihaz: s.cihaz, p_gizli: s.gizli }).then(r => {
      if (!r || !r.ok || !Array.isArray(r.uyelikler)) return;
      const once = JSON.stringify(s.uyelik || []);
      s.uyelik = r.uyelikler.slice(0, 5).map(u => ({ sinif: String(u.sinif || ''), sinif_ad: String(u.sinif_ad || '').slice(0, 40), ogretmen: String(u.ogretmen || '').slice(0, 60), riza: String(u.riza || ''),
        odevler: (Array.isArray(u.odevler) ? u.odevler : []).slice(0, 10).map(odevTemiz).filter(o => o.id && o.beceriler.length) }));
      // eski ödevlerin sayaçları atılır
      const gecerli = new Set(); s.uyelik.forEach(u => u.odevler.forEach(o => gecerli.add(o.id)));
      ['ilerleme', 'detay'].forEach(a => { if (s[a]) Object.keys(s[a]).forEach(k => { if (!gecerli.has(k)) delete s[a][k]; }); });
      if (JSON.stringify(s.uyelik) !== once) { E.save(A.st); if (A.view === 'home' && ((A.tab === 'veli' && A.veliAcik) || A.tab === 'yol')) render(); }
    }).catch(() => { });
  }
  // Öğretmen ödevi (12.12.2026): sunucudan gelen ödev yalnız bilinen konuları taşır, metinler kısaltılır (ekranda yine esc)
  const odevTemiz = (o) => ({ id: /^[0-9a-f-]{36}$/.test(String(o && o.id)) ? String(o.id) : '', baslik: String((o && o.baslik) || 'Ödev').slice(0, 60),
    beceriler: (Array.isArray(o && o.beceriler) ? o.beceriler : []).filter(id => typeof id === 'string' && SKILL[id]).slice(0, 12),
    hedef: Math.max(5, Math.min(200, Math.round(+(o && o.hedef) || 20))), son: /^\d{4}-\d{2}-\d{2}$/.test(String(o && o.son)) ? String(o.son) : null });
  const sinifOdevler = () => { const s = A.st.sinif, P = (s && s.ilerleme) || {}, L = [];
    ((s && s.uyelik) || []).forEach(u => (u.odevler || []).forEach(o => { const a = P[o.id] || [0, 0]; L.push(Object.assign({}, o, { sinif_ad: u.sinif_ad, ogretmen: u.ogretmen, n: a[0], ilk: a[1], bitti: a[0] >= o.hedef })); }));
    return L; };
  const sonYazi = (son) => { if (!son) return ''; const g = Math.round((new Date(son + 'T23:59:00') - Date.now()) / 864e5);
    return g < 0 ? 'süresi geçti' : g === 0 ? 'son gün bugün' : g === 1 ? 'son gün yarın' : `son ${new Date(son + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}`; };
  // Ödevde sıradaki konu: en az soru çözülen, eşitse ustalığı düşük olan (çözülen sayısı telefonda tutulmuyor; ustalık ve cevap sayısıyla)
  const odevKonu = (o) => o.beceriler.slice().sort((a, b) => { const A1 = A.st.skills[a] || {}, B1 = A.st.skills[b] || {}; return (E.eff(A1) - E.eff(B1)) || ((A1.n || 0) - (B1.n || 0)); })[0];
  function odevSatir(o, kucuk) {
    const yz = Math.min(100, Math.round(100 * o.n / o.hedef)), konu = o.beceriler.map(id => SKILL[id].title).join(' · ');
    return `<div class="odev ${o.bitti ? 'bitti' : ''}"><div class="od-ust"><span class="od-ic" aria-hidden="true">${o.bitti ? '✅' : '📝'}</span><div class="grow"><b>${esc(o.baslik)}</b><div class="sm muted">${esc(o.ogretmen)}${o.son ? ' · ' + sonYazi(o.son) : ''}</div></div>
      <button class="btn ${o.bitti ? 'ghost ' : ''}small" data-act="odev-calis" data-v="${esc(o.id)}">${o.bitti ? 'Daha çalış' : 'Çalış'}</button></div>
      ${kucuk ? '' : `<div class="sm od-konu">${esc(konu)}</div>`}
      <div class="od-bar" role="progressbar" aria-label="Ödev ilerlemesi" aria-valuemin="0" aria-valuemax="${o.hedef}" aria-valuenow="${Math.min(o.n, o.hedef)}"><i style="width:${yz}%"></i></div>
      <div class="sm od-say">${o.bitti ? `Ödev tamam! ${o.hedef} / ${o.hedef} soru 🎉` : `${o.n} / ${o.hedef} soru`}</div>
      ${o.bitti ? `<div class="sm od-fazla">${o.n > o.hedef ? `🌟 Fazladan ${o.n - o.hedef} soru çözdün. Öğretmenin bunu da görüyor.` : 'İstersen daha çalışabilirsin; fazladan çözdüklerini öğretmenin de görür.'}</div>` : ''}</div>`;
  }
  // Haritada ödev kartı: süresi geçmemiş ödevler (en çok 2), bitmeyenler önce
  function odevKart() {
    const L = sinifOdevler().filter(o => !o.son || sonYazi(o.son) !== 'süresi geçti').sort((a, b) => (a.bitti - b.bitti) || String(a.son || '9').localeCompare(String(b.son || '9')));
    if (!L.length) return '';
    return `<div class="card odev-kart"><div class="row" style="align-items:center;margin-bottom:4px"><b class="grow">🏫 Öğretmeninin ödevi</b>${L.length > 2 ? `<button class="btn ghost small" data-act="sinif-ac">Tümü (${L.length})</button>` : ''}</div>${L.slice(0, 2).map(o => odevSatir(o, true)).join('')}</div>`;
  }
  // Haritada sol altta «Sınıfım» düğmesi: kodu girip sınıfa katılma ve ödevler (sunucu kuruluysa)
  const sinifGitHtml = () => { if (sinifKurulu !== true && !sinifVar()) { sinifSunucuBak(); return ''; }
    const ac = sinifOdevler().filter(o => !o.bitti && (!o.son || sonYazi(o.son) !== 'süresi geçti')).length;
    return `<button class="sinif-git" data-act="sinif-ac" aria-label="${sinifVar() ? 'Sınıfım' : 'Sınıfa gir'}"><span class="sg-ic" aria-hidden="true">🏫</span><span>${sinifVar() ? 'Sınıfım' : 'Sınıfa gir'}</span>${ac ? `<span class="sg-say">${ac}</span>` : ''}</button>`; };
  function sinifModal() {
    const s = A.st.sinif || {}, u = s.uyelik || [], p = A.st.profile || {}, V = A.st.veli || {}, L = sinifOdevler();
    const form = (u.length && !A.sinifEkle) ? `<button class="btn ghost" style="margin-top:10px" data-act="sinif-ekle">+ Başka bir sınıfa katıl</button>` : `<div class="sinif-form">
      <h3 style="margin:12px 0 4px">${u.length ? 'Başka bir sınıfa katıl' : 'Öğretmeninin verdiği kodla sınıfa gir'}</h3>
      <div class="field"><label for="f-sinif-kod">Sınıf kodu (6 harf)</label><input id="f-sinif-kod" class="sinif-kod-giris" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="8" placeholder="K7M2QX" value="${esc(A.sinifTaslak ? A.sinifTaslak.kod : '')}"></div>
      <div class="field"><label for="f-sinif-ad">Öğretmenin göreceği adın</label><input id="f-sinif-ad" autocomplete="off" maxlength="30" value="${esc(A.sinifTaslak ? A.sinifTaslak.ad : (p.name || ''))}"></div>
      ${V.pin ? `<div class="veli-onay-kutu"><b>👨‍👩‍👧 Velinin onayı</b><p class="sm muted" style="margin:4px 0 8px">Öğretmen senin adını, konulardaki ilerlemeni ve zorlandığın yerleri görecek. Bu yüzden velinin onay vermesi gerekiyor. Telefonu velinize verin.</p>
        <label class="aile-onay"><input type="checkbox" id="f-sinif-onay"> <span class="sm">Velisi olarak, çocuğumun adının ve öğrenme özetinin bu sınıfın öğretmeniyle paylaşılmasına onay veriyorum.</span></label>
        <div class="field"><label for="f-sinif-pin">Veli şifresi</label><input id="f-sinif-pin" class="pin-gizli" inputmode="numeric" maxlength="4" autocomplete="off"></div>
        <details class="aile-detay"><summary class="sm"><b>Öğretmen neyi görür?</b></summary><p class="sm muted" style="margin:6px 0 0">Yazılan ad, konulara göre ustalık, haftalık çalışma süresi ve XP, ilk denemede doğruluk, sık düşülen kavram yanılgıları, ön bilgi eksikleri; ödevlerde konu konu sonuç, süre ve çözümü görülen birkaç sorunun metni (uygulamanın ürettiği soru). Verilen cevaplar, veli bilgileri ve aile kodu gitmez. Sınıftan ayrılınca ya da öğretmen sınıfı silince kayıt silinir. Ayrıntılar <a href="gizlilik/" target="_blank" rel="noopener">gizlilik politikasında</a>.</p></details></div>
        <button class="btn" style="margin-top:10px;width:100%" data-act="sinif-katil" data-v="harita">Sınıfa katıl</button>`
      : `<div class="veli-onay-kutu"><b>👨‍👩‍👧 Önce velinin şifresi gerekli</b><p class="sm muted" style="margin:4px 0 8px">Sınıfa katılmak için velinin onay vermesi gerekiyor. Velinden <b>Veli</b> bölümünde bir şifre kurmasını iste, sonra buraya birlikte dönün.</p><button class="btn ghost" data-act="sinif-veliye">Veli bölümüne git</button></div>`}</div>`;
    const siniflar = u.map(x => { const od = L.filter(o => o.sinif_ad === x.sinif_ad && o.ogretmen === x.ogretmen);
      return `<div class="sinif-blok"><div class="sm"><b>🏫 ${esc(x.sinif_ad)}</b> · ${esc(x.ogretmen)}</div>${od.length ? od.map(o => odevSatir(o)).join('') : '<p class="sm muted" style="margin:6px 0">Şimdilik ödev yok. Öğretmenin ödev verince burada görünür.</p>'}</div>`; }).join('');
    return `<div class="scrim" data-act="close-modal"></div><div class="modal sinif-modal"><div class="row" style="align-items:center"><h2 class="grow" style="margin:0">🏫 ${u.length ? 'Sınıfım' : 'Sınıfa gir'}</h2><button class="btn ghost small" data-act="close-modal" aria-label="Kapat">✕</button></div>
      ${u.length ? siniflar : '<p class="muted" style="margin:8px 0 0">Öğretmenin Matematik Yolu kullanıyorsa sana 6 harfli bir sınıf kodu verir. Kodu girersen öğretmenin verdiği ödevler burada ve haritada görünür.</p>'}${form}</div>`;
  }
  // Sunucuda sınıf fonksiyonları kurulu mu? (kurulu değilse kart görünmez; yan etkisiz yoklama)
  let sinifKurulu = null;
  function sinifSunucuBak() {
    if (sinifKurulu !== null || !aileAyarli()) return; sinifKurulu = 'bakiliyor';
    rpc('sinif_uyeliklerim', { p_cihaz: 'yoklama', p_gizli: 'yoklama' }).then(() => { sinifKurulu = true; }, () => { sinifKurulu = false; })
      .then(() => { if (sinifKurulu && A.tab === 'veli' && A.veliAcik && A.view === 'home') render(); });
  }
  function sinifKart() {
    if (!aileAyarli()) return '';
    if (sinifKurulu !== true && !sinifVar()) { sinifSunucuBak(); return ''; }
    const s = A.st.sinif || {}, u = s.uyelik || [], p = A.st.profile || {};
    const liste = u.map(x => `<div class="row" style="gap:8px;align-items:center;margin:6px 0"><span class="grow sm">🏫 <b>${esc(x.sinif_ad)}</b> · ${esc(x.ogretmen)}</span><button class="btn ghost small" data-act="sinif-ayril" data-v="${esc(x.sinif)}">Ayrıl</button></div>`).join('');
    const form = `<div class="field"><label for="f-sinif-kod">Öğretmenin verdiği sınıf kodu</label><input id="f-sinif-kod" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="8" placeholder="ÖR. K7M2QX" value="${esc(A.sinifTaslak ? A.sinifTaslak.kod : '')}"></div>
      <div class="field"><label for="f-sinif-ad">Öğretmenin göreceği ad</label><input id="f-sinif-ad" autocomplete="off" maxlength="30" value="${esc(A.sinifTaslak ? A.sinifTaslak.ad : (p.name || ''))}"></div>
      <details class="aile-detay"><summary class="sm"><b>Öğretmen neyi görür?</b></summary><p class="sm muted" style="margin:6px 0 0">Yazdığınız ad, konulara göre ustalık, bu haftaki çalışma süresi ve XP, ilk denemede doğruluk, öğretmenin verdiği ödevlerde konu konu sonuç, süre, düştüğü yanılgılar ve çözümünü gördüğü birkaç sorunun metni (uygulamanın ürettiği soru; çocuğun verdiği cevap gitmez), sık düştüğü kavram yanılgıları ve ön bilgi eksikleri. Verdiği cevaplar, veli bilgileriniz ve aile kodunuz gitmez. Sınıftan ayrıldığınızda ya da öğretmen sınıfı sildiğinde kayıt silinir; 13 ay kullanılmayan kayıt kendiliğinden silinir. Ayrıntılar <a href="gizlilik/" target="_blank" rel="noopener">gizlilik politikasında</a>.</p></details>
      <label class="aile-onay"><input type="checkbox" id="f-sinif-onay"> <span class="sm">Velisi olarak, çocuğumun adının ve öğrenme özetinin bu sınıfın öğretmeniyle paylaşılmasına onay veriyorum.</span></label>
      <button class="btn grow" style="margin-top:8px" data-act="sinif-katil">Sınıfa katıl</button>`;
    const eski = u.some(x => x.riza && x.riza !== SINIF_RIZA);
    const yenile = eski ? `<div class="veli-onay-kutu" style="margin:8px 0"><b>Onayınızı güncelleyin</b><p class="sm muted" style="margin:4px 0 8px">Öğretmen artık ödevlerde çocuğunuzun konu konu sonucunu, süresini, düştüğü yanılgıları ve çözümünü gördüğü birkaç sorunun metnini de görebilir (çocuğun verdiği cevap gitmez). Onay vermezseniz öğretmen yalnız eskisi gibi özeti görür.</p>
      <label class="aile-onay"><input type="checkbox" id="f-sinif-onay2"> <span class="sm">Velisi olarak, ödev ayrıntılarının da öğretmenle paylaşılmasına onay veriyorum.</span></label><button class="btn small" style="margin-top:6px" data-act="sinif-riza">Onayı güncelle</button></div>` : '';
    return `<div class="card" style="margin-top:12px"><b>🏫 Öğretmenin sınıfı</b>${yenile}
      <p class="muted sm" style="margin:6px 0 8px">${u.length ? 'Öğretmen, çocuğunuzun konu ilerlemesini ve zorlandığı yerleri sınıf panelinde görüyor.' : 'Öğretmeniniz Matematik Yolu sınıf paneli kullanıyorsa size bir sınıf kodu verir. Kodu girince öğretmen çocuğunuzun nerede zorlandığını görür ve derste ona göre destek olur.'}</p>
      ${liste}${u.length && !A.sinifEkle ? '<button class="btn ghost small" data-act="sinif-ekle">+ Başka sınıf kodu gir</button>' : form}</div>`;
  }
  function testLigKart() {
    if (!tlPlay() || !aileAyarli()) return '';
    const acik = !(A.st.settings && A.st.settings.testLig === false);
    return `<div class="card" style="margin-top:12px"><b>🏆 Gerçek lig</b><p class="sm" style="margin:6px 0">${acik ? `Uygulamayı Google Play'den kuran çocuklar Lig sekmesinde 20 kişilik haftalık gruplarda yarışır. Çocuğunuz gerçek adıyla değil, hazır listeden seçtiği rumuzla görünür${tlAd() ? ` (<b>${esc(tlAd())}</b>)` : ''}; yanında yalnız bu haftaki XP'si yazar.` : 'Kapalı. Lig sekmesinde örnek (demo) rakipler görünür.'}</p>
      <button class="btn small ${acik ? 'ghost' : ''}" data-act="${acik ? 'tl-kapat' : 'tl-ac'}">${acik ? 'Ligden çık' : 'Lige katıl'}</button></div>`;
  }
  function tlSecKart() {
    if (!tlKatilabilir() || tlAd()) return '';
    const o = A.tlOneri || (A.tlOneri = tlOner());
    return `<div class="card" style="margin-bottom:12px;text-align:center"><b>🏆 Lige hoş geldin!</b><p class="sm" style="margin:6px 0 10px">Her hafta gerçek oyuncularla yarışacaksın. Ligde seni bu rumuzla görecekler, birini seç:</p>
      <div class="list">${o.map(x => `<button class="btn ghost" data-act="tl-sec" data-v="${esc(x)}">${tlEmoji(x)} ${esc(x)}</button>`).join('')}</div>
      <button class="btn small ghost" style="margin-top:8px" data-act="tl-yeni">🔄 Başka öneriler</button><p class="muted sm" style="margin:8px 0 0">Gerçek adın ligde görünmez.</p></div>`;
  }
  const epostaKimlik = () => { if (!A.st.eposta || !A.st.eposta.cihaz) A.st.eposta = { cihaz: epostaRastgele(18), gizli: epostaRastgele(24) }; return A.st.eposta; };
  // Veli alanı açılınca bir kez: fonksiyon kurulu mu, adres onaylandı mı?
  function epostaBak() {
    if (!aileAyarli()) return;
    const e = A.st.eposta, g = e && e.cihaz ? { is: 'durum', cihaz: e.cihaz, gizli: e.gizli } : { is: 'durum' };
    epostaCagir(g).then(r => {
      const once = epostaKurulu; epostaKurulu = !!(r && r.kurulu);
      if (e && e.durum && r && r.kurulu) {
        if (!r.var) delete A.st.eposta.durum; else { e.durum = r.onayli ? 'onayli' : 'bekliyor'; e.eposta = r.eposta; }
        E.save(A.st);
      }
      if (A.tab === 'veli' && A.veliAcik && A.view !== 'lesson' && (once !== epostaKurulu || e)) render();
    }).catch(() => { });
  }
  // Ders sonunda ve açılışta: onaylı adres varsa ve bu hafta çalışıldıysa raporu yükle (en çok 3 saatte bir)
  function epostaRaporYukle(zorla) {
    const e = A.st.eposta; if (!aileAyarli() || !e || e.durum !== 'onayli' || !A.st.profile) return;
    if (!zorla && e.yuklendi && Date.now() - e.yuklendi < 3 * 3600e3) return;
    const R = E.parentReport(A.st); if (!R.lessons) return;
    epostaCagir({ is: 'rapor', cihaz: e.cihaz, gizli: e.gizli, rapor: R.text }).then(r => {
      if (r && r.ok) { e.yuklendi = Date.now(); E.save(A.st); }
      else if (r && (r.hata === 'yok' || r.hata === 'onaysiz')) { e.durum = r.hata === 'yok' ? undefined : 'bekliyor'; E.save(A.st); }
    }).catch(() => { });
  }
  function epostaKart() {
    if (!aileAyarli() || epostaKurulu !== true) return '';
    const e = A.st.eposta || {};
    if (e.durum === 'onayli' && !A.epostaDegis) return `<div class="card eposta-kart"><b>📬 Haftalık rapor e-postası açık</b>
      <p class="muted sm" style="margin:6px 0 8px">Her pazar akşamı <b>${esc(e.eposta || '')}</b> adresine gidiyor. Çocuğunuzun çalışmadığı haftalarda e-posta gönderilmez.</p>
      <div class="row" style="gap:8px"><button class="btn ghost small grow" data-act="eposta-degis">✏️ Adresi değiştir</button><button class="btn ghost small grow" data-act="eposta-sil">🛑 Raporları durdur</button></div></div>`;
    if (e.durum === 'bekliyor' && !A.epostaDegis) return `<div class="card eposta-kart"><b>📩 Onay e-postası gönderildi</b>
      <p class="muted sm" style="margin:6px 0 8px"><b>${esc(e.eposta || '')}</b> adresine bir bağlantı gönderdik. Bağlantıya dokunduğunuzda haftalık raporlar başlar. Gelmediyse gereksiz (spam) klasörüne bakın.</p>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn small grow" data-act="eposta-yenile">🔄 Onayladım</button><button class="btn ghost small grow" data-act="eposta-degis">✏️ Adresi değiştir</button><button class="btn ghost small grow" data-act="eposta-sil">🗑️ Adresi sil</button></div></div>`;
    return `<div class="card eposta-kart"><b>📬 Haftalık raporu e-postanıza gönderelim mi?</b>
      <p class="muted sm" style="margin:6px 0 8px">Her pazar akşamı çocuğunuzun güçlü ve zorlandığı konuları, düştüğü tuzakları ve gelecek hafta için bir öneriyi gönderelim. Reklam ya da tanıtım e-postası göndermeyiz.</p>
      <div class="field"><label for="f-eposta">E-posta adresiniz</label><input id="f-eposta" type="email" inputmode="email" autocomplete="email" placeholder="ornek@eposta.com" maxlength="254" value="${esc(A.epostaTaslak || '')}"></div>
      <details class="aile-detay"><summary class="sm"><b>Neler saklanır?</b></summary><p class="sm muted" style="margin:6px 0 0">Saklanan: e-posta adresiniz, çocuğunuzun uygulamadaki adı ve gönderilmeyi bekleyen haftalık rapor metni (gönderilince silinir). Sunucu Frankfurt'ta (Supabase); e-postalar bir e-posta gönderim hizmetiyle iletilir. Onaylanmayan adres 7 günde silinir. «Raporları durdur» ya da her e-postadaki bağlantıyla adresiniz hemen silinir. Ayrıntılar <a href="gizlilik/" target="_blank" rel="noopener">gizlilik politikasında</a>.</p></details>
      <label class="aile-onay"><input type="checkbox" id="f-eposta-onay"> <span class="sm">Velisi olarak, haftalık raporun bu adrese gönderilmesine ve bunun için adresimin saklanmasına onay veriyorum.</span></label>
      <div class="row" style="gap:8px;margin-top:8px"><button class="btn grow" data-act="eposta-kaydet">Onay e-postası gönder</button>${A.epostaDegis ? '<button class="btn ghost" data-act="eposta-vazgec">Vazgeç</button>' : ''}</div></div>`;
  }

  function bildirimKart() {
    const b = bil(), destek = bilDestek(), ios = /iphone|ipad/i.test(navigator.userAgent), izinYok = destek && Notification.permission === 'denied';
    const chip = (act, t, on, dis) => `<button class="chip ${on ? 'on' : ''}" data-act="${act}" data-v="${t}" ${dis ? 'disabled' : ''}>${t.replace(':', '.')}</button>`;
    return `<div class="card bil-kart" style="margin-top:14px"><b>🔔 Hatırlatma bildirimleri</b>
      <p class="muted sm" style="margin:6px 0 10px">Çocuğunuz o gün hiç ders yapmadıysa telefona kısa ve nazik bir hatırlatma gider: okul sonrası ve yatmadan önce. <b>Günde en fazla 2</b>, saat 20.30'dan sonra hiç. Ders yapılan gün bildirim gitmez.</p>
      ${!destek ? `<div class="speech sm">${ios ? "iPhone'da bildirim için önce Safari'de <b>Paylaş → Ana Ekrana Ekle</b> ile uygulamayı ekleyin, sonra ana ekrandaki simgeden açıp buraya gelin." : 'Bu tarayıcı bildirimi desteklemiyor. Chrome ile açıp ana ekrana eklemeyi deneyin.'}</div>`
      : izinYok ? `<div class="speech sm">Bildirim izni kapalı. Telefonun <b>Ayarlar → Uygulamalar → Bildirimler</b> bölümünden Matematik Yolu (ya da Chrome) için izni açın.</div>`
      : `<div class="bil-satir"><span class="sm"><b>Okul sonrası</b></span><div class="themes">${BIL_SAAT1.map(t => chip('bil-saat1', t, b.saat1 === t)).join('')}</div></div>
      <div class="bil-satir"><span class="sm"><b>Yatmadan önce</b></span><div class="themes">${BIL_SAAT2.map(t => chip('bil-saat2', t, b.saat2 === t, dkS(t) < dkS(b.saat1) + 60)).join('')}</div></div>
      ${b.acik ? `<button class="btn ghost small" data-act="bil-kapat">🔕 Bildirimleri kapat</button> <button class="btn ghost small" data-act="bil-dene">Deneme bildirimi</button>` : '<button class="btn small" data-act="bil-ac">🔔 Bildirimleri aç</button>'}`}
      <p class="muted sm" style="margin:10px 0 0">Saklanan: yalnız bu telefonun bildirim adresi, seçtiğiniz saatler, son ders günü ve seri sayısı. İsim ya da telefon numarası saklanmaz. Kapatınca sunucudan silinir.</p></div>`;
  }

  function viewParent() {
    if (!A.veliAcik) return veliKapisi();
    if (!A._epostaBakildi) { A._epostaBakildi = true; setTimeout(epostaBak, 0); }
    const p = A.st.profile || {}, R = E.parentReport(A.st), txt = R.text;
    const phone = String(p.parentPhone || '').replace(/\D/g, ''), intl = phone.startsWith('90') ? phone : phone.startsWith('0') ? '9' + phone : phone.length === 10 ? '90' + phone : phone;
    const wa = `https://wa.me/${intl}?text=${encodeURIComponent(txt)}`, tg = `https://t.me/share/url?url=${encodeURIComponent('Matematik Yolu')}&text=${encodeURIComponent(txt)}`, mail = `mailto:${encodeURIComponent(p.parentEmail || '')}?subject=${encodeURIComponent('Matematik Yolu – Haftalık Rapor: ' + (p.name || ''))}&body=${encodeURIComponent(txt)}`;
    return `${topbar()}<div class="scroll">${bant('b-veli', 'Veli Raporu', `${esc(p.name || 'Çocuğunuz')} · bu hafta ${R.mins} dk · ${R.daysActive}/7 gün`, '<span class="bant-kupa">📊</span>', '<button class="chip bant-chip" data-act="veli-kilitle" aria-label="Veli alanını kilitle">🔒 Kilitle</button>')}
      <div class="kv" style="margin-bottom:12px"><div class="card"><span class="muted sm">Bu hafta</span><b>${R.mins} dk</b></div><div class="card"><span class="muted sm">Doğruluk</span><b>%${R.acc}</b></div><div class="card"><span class="muted sm">Aktif gün</span><b>${R.daysActive}/7</b></div><div class="card"><span class="muted sm">Çözülen soru</span><b>${R.qn}</b></div></div>
      ${veliGorsel(R)}
      <details class="card rmetin"><summary><b>📝 Gönderilecek mesaj metni</b> <span class="muted sm">(WhatsApp/e-posta ile bu gider)</span></summary><pre class="report">${esc(txt)}</pre></details>
      <div class="share" style="margin-top:12px"><a class="btn wa" href="${wa}" target="_blank" rel="noopener">WhatsApp</a><a class="btn tg" href="${tg}" target="_blank" rel="noopener">Telegram</a><a class="btn ghost" href="${mail}">E-posta</a><button class="btn ghost" data-act="copy">Kopyala</button></div>
      ${epostaKart()}
      ${izinKart()}
      ${aileKart()}
      ${pilotKart()}
      ${sinifKart()}
      ${testLigKart()}
      ${CL && CL.oturum ? cloudCard() : ''}
      ${bildirimKart()}
      ${A.veliDuzenle ? veliBilgiFormu(p) : `<div class="card" style="margin-top:14px"><b>Veli: ${esc(p.parentName || '—')}</b><div class="muted sm">📞 ${esc(p.parentPhone || 'telefon eklenmedi')} · ✉️ ${esc(p.parentEmail || 'e-posta eklenmedi')}</div><button class="btn ghost small" style="margin-top:10px" data-act="edit-profile">Bilgileri düzenle</button>
      <p class="muted sm" style="margin:10px 0 0">Raporu yukarıdaki düğmelerle istediğiniz an paylaşabilirsiniz.${epostaKurulu === true ? ' Her hafta kendiliğinden gelmesi için «Haftalık rapor e-postası» kartını kullanın.' : ''}</p></div>`}
      <div class="card" style="margin-top:14px"><b>Tehlikeli bölge</b><p class="muted sm" style="margin:6px 0 10px">Çocuğun bütün ilerlemesi, rozetleri, veli bilgileri ve veli şifresi bu cihazdan silinir. Geri alınamaz.</p><button class="btn ghost small" data-act="reset" style="color:var(--bad-ink)">Tüm verileri sıfırla</button></div></div>${nav()}`;
  }

  /* ---------------- Beceri sayfası (modal) ---------------- */
  function skillModal(id) {
    const s = SKILL[id], sk = A.st.skills[id], th = THEMES.find(t => t.id === s.theme), m = E.eff(sk), cr = E.crowns(m), un = unlocked(s);
    return `<div class="scrim" data-act="close-modal"></div><div class="modal"><div class="row"><div class="grow"><span class="tag">${bolgeAd(th.id)} · ${esc(th.title)}</span><h2 style="margin-top:6px">${esc(s.title)}</h2></div><div style="font-size:40px">${th.icon}</div></div>
      <div class="row" style="margin:12px 0"><div class="grow"><div class="bar"><i style="width:${Math.round(m * 100)}%;background:var(--${th.color})"></i></div></div><b>${'⭐'.repeat(cr) || '☆'}</b></div>
      <p class="muted sm" style="margin:0 0 14px">Ustalık: %${Math.round(m * 100)} · ${sk.n} soru · 📗 ${th.book}. Kitap, ${th.no}. Tema</p>
      ${un ? `<div class="list"><button class="btn" data-act="start" data-v="${id}">${sk.n ? 'Derse devam' : 'Derse başla'} · +XP</button><button class="btn ghost" data-act="learn" data-v="${id}">📖 Önce konu anlatımı</button></div>` : `<div class="speech">🔒 Bu beceri, bir önceki beceriyi bitirince açılır. Okulda bu konuya geçtiysen "Atla" ile hemen başlayabilirsin.</div><div class="list" style="margin-top:12px"><button class="btn accent" data-act="start" data-v="${id}">Atla ve başla</button></div>`}
    </div>`;
  }

  /* ---------------- Konu anlatım kartı ---------------- */
  function cardHTML(id, fmt, act = 'fmt') {
    const s = SKILL[id], c = s.cards[fmt];
    let body = '';
    if (fmt === 'gorsel') body = `<p>${parcala(c.text)}</p><div class="visbox cizim">${c.vis()}</div>`;
    if (fmt === 'hikaye') body = `<div class="row" style="align-items:flex-start">${mascot('happy', 56)}<p class="grow">${parcala(c)}</p></div>`;
    if (fmt === 'adim') body = `${DERS_SAHNE[id] ? `<div class="visbox ders-sahne" data-sahne="${id}">${DERS_SAHNE[id](0)}</div>` : ''}<ol>${c.map(x => `<li class="dp">${x}</li>`).join('')}</ol>`;
    // Kısa ve net kartın altında konunun şekli de durur (07.11.2026, proje sahibi: kart tek satır kalıp ekranın çoğu boş görünüyordu)
    if (fmt === 'kural') { let sek = ''; try { sek = s.cards.gorsel && s.cards.gorsel.vis ? s.cards.gorsel.vis() : ''; } catch (e) { } body = `<div class="rule">${parcala(c)}</div>${sek ? `<div class="visbox kural-sekil">${sek}</div>` : ''}`; }
    const rec = E.formatRank(A.st)[0];
    if (fmt === 'gorsel' || (fmt === 'adim' && DERS_SAHNE[id])) body = `<div class="lcard-govde f-${fmt}">${body}</div>`;
    return `<div class="lcard"><div class="ftabs">${Object.entries(FORMATS).map(([k, f]) => `<button class="chip ${k === fmt ? 'on' : ''}" data-act="${act}" data-v="${k}">${f.icon} ${f.name}${rec.f === k && rec.n >= 2 ? ' ★' : ''}</button>`).join('')}</div>
      <div class="row" style="justify-content:space-between;margin-bottom:4px"><h3>${esc(s.title)}</h3><button class="chip" data-act="say-card" data-v="${fmt}" data-s="${id}">▶️ Pi anlatsın</button></div>${body}</div>`;
  }
  const explainModal = (id, f) => `<div class="scrim" data-act="close-modal"></div><div class="modal">${cardHTML(id, f, 'fmt-modal')}<button class="btn" data-act="close-modal">Tamam, anladım</button></div>`;
  const confirmModal = (title, body, yes, yesT, noT) => `<div class="scrim" data-act="close-modal"></div><div class="modal"><div class="row" style="align-items:flex-start">${mascot('think', 64)}<div class="grow"><h2 style="font-size:21px">${title}</h2><p class="muted" style="margin:6px 0 14px;font-weight:700">${body}</p></div></div><div class="list"><button class="btn" data-act="close-modal">${noT}</button><button class="btn ghost" style="color:var(--bad)" data-act="${yes}">${yesT}</button></div></div>`;
  const cardText = (id, fmt) => { const c = SKILL[id].cards[fmt]; return fmt === 'gorsel' ? c.text : fmt === 'adim' ? c.join('. ') : c; };

  /* ---------------- Ders ekranı ---------------- */
  function viewLesson() {
    const ses = A.ses, q = A.q;
    const pct = ses.mode === 'speed' ? 100 * (1 - Math.max(0, ses.left) / 60) : Math.min(100, 100 * ses.i / ses.len);
    const head = `<div class="lhead"><button class="x" data-act="quit" aria-label="Çık">✕</button><div class="prog"><i style="width:${pct}%;${ses.mode === 'speed' ? 'background:var(--accent)' : ''}"></i></div>${ses.mode === 'speed' ? `<div class="timer">${Math.max(0, Math.ceil(ses.left))} sn</div>` : ses.mode === 'exam' ? `<div class="combo" style="color:var(--brand)">🏆 ${Math.min(ses.i + 1, ses.len)}/${ses.len}</div>` : ''}</div>${ses.streak >= 2 && ses.mode !== 'speed' ? `<div class="kombo ${ses.streak >= 5 ? 'hot' : ''}">⚡ KOMBO x${ses.streak}</div>` : ''}`;
    if (ses.showCard) {
      return `<div class="lesson">${head}<div class="lbody"><div class="row" style="margin:0 0 6px">${piKonus(100)}<div class="speech grow">Önce sana bu konuyu <b>${FORMATS[ses.format].name.toLocaleLowerCase('tr-TR')}</b> anlatayım. Olmazsa başka türlü anlatırım!</div></div>${cardHTML(ses.skill, ses.format)}</div>
        <div class="lfoot"><button class="btn ghost" style="flex:1" data-act="other-fmt">🔄 Başka türlü</button><button class="btn" style="flex:1.3" data-act="card-ok">Anladım!</button></div></div>`;
    }
    const s = SKILL[q.skill];
    let ans = '';
    if (q.type === 'match') ans = matchBoard(q);
    else if (q.type === 'kes') ans = kesBoard(q);
    else if (q.type === 'olc') ans = olcBoard(q);
    else if (q.type === 'graf') ans = grafBoard(q);
    else if (q.type === 'tablo') ans = tabloBoard(q);
    else if (q.type === 'kur') ans = kurBoard(q);
    else if (q.type === 'input') ans = `<div class="inbox"><div class="val ${A.input ? '' : 'empty'}">${A.input ? esc(A.input) : '?'}</div>${q.unit ? `<div class="unit">${esc(q.unit)}</div>` : ''}</div><div class="pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'].map(k => `<button data-act="key" data-v="${k}" ${A.fb ? 'disabled' : ''}>${k}</button>`).join('')}</div>`;
    else {
      const cls = q.type === 'tf' || q.hata === 'kim' ? 'tf' : q.type === 'cmp' ? 'cmp' : q.hata === 'bul' ? 'defter-sec' : '';
      const cmp = q.type === 'cmp' ? `<div class="cmpline"><span>${q.cmp[0]}</span><span class="cmpbox">${A.sel !== null ? q.options[A.sel].t.replace('<', '&lt;').replace('>', '&gt;') : '?'}</span><span>${q.cmp[1]}</span></div>` : '';
      const grid = q.grid ? `<div class="pgrid">${q.grid.map(r => `<div class="pcell">${r[0]}</div><div class="pcell ${r[1] === '?' ? 'miss' : ''}">${r[1] === '?' ? (A.sel !== null ? q.options[A.sel].t : '?') : r[1]}</div>`).join('')}</div>` : '';
      ans = grid + cmp + (q.hata === 'bul' ? `<div class="dad">✏️ ${esc(U.wk(q.ad, 'in'))} defteri</div>` : '') + `<div class="opts ${cls} ${q.cards ? 'cards' : ''}">${q.options.map((o, i) => { let c = ''; if (A.fb && A.fb.tahmin) { if (i === A.sel) c = 'sel'; } else if (A.fb) { if (o.ok) c = 'right'; else if (i === A.sel) c = 'wrong'; } else if (i === A.sel) c = 'sel'; const t = q.type === 'cmp' ? o.t.replace('<', '&lt;').replace('>', '&gt;') : o.t; const el = (A.elenen || []).includes(i); if (el && !(A.fb && o.ok)) c = 'elendi'; return `<button class="opt ${c}" data-act="opt" data-v="${i}" ${A.fb || el ? 'disabled' : ''}>${q.type === 'mc' && !q.hata ? `<span class="k">${i + 1}</span>` : ''}<span>${t}</span></button>`; }).join('')}</div>`;
    }
    const ready = q.type === 'input' ? A.input.length > 0 : q.type === 'match' ? false : q.type === 'tablo' ? A.tb.every(Boolean) : q.type === 'kur' ? E.ATOLYE.kurGecerli(q, A.kur) : q.type === 'kes' ? (q.model === 'line' ? A.kes.konum !== null : A.kes.on.some(Boolean)) : q.type === 'olc' ? A.olc.aci > 0 : q.type === 'graf' ? A.graf.every(x => x > 0) : A.sel !== null;
    const isNew = A.ses.mode === 'lesson' && A.st.skills[q.skill].lessons === 0 && A.ses.i < 3 && !q.rescue;
    const badge = q.temel ? `<div class="temel-not">🔎 <b>Kısa bir kontrol (${q.temel.sira}/${E.TEMEL_SORU})</b>: «${esc(SKILL[q.temel.pre].title)}» konusundan. «${esc(SKILL[q.temel.sk].title)}» konusunun temeline bakıyoruz.</div>` : isNew ? '<span class="tag new">✨ YENİ KONSEPT</span>' : q.exam ? '<span class="tag">🏆 Bölge sınavı</span>' : q.rescue ? '<div class="rescue-note">💪 Hadi bir daha deneyelim! Bu soru aynı konudan, biraz daha kolay.</div>' : q.hata ? '<span class="tag hata">🔍 Hata Avcısı</span>' : q.atolye ? `<span class="tag atolye">🧩 Problem Atölyesi · ${q.atolye.no || 1}. problem</span>` : q.review ? '<span class="tag ok">⏰ Tekrar sorusu</span>' : q.replay ? '<span class="tag warm">🕵️ Eski hatan</span>' : q.ref ? '<span class="tag">📗 Kitaptaki soru tipinden</span>' : '';
    const hint = A.showHint ? `<div class="hintbox">💡 ${ampulIpucu(q)}${q.ipucuGorsel || ''}</div>` : '';
    return `<div class="lesson">${head}<div class="lbody" id="lbody">${badge}<div class="muted sm" style="font-weight:800;margin-top:6px">${esc(s.title).toLocaleUpperCase('tr-TR')} · ${'●'.repeat(q.level)}${'○'.repeat(3 - q.level)}</div>
      ${q.atolye ? atolyePanel(q) : ''}<div class="dsol"><div class="qrow">${piKonus(104, 'say-q')}<div class="qprompt balon">${q.prompt} <button class="say" data-act="say-q" aria-label="Soruyu oku">🔊</button></div></div>${hint}${q.visual ? `<div class="visbox">${q.visual}</div>` : ''}${q.defter ? defterHTML(q) : ''}</div><div class="dsag">${A.ikinci && !A.fb ? `<div class="ikinci"><b>🤔 Bir daha düşün!</b>${A.ikinci.once ? ` <span class="muted sm">(Önceki cevabın: ${esc(A.ikinci.once)})</span>` : ''}<div>💡 ${A.ikinci.ipucu}</div></div>` : ''}${ans}</div></div>
      ${A.fb || q.type === 'match' ? '' : `<div class="lfoot">${ses.mode !== 'speed' && ses.mode !== 'olcme' ? `<button class="btn ghost hintb" data-act="hint" aria-label="İpucu">💡</button>` : ''}<button class="btn ${ready ? 'ok' : ''}" data-act="check" ${ready ? '' : 'disabled'}>Kontrol et</button></div>`}
      ${A.fb ? feedbackSheet() : ''}</div>`;
  }

  /* ---------- Anla tablosu: her bilgi satırında Verilen / Önce bul / Sorulan düğmeleri (sürükle-bırak yok, tek dokunuş) ---------- */
  function tabloBoard(q) {
    const AD = E.ATOLYE.TABLO_AD, ic = { v: '📥', a: '🔧', s: '🎯' };
    return `<div class="tablo">${q.satirlar.map((r, i) => { const sec = A.tb[i], dur = A.fb ? (A.fb.ok || sec === r.d ? 'dogru' : 'yanlis') : '';
      return `<div class="tsatir ${dur}"><div class="tmetin">${r.t}${A.fb && sec !== r.d ? ` <small>→ ${AD[r.d]}</small>` : ''}</div><div class="tsec">${['v', 'a', 's'].map(d => `<button class="${sec === d ? 'on' : ''} t${d}" data-act="tb" data-v="${i}:${d}" ${A.fb ? 'disabled' : ''} aria-pressed="${sec === d}">${ic[d]} ${AD[d]}</button>`).join('')}</div></div>`; }).join('')}</div>`;
  }
  /* ---------- Kartlarla işlem kur: sayı kartı bir kez, işlem kartları sınırsız; değer kodla hesaplanır ---------- */
  const kurMetin = (q, t) => t.map(x => /^n\d+$/.test(x) ? U.fmtN(q.kartlar[+x.slice(1)]) : x).join(' ').replace(/\( /g, '(').replace(/ \)/g, ')');
  function kurBoard(q) {
    const kul = new Set(A.kur.filter(x => /^n\d+$/.test(x))), dis = !!A.fb, gec = E.ATOLYE.kurGecerli(q, A.kur);
    const deger = gec ? E.ATOLYE.sayiYaz(E.ATOLYE.ifadeHesapla(E.ATOLYE.kurIfade(q, A.kur))) : null;
    return `<div class="kur"><div class="kifade ${A.kur.length ? '' : 'bos'}">${A.kur.length ? esc(kurMetin(q, A.kur)) : 'Kartlara dokunarak işlemi kur 👇'}${A.fb && deger !== null ? ` <b>= ${deger}</b>` : ''}</div>
      <div class="kkart">${q.kartlar.map((k, i) => `<button class="ksayi" data-act="kur-k" data-v="${i}" ${dis || kul.has('n' + i) ? 'disabled' : ''}>${U.fmtN(k)}</button>`).join('')}</div>
      <div class="kop">${['+', '−', '×', '÷', '(', ')'].map(o => `<button data-act="kur-o" data-v="${o}" ${dis ? 'disabled' : ''}>${o}</button>`).join('')}<button data-act="kur-sil" ${dis || !A.kur.length ? 'disabled' : ''} aria-label="Son kartı sil">⌫</button></div>
      <div class="kes-not">Her sayı kartını bir kez kullanabilirsin. İstersen parantez kullan.</div></div>`;
  }

  /* ---------- Parmakla kesir: böl, boya, sayı doğrusunda göster ---------- */
  function kesBoard(q) {
    const K = A.kes, fb = A.fb, P = K.parca, b = K.on.filter(Boolean).length, [n, d] = q.hedef;
    const dis = fb ? 'disabled' : '';
    if (q.model === 'line') {
      const N = d * q.ust, W = 320, x0 = 22, x1 = W - 22, dx = (x1 - x0) / N, y = 62;
      let g = `<line x1="${x0 - 8}" y1="${y}" x2="${x1 + 8}" y2="${y}" class="kl-ana"/>`;
      for (let k = 0; k <= N; k++) {
        const x = x0 + k * dx, tam = k % d === 0, cls = fb && k === n ? 'dogru' : fb && k === K.konum && !fb.ok ? 'yanlis' : k === K.konum ? 'sec' : '';
        g += `<line x1="${x}" y1="${y - (tam ? 16 : 10)}" x2="${x}" y2="${y + (tam ? 16 : 10)}" class="kl-cizgi ${tam ? 'tam' : ''}"/>`;
        if (tam) g += `<text x="${x}" y="${y + 38}" class="kl-yazi">${k / d}</text>`;
        if (cls) g += `<g class="kl-pin ${cls}"><circle cx="${x}" cy="${y - 30}" r="11"/><path d="M${x - 7},${y - 24} L${x},${y - 6} L${x + 7},${y - 24} Z"/></g>`;
        g += `<rect x="${x - dx / 2}" y="${y - 46}" width="${dx}" height="92" class="kl-hedef" ${fb ? '' : `data-act="kes-nokta" data-v="${k}"`}><title>${k}. çizgi</title></rect>`;
      }
      return `<div class="kes"><svg class="kes-svg" viewBox="0 0 ${W} 112" style="min-height:150px" role="group" aria-label="Sayı doğrusu: 0 ile ${q.ust} arası, her birlik ${d} eş aralık">${g}</svg>
        <div class="kes-not">${K.konum === null ? 'Doğru çizgiye dokun 👆' : `Seçtiğin yer: 0'dan <b>${K.konum}</b> aralık sonra`}</div></div>`;
    }
    let shape = '';
    if (q.model === 'pie') {
      const R = 92, c = 100;
      if (P === 1) shape = `<circle cx="${c}" cy="${c}" r="${R}" class="kd ${K.on[0] ? 'on' : ''}" ${dis ? '' : 'data-act="kes-dilim" data-v="0"'}/>`;
      else for (let i = 0; i < P; i++) {
        const a0 = (-90 + 360 * i / P) * Math.PI / 180, a1 = (-90 + 360 * (i + 1) / P) * Math.PI / 180;
        shape += `<path d="M${c},${c} L${(c + R * Math.cos(a0)).toFixed(2)},${(c + R * Math.sin(a0)).toFixed(2)} A${R},${R} 0 ${P === 2 ? 0 : 0} 1 ${(c + R * Math.cos(a1)).toFixed(2)},${(c + R * Math.sin(a1)).toFixed(2)} Z" class="kd ${K.on[i] ? 'on' : ''}" ${dis ? '' : `data-act="kes-dilim" data-v="${i}"`}/>`;
      }
      shape = `<svg class="kes-svg pie" viewBox="0 0 200 200" role="group" aria-label="${P} dilimli daire, ${b} dilim boyalı">${shape}</svg>`;
    } else {
      const W = 320, w = (W - 8) / P;
      for (let i = 0; i < P; i++) shape += `<rect x="${(4 + i * w).toFixed(2)}" y="4" width="${w.toFixed(2)}" height="112" rx="6" class="kd ${K.on[i] ? 'on' : ''}" ${dis ? '' : `data-act="kes-dilim" data-v="${i}"`}/>`;
      shape = `<svg class="kes-svg kbar" viewBox="0 0 ${W} 120" role="group" aria-label="${P} parçalı şerit, ${b} parça boyalı">${shape}</svg>`;
    }
    const step = q.parca ? '' : `<div class="kes-adim"><button class="btn ghost" data-act="kes-parca" data-v="-1" ${dis || P <= 1 ? 'disabled' : ''} aria-label="Dilim azalt">−</button><div><b>${P}</b><small>${q.model === 'pie' ? 'dilim' : 'parça'}</small></div><button class="btn ghost" data-act="kes-parca" data-v="1" ${dis || P >= 12 ? 'disabled' : ''} aria-label="Dilim artır">+</button></div>`;
    const oku = q.denk || !q.parca ? `Boyadığın: <span class="kes-fr">${U.fr(b, P)}</span>` : `Boyalı parça: <b>${b}</b>`;
    return `<div class="kes">${step}${shape}<div class="kes-not">${oku}</div></div>`;
  }

  /* ---------- Açıölçerle açı çiz (type 'olc') ---------- */
  const olcEkran = (q, m) => q.taban === 'sag' ? m : 180 - m; // sabit koldan ölçülen ↔ ekran açısı (iki yönde aynı)
  const olcIc = (q) => V.olcer({ taban: q.taban, aci: A.olc.aci, tutamak: !A.fb, icerik: true, yanlis: !!(A.fb && !A.fb.ok), dogru: A.fb && !A.fb.ok ? q.hedef : null });
  function olcBoard(q) {
    const dis = A.fb ? 'disabled' : '';
    return `<div class="kes"><svg class="olc-svg" id="olc-svg" viewBox="0 0 300 172" role="group" aria-label="Açıölçer. Sabit kol ${q.taban === 'sag' ? 'sağa' : 'sola'} bakıyor. Turuncu noktayı sürükleyerek ikinci kolu çevir.">${olcIc(q)}</svg>
      <div class="kes-adim"><button class="btn ghost" data-act="olc-adim" data-v="5" ${dis} aria-label="Kolu sola çevir">◀</button><div><b>5°</b><small>ince ayar</small></div><button class="btn ghost" data-act="olc-adim" data-v="-5" ${dis} aria-label="Kolu sağa çevir">▶</button></div>
      <div class="kes-not">${A.fb ? '' : A.olc.aci > 0 ? 'Çizgiyi kontrol et, sonra «Kontrol et» 👍' : 'Turuncu noktayı sürükle 👆'}</div></div>`;
  }
  function olcKonum(sv, e) {
    const q = A.q; if (!q || q.type !== 'olc' || A.fb) return;
    const pt = sv.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const p = pt.matrixTransform(sv.getScreenCTM().inverse());
    let t = Math.atan2(158 - p.y, p.x - 150) * 180 / Math.PI; if (t < 0) t = p.x >= 150 ? 0 : 180;
    const m = olcEkran(q, Math.round(t / 5) * 5); if (m === A.olc.aci) return;
    A.olc.aci = m; tone(380 + m * 3, .04, 'triangle', 0, .07); sv.innerHTML = olcIc(q);
  }
  document.addEventListener('pointerdown', (e) => { const sv = e.target.closest && e.target.closest('#olc-svg'); if (!sv || !A.olc || A.fb) return; e.preventDefault(); A.olcSurek = true; try { sv.setPointerCapture(e.pointerId); } catch (x) { } olcKonum(sv, e); });
  document.addEventListener('pointermove', (e) => { if (!A.olcSurek) return; const sv = document.getElementById('olc-svg'); if (sv) olcKonum(sv, e); });
  ['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => { if (!A.olcSurek) return; A.olcSurek = false; render(); }));

  /* ---------- Sütun grafiği çiz (type 'graf') ---------- */
  function grafBoard(q) {
    const W = 320, H = 236, x0 = 40, y0 = 200, top = 34, L = q.ust, dy = (y0 - top) / L, n = q.kategoriler.length, bw = (W - x0 - 8) / n, fb = A.fb;
    let g = `<text x="${(x0 + W) / 2}" y="16" class="gr-baslik">${esc(q.baslik)}</text>`;
    for (let k = 0; k <= L; k++) { const y = y0 - k * dy; g += `<line x1="${x0}" y1="${y}" x2="${W - 6}" y2="${y}" class="gr-izgara"/><text x="${x0 - 6}" y="${y + 4}" class="gr-eksen">${k * q.adim}</text>`; }
    q.kategoriler.forEach((c, i) => {
      const x = x0 + i * bw, h = A.graf[i], hedef = q.degerler[i] / q.adim, yanlis = fb && !fb.ok && h !== hedef;
      if (fb && !fb.ok) g += `<rect x="${(x + bw * 0.16).toFixed(1)}" y="${y0 - hedef * dy}" width="${(bw * 0.68).toFixed(1)}" height="${hedef * dy}" rx="4" class="gr-hedef"/>`;
      if (h) g += `<rect x="${(x + bw * 0.2).toFixed(1)}" y="${y0 - h * dy}" width="${(bw * 0.6).toFixed(1)}" height="${h * dy}" rx="4" class="gr-sutun c${i % 6} ${yanlis ? 'yanlis' : ''}"/>`;
      g += `<text x="${(x + bw / 2).toFixed(1)}" y="${y0 + 18}" class="gr-kat">${esc(c)}</text>`;
      if (!fb) for (let k = 1; k <= L; k++) g += `<rect x="${x.toFixed(1)}" y="${(y0 - k * dy - dy / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${dy.toFixed(1)}" class="gr-hedef-alan" data-act="graf" data-v="${i}:${k}"><title>${esc(c)}: ${k * q.adim}</title></rect>`;
    });
    g += `<line x1="${x0}" y1="${y0}" x2="${W - 6}" y2="${y0}" class="gr-ana"/><line x1="${x0}" y1="${top - 8}" x2="${x0}" y2="${y0}" class="gr-ana"/>`;
    const tablo = `<table class="gr-tablo"><tr><th>${esc(q.baslik)}</th>${q.kategoriler.map(c => `<td>${esc(c)}</td>`).join('')}</tr><tr><th>Kişi sayısı</th>${q.degerler.map(v => `<td><b>${v}</b></td>`).join('')}</tr></table>`;
    return `<div class="kes">${tablo}<svg class="gr-svg" viewBox="0 0 ${W} ${H}" role="group" aria-label="Boş sütun grafiği; her sütunun tepesine dokun">${g}</svg>
      <div class="kes-not">${fb ? (fb.ok ? '' : 'Kesik çizgiler doğru boyları gösteriyor') : A.graf.every(x => x > 0) ? 'Hepsi çizildi. Kontrol et! 👍' : 'Sütunun tepesi nereye kadar çıkmalı? Dokun 👆'}</div></div>`;
  }

  /* ---------- Çiftleri eşleştir ---------- */
  function matchBoard(q) {
    const M = A.mt; const cell = (side, idx) => { const pi = side === 'L' ? M.L[idx] : M.R[idx], html = side === 'L' ? q.pairs[pi].a : q.pairs[pi].b;
      const done = M.done.includes(pi), sel = (side === 'L' ? M.sL : M.sR) === idx, bad = M.bad && M.bad[side] === idx, just = M.just === pi;
      return `<button class="mcell ${done ? (just ? 'ok just' : 'gone') : ''} ${sel ? 'sel' : ''} ${bad ? 'bad' : ''}" data-act="mt" data-v="${side}${idx}" ${done || A.fb ? 'disabled' : ''}>${html}</button>`; };
    return `<div class="mboard">${M.L.map((_, i) => cell('L', i) + cell('R', i)).join('')}</div>`;
  }
  function matchTap(code) {
    const M = A.mt, side = code[0], idx = +code.slice(1);
    if (side === 'L') M.sL = M.sL === idx ? null : idx; else M.sR = M.sR === idx ? null : idx;
    M.bad = null; sfx.tap();
    if (M.sL !== null && M.sR !== null) {
      const a = M.L[M.sL], b = M.R[M.sR];
      if (a === b) { M.done.push(a); M.just = a; M.sL = M.sR = null; sfx.pair(M.done.length - 1);
        setTimeout(() => { if (A.mt === M) { M.just = null; render(); } }, 650);
        if (M.done.length === M.L.length) { render(); setTimeout(() => finishMatch(), 450); return; } }
      else { M.mist++; M.bad = { L: M.sL, R: M.sR }; M.sL = M.sR = null; sfx.bad(); if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) { } setTimeout(() => { if (A.mt === M) { M.bad = null; render(); } }, 500); }
    }
    render();
  }
  function finishMatch() {
    const q = A.q, M = A.mt, res = { ok: M.mist <= 1, partial: M.mist === 1, mis: M.mist >= 2 ? q.mis : null };
    const gain = E.record(A.st, A.ses, q, res, Date.now() - A.t0, false);
    A.fb = { ok: res.ok, partial: res.partial, mis: res.mis, gain }; save();
    if (res.ok && !res.partial) celebrate(q, gain); else if (res.partial) tone(660, .2, 'triangle'); else sfx.bad();
    render();
  }

  // Problem Atölyesi: aşama şeridi (Anla → Planla → Çöz → Kontrol) + problem kartı (her adımda görünür)
  function atolyePanel(q) {
    // Şeritte 5 durak: tahmin "Planla"nın, derinleştir "Kontrol et"in içinde gösterilir (dar ekranda sığsın)
    const a = q.atolye, sira = ['anla', 'plan', 'coz', 'kontrol', 'bagimsiz'], durak = { tahmin: 'plan', derin: 'kontrol' }[a.asama] || a.asama, cur = sira.indexOf(durak), AS = E.ATOLYE.ASAMA, bag = a.asama === 'bagimsiz';
    const th = A.ses && A.ses.tahmin && A.ses.tahmin[a.pid], thNot = th && ['coz', 'kontrol'].includes(a.asama) ? `<div class="thnot">📝 Tahminin: «${th.t}»</div>` : '';
    const bas = bag ? '🎯 Yeni problem · Tek başına' : a.asama === 'derin' ? '🌟 Derinleştir · Başka bir yol' : '🧩 ' + esc(a.baslik);
    return `<div class="atolye"><div class="aserit">${sira.map((k, i) => `<span class="${i === cur ? 'on' : i < cur ? 'bitti' : ''} ${k === 'bagimsiz' ? 'hedef' : ''}"><b>${i < cur ? '✓' : k === 'bagimsiz' ? '🎯' : i + 1}</b>${i === cur ? AS[a.asama] : AS[k]}</span>`).join('')}</div>
      <div class="abaglam ${a.asama === 'anla' || bag ? '' : 'kucuk'} ${bag ? 'yeni' : ''} ${a.asama === 'derin' ? 'derin' : ''}"><div class="abas">${bas}</div><div>${a.baglam}</div></div>${thNot}</div>`;
  }
  // Hata Avcısı: hayali öğrencinin defteri (kim haklı / neden). Hatalı satır "neden"de baştan, "kim"de cevaptan sonra işaretlenir.
  function defterHTML(q) {
    return `<div class="defterler ${q.defter.length > 1 ? 'iki' : ''}">${q.defter.map(d => `<div class="defter"><div class="dad">✏️ ${esc(U.wk(d.ad, 'in'))} defteri</div><ol>${d.satirlar.map((x, i) => `<li class="${d.isaret === i || (A.fb && d.hata === i) ? 'isaret' : ''}">${x}</li>`).join('')}</ol></div>`).join('')}</div>`;
  }
  const hataNotu = (q) => q.hata ? `<div class="duz">✏️ ${q.steps.filter(x => !/^Doğru sonuç/.test(x)).join('<br>')}</div>` : '';
  // İkinci şans ipucu: önce şıkka/sayıya özel ipucu, sonra sorunun kendi ipucu (atölye adımları), sonra gözlenen yanılgının kuralı. Cevabı asla söylemez.
  // Metni değişen yanılgı açıklamalarının sesi yeni sürüm adıyla üretilir (telefonda saklanan eski ses çalınmasın)
  const MIS_SES_SURUM = { oruntu_baslangic: 2, oruntu_bir: 2, olasilik_oran: 2, olasilik_buyuk: 2, iletki_ters: 2, adim_sira: 2, cap_yaricap: 2, kesir_tur: 2 };
  const misSes = (id) => `mis_${id}${MIS_SES_SURUM[id] ? '_' + MIS_SES_SURUM[id] : ''}`;
  // 💡 Ampul ipucu (21.10.2026): sorunun kendi ipucu yoksa çözümün 1. adımı GÖSTERİLMEZ (çoğu zaman cevabı söylüyordu,
  // ör. "Pergelin açıklığı yarıçapa eşittir" → cevap). Onun yerine konunun kısa kuralı; kural cevabı içeriyorsa genel yönlendirme.
  function ampulIpucu(q) {
    if (q.hint) return q.hint;
    const sk = SKILL[q.skill], kural = sk && sk.cards && sk.cards.kural, duz = (x) => String(x || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr');
    const cevap = duz(q.type === 'input' ? q.answer : ((q.options || []).find(o => o.ok) || {}).t);
    const ele = (t) => cevap && new RegExp('(^|[^0-9a-zçğıöşü])' + cevap.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') ).test(duz(t));  // sondaki sınır yok: «ışın» → «ışının» da yakalanır (temkinli)
    if (kural && !ele(kural)) return `Hatırla: ${kural}`;
    return 'Soruyu bir daha, yavaşça oku. Ne veriliyor, ne soruluyor? Önce bunları ayır.';
  }
  function ikinciIpucu(q, res) {
    if (res.ip) return res.ip;
    if (q.ip) return q.ip;
    if (res.mis && res.mis !== 'genel' && MIS[res.mis]) return MIS[res.mis].fix;
    return q.hint || 'Soruyu bir daha, yavaşça oku. Hangi bilgiyi kullanman gerekiyor?';
  }
  // Çözümün son adımından sonra: tahmin tuttu mu?
  function tahminKarsilastir(q) {
    const th = q.atolye && q.atolye.sonCoz && A.ses.tahmin && A.ses.tahmin[q.atolye.pid]; if (!th) return '';
    return th.ok ? `<div class="tahk ok">🎯 Tahminin tuttu! <b>«${th.t}»</b></div>` : `<div class="tahk">📏 Tahminin <b>«${th.t}»</b> idi; cevap <b>«${th.dogru}»</b> aralığında. Bir dahaki sefere sayıları yuvarlayıp kafandan hesapla.</div>`;
  }
  function feedbackSheet() {
    const fb = A.fb, q = A.q;
    if (fb.tahmin) return `<div class="sheet tahc"><div class="row"><div class="grow"><h3>📝 Tahminini not ettim!</h3><div class="ans">«${fb.secilen}» · +${fb.gain} XP</div><div class="sub">Şimdi adım adım çöz. Sonunda tahmininle karşılaştıracağız.</div></div>${mascot('think', 64)}</div><button class="btn" data-act="next">Çözmeye başla</button></div>`;
    // Eşleştirmede tek takılma bir başarıdır: uyarı rengi değil, yeşil ve sevinçli Pi (25.10.2026, proje sahibinin geri bildirimi)
    if (fb.ok && fb.partial) return `<div class="sheet okc"><div class="row"><div class="grow"><h3>👍 Güzel eşleştirdin!</h3><div class="ans">+${fb.gain} XP</div><div class="sub" style="color:var(--muted);font-weight:700;font-size:14px">Bir çifti ikinci denemede buldun. Hepsini doğru eşleştirdin!</div></div>${mascot('happy', 64)}</div><button class="btn ok" data-act="next">Devam</button></div>`;
    if (fb.ok) return `<div class="sheet okc"><div class="row"><div class="grow"><h3>✅ ${fb.kanit === 'ipucu' && A.deneme === 2 ? 'İpucuyla buldun!' : (fb.word || pick(PRAISE))}</h3><div class="ans">+${fb.gain} XP${A.ses.streak >= 3 ? ` · 🔥 ${A.ses.streak} seri doğru` : ''}</div>${hataNotu(q)}${tahminKarsilastir(q)}</div>${mascot('happy', 70)}</div><button class="btn ok" data-act="next">Devam</button></div>`;
    const right = ['kes', 'tablo', 'kur', 'olc', 'graf'].includes(q.type) ? q.cevap : q.type === 'match' ? `<div class="mright">${q.pairs.map(p => `<span>${p.a}</span><b>↔</b><span>${p.b}</span>`).join('')}</div>` : q.type === 'input' ? `${esc(q.answer).replace('.', ',')} ${q.unit ? esc(q.unit) : ''}` : q.type === 'cmp' ? `${q.cmp[0]} <b>${esc(q.options.find(o => o.ok).t)}</b> ${q.cmp[1]}` : q.options.find(o => o.ok).t;
    // Seviye belirleme: ilk tanışmada açıklama yığını yok; sadece doğru cevap ve cesaret
    if (A.ses.mode === 'placement') return `<div class="sheet learnc"><div class="row"><div class="grow"><h3>🌱 Bunu birlikte öğreneceğiz!</h3><div class="ans">Doğru cevap: <span style="font-size:20px">${right}</span></div><div class="sub">Şimdilik seviyeni ölçüyorum. Burada yanlış yapmak hiç sorun değil.</div></div>${mascot('think', 64)}</div><button class="btn" data-act="next">Devam</button></div>`;
    if (A.ses.mode === 'olcme') return `<div class="sheet learnc"><div class="row"><div class="grow"><h3>👍 Tamam, sıradaki soruya geçelim</h3><div class="ans">Doğru cevap: <span style="font-size:20px">${right}</span></div><div class="sub">Bu kısa bir ölçme testi. Yanlış yapmak sorun değil; ne bildiğini görmek istiyoruz.</div></div>${mascot('think', 64)}</div><button class="btn" data-act="next">Devam</button></div>`;
    const m = MIS[fb.mis] || MIS.genel;
    const steps = (q.steps || []).length ? `<details class="howto" ${q.cozumGorsel ? 'open' : ''}><summary>🪜 Nasıl çözülür?</summary>${q.cozumGorsel || ''}<ol class="steps">${q.steps.map(s => `<li>${s}</li>`).join('')}</ol></details>` : '';
    return `<div class="sheet learnc"><div class="row" style="align-items:flex-start"><div class="grow"><h3>💡 Birlikte bakalım</h3><div class="ans">Doğru cevap: <span style="font-size:20px">${right}</span></div>${q.duzeltme ? `<div class="duz">✏️ Doğrusu: ${q.duzeltme}</div>` : ''}${q.atolye && !['kontrol', 'derin', 'bagimsiz'].includes(q.atolye.asama) ? '<div class="sub">Bu adımın çözümünü birlikte gördük. Doğru değerle sıradaki adıma geçiyoruz; asıl deneme sondaki "Kendin dene" sorusu!</div>' : ''}${tahminKarsilastir(q)}</div>${mascot('sad', 64)}</div>
      ${fb.ac ? `<div class="mis baglamli"><b>🧭 Neden olmadı?</b><div style="margin-top:4px">${fb.ac}</div></div>` : ''}
      ${fb.mis !== 'genel' ? `<div class="mis ${fb.ac ? 'kural' : ''}"><div class="row" style="justify-content:space-between;align-items:flex-start;gap:8px"><b>${fb.ac ? 'Genel kural: ' : ''}${esc(m.t)}</b><button class="say" data-act="say-mis" data-v="${fb.mis}" aria-label="Açıklamayı dinle">🔊</button></div><div style="margin-top:4px">${m.fix}</div></div>` : ''}
      ${steps}
      <div class="row"><button class="btn ghost" style="flex:1" data-act="explain-other">🔄 Başka anlat</button><button class="btn" style="flex:1.3" data-act="next">Anladım</button></div></div>`;
  }

  /* ---------- Ders sonu ödül akışı: Yıldız/puan ekranı → sandık (dokunarak aç) → görev ilerlemesi ----------
     Yıldızlar cezalandırmaz: dersi bitiren en az 1 yıldız alır; %70+ 2, %90+ 3 yıldız. */
  const yildizSayisi = (acc) => acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : 1;
  const endAdimlari = (r, ses) => ['skor', ...(r.gemsWon ? ['sandik'] : []), ...(r.quests && (r.quests.got.length || r.quests.monthDone) ? ['gorev'] : [])];
  function viewEnd() {
    const adim = (A.endSteps || ['skor'])[A.endStep || 0];
    if (adim === 'sandik') return viewSandik();
    if (adim === 'gorev') return viewGorevIlerleme();
    const r = A.result, ses = A.ses, acc = Math.round(r.acc * 100), mins = Math.max(1, Math.round((Date.now() - ses.start) / 60000));
    const yildizli = !['placement', 'speed', 'hazir', 'olcme'].includes(ses.mode), ys = yildizSayisi(r.acc);
    const title = ses.mode === 'olcme' ? 'Testi bitirdin, teşekkürler!' : ses.mode === 'placement' ? 'Seviyeni belirledim!' : ses.mode === 'exam' ? (acc >= 70 ? 'Sınav başarılı!' : acc >= 50 ? 'Az kaldı!' : 'Bir dahakine olacak!') : ses.mode === 'hazir' ? 'Ön bilgin ölçüldü!' : ses.mode === 'speed' ? `${ses.correct} doğru!` : `${ys} yıldız kazandın!`;
    // Esprili alt başlık: çocuğun bu dersteki en güzel hâlini söyler (yalnız gerçekten olduysa)
    const sn = ses.answered.length ? (Date.now() - ses.start) / 1000 / ses.answered.length : 99;
    const altBaslik = !yildizli ? '' : ses.answered.length >= 5 && ses.answered.every(a => a.ok && a.kanit === 'ilk' && !a.partial) ? 'Kusursuz! Tek hata bile yok 🎯' : ses.rescueOk >= 2 ? 'Hatalarından geri dönmeyi bildin 💪' : sn < 12 && r.acc >= 0.7 ? 'Şimşek gibiydin ⚡' : r.acc >= 0.9 ? 'Kafan matematik makinesi gibi çalıştı 🧠' : '';
    const resc = ses.rescueTry ? `<div class="speech">💪 ${ses.rescueTry} hatandan sonra <b>${ses.rescueOk}</b> kez doğruya döndün. Hata yapmak öğrenmenin parçası!</div>` : '';
    // Yay göstergesi: doğruluk oranı kadar dolar; 3 işaret = yıldız eşikleri (%0 bitirme, %70, %90)
    const R = 92, C = 2 * Math.PI * R, yay = C * 0.75, dolu = yay * Math.max(0.04, r.acc);
    const isaret = (t) => { const a = (135 + 270 * t) * Math.PI / 180; return `<circle cx="${110 + R * Math.cos(a)}" cy="${110 + R * Math.sin(a)}" r="9" class="isaret ${r.acc >= t ? 'on' : ''}"/>`; };
    const gosterge = yildizli ? `<div class="skor"><svg viewBox="0 0 220 200" aria-hidden="true"><circle cx="110" cy="110" r="${R}" class="yay-bos" stroke-dasharray="${yay} ${C}" transform="rotate(135 110 110)"/><circle cx="110" cy="110" r="${R}" class="yay-dolu" style="--yay:${yay};--dolu:${dolu}" stroke-dasharray="${dolu} ${C}" transform="rotate(135 110 110)"/>${isaret(0.0001)}${isaret(0.7)}${isaret(0.9)}</svg>
      <div class="skor-ic"><div class="skor-et">Puan</div><div class="skor-sayi" data-sayac="${ses.xp}">0</div></div>
      <div class="skor-pi" aria-hidden="true">${giyiliPi(96, 'happy')}</div><div class="yildizlar">${[1, 2, 3].map(i => `<span class="yildiz ${i <= ys ? 'on' : ''}" style="animation-delay:${0.9 + i * 0.35}s">★</span>`).join('')}</div></div>` : mascot('happy', 130);
    return `<div class="end">${gosterge}<h1>${title}</h1>${altBaslik ? `<div class="end-alt">${altBaslik}</div>` : ''}
      <div class="tiles"><div class="tile gold"><div class="h">XP</div><div class="v">⚡ ${ses.xp}</div></div><div class="tile okt"><div class="h">Doğruluk</div><div class="v">🎯 %${acc}</div></div><div class="tile bl"><div class="h">Süre</div><div class="v">⏱ ${mins} dk</div></div></div>
      ${r.temel ? (r.temel.sonuc === 'eksik' ? `<div class="card temel-sonuc"><div class="temel-ic">🧱</div><div><b>Pi bir şey fark etti!</b><div class="sm">«${esc(SKILL[r.temel.sk].title)}» konusundaki zorluğun sebebi «${esc(SKILL[r.temel.pre].title)}» olabilir. Onu haftalık planına ekledim. Temel sağlamlaşınca bu konu da kolaylaşacak.</div></div></div>` : `<div class="card temel-sonuc iyi"><div class="temel-ic">💪</div><div><b>Temelin sağlam!</b><div class="sm">«${esc(SKILL[r.temel.pre].title)}» sorularını doğru yaptın. «${esc(SKILL[r.temel.sk].title)}» biraz daha pratikle oturacak.</div></div></div>`) : ''}
      ${r.planOdul ? `<div class="roket-not">📋 Haftalık planın tamam! +${r.planOdul} 💎</div>` : ''}
      ${r.roket ? `<div class="roket-not">🚀 Roket Gücü: ${r.roket} → <b>${ses.xp} XP</b>${(A.st.roket || {}).kalan ? ` · ${A.st.roket.kalan} ders daha` : ''}</div>` : ''}${resc}${r.newBadges.map(b => `<div class="card row" style="width:100%"><div style="font-size:40px">${b.icon}</div><div style="text-align:left"><b>Yeni rozet: ${b.name}</b><div class="muted sm">${b.desc}</div></div></div>`).join('')}
      ${ses.mode === 'speed' && ses.correct >= A.st.speedBest ? '<div class="tag warm">🏅 Yeni rekor!</div>' : ''}
      ${r.trophy ? (r.trophy.pass ? `<div class="card row" style="width:100%;border-color:var(--gold)"><div style="font-size:44px">🏆</div><div style="text-align:left"><b>Bölge sınavını geçtin! (%${acc})</b><div class="muted sm">Kupa senin. +50 💎</div></div></div>` : `<div class="speech">Sınav için %70 gerekiyor. Zorlandığın becerileri çalışıp tekrar dene, kupa seni bekliyor! 💪</div>`) : ''}
      <div style="flex:1"></div><button class="btn" data-act="end-ok" style="max-width:420px">${(A.endSteps || []).length > 1 ? 'Devam' : 'Devam'}</button></div>`;
  }
  // Dersin teması: oturumun teması, yoksa en çok soru gelen beceri teması
  const dersTemasi = (ses) => { if (ses.theme && CIKARTMA[ses.theme]) return ses.theme; const say = {}; (ses.answered || []).forEach(x => { const t = (SKILLS.find(k => k.id === x.skill) || {}).theme; if (t) say[t] = (say[t] || 0) + 1; }); return Object.keys(say).sort((a, b) => say[b] - say[a])[0] || THEMES[0].id; };
  /* ---------- Sandık sahnesi (17.10 → 22.10.2026): dokun, dokun, aç! Ders sonu, yol sandığı ve hazine aynı sahneyi kullanır.
     Nadirlik öğrenmeyi ödüllendirir (E.sandikNadirlik). Ödül sandık AÇILMADAN belirlenir ve kaydedilir: dokunmak heyecan içindir,
     şans oyunu değildir; çocuk sahneyi yarıda bıraksa da ödülü kaybolmaz. Sandık ve elmas ASLA parayla satılmaz (§1-7). */
  const GORSEL_KOK = KOSTUM_KOK ? KOSTUM_KOK.replace(/kostum_$/, '') : '';
  const NADIR = { ahsap: { ad: 'SANDIK', img: 'sandik_ahsap' }, nadir: { ad: 'NADİR SANDIK', img: '' }, efsane: { ad: 'EFSANE SANDIK', img: 'sandik_altin' } };
  const sandikSrc = (n, acik) => { const x = NADIR[n] || NADIR.nadir; return x.img && GORSEL_KOK ? `${GORSEL_KOK}${x.img}_${acik ? 'acik' : 'kapali'}.png` : `img/sandik_${acik ? 'acik' : 'kapali'}.webp`; };
  const SANDIK_DOKUN = 3, CIK_SANS = { ahsap: 0.25, nadir: 0.4, efsane: 0.7 };
  // Sürpriz ek ödül: efsane sandıkta her zaman, nadirde %25. Roket Gücü (sonraki 2 derste 2 kat XP) ya da seri koruyucu (en fazla 2 taşınır).
  function sandikBonus(n, od) {
    if (Math.random() >= ({ efsane: 1, nadir: 0.25 }[n] || 0)) return od;
    const r = A.st.roket = A.st.roket || { kalan: 0 }, kor = A.st.freezes < E.KORUYUCU_EN_FAZLA;
    if (r.kalan <= 0 && (!kor || Math.random() < 0.6)) { r.kalan = E.ROKET_DERS; od.push({ tip: 'roket' }); }
    else if (kor) { A.st.freezes++; od.push({ tip: 'koruyucu' }); }
    else { A.st.gems += 10; od[0].v += 10; }
    return od;
  }
  function sandikOdulleri(n, elmas, tid, cikSans) {
    const od = [{ tip: 'elmas', v: elmas }];
    if (tid && Math.random() < cikSans) { const c = cikartmaVer(tid); if (c) od.push({ tip: 'cik', c }); }
    return sandikBonus(n, od);
  }
  function sandikSahneHtml(s, bitir) {
    const N = NADIR[s.n] || NADIR.nadir, nok = [...Array(SANDIK_DOKUN)].map((_, i) => `<i class="${i < s.dokun ? 'on' : ''}"></i>`).join('');
    const odul = (o, i) => { const d = `style="animation-delay:${(0.2 + i * 0.5).toFixed(2)}s"`;
      if (o.tip === 'elmas') return `<div class="ss-odul ss-elmas" ${d}>+<span data-sayac="${o.v}">${o.v}</span> 💎</div>`;
      if (o.tip === 'cik') return `<div class="ss-odul" ${d}>${cikartmaSonuc(o.c)}</div>`;
      const [ik, b, alt] = o.tip === 'roket' ? ['🚀', 'Roket Gücü!', `Sonraki ${E.ROKET_DERS} dersinde 2 kat XP`] : ['🧊', '+1 Seri koruyucu', 'Gelemediğin bir gün serini korur'];
      return `<div class="ss-odul ss-kart ${o.tip}" ${d}><span class="ss-ik">${ik}</span><div><b>${b}</b><div class="sm">${alt}</div></div></div>`; };
    const tekElmas = s.od.length === 1 ? `<div class="ss-odul ss-not" style="animation-delay:.7s">Elmaslarınla seri koruyucu ya da Pi'ye kostüm alabilirsin.</div>` : '';
    return `<div class="end ss ss-${s.n} ${s.acik ? 'acik' : ''}" data-dokun="${s.dokun}">
      ${s.ust ? `<div class="ss-ust">${s.ust}</div>` : ''}<div class="ss-serit">${s.acik ? 'Harika!' : N.ad}</div>
      <div class="ss-sahne"><div class="ss-halka" aria-hidden="true"></div><div class="ss-isik" aria-hidden="true"></div>
        <button class="ss-sandik" data-act="sandik-dokun" aria-label="Sandığa dokun" ${s.acik ? 'disabled' : ''}><img src="${sandikSrc(s.n, s.acik)}" alt="" draggable="false" onerror="this.onerror=null;this.src='img/sandik_${s.acik ? 'acik' : 'kapali'}.webp'"></button></div>
      ${s.acik ? `<div class="ss-oduller">${s.od.map(odul).join('')}${tekElmas}</div>` : `<div class="ss-dokun">${s.dokun ? 'Bir daha!' : 'Dokun! Dokun!'}</div><div class="ss-nokta" aria-hidden="true">${nok}</div>`}
      <div style="flex:1"></div>${s.acik ? `<button class="btn" data-act="${bitir}" style="max-width:420px">${s.btn || 'Devam'}</button>` : ''}</div>`;
  }
  const viewSandik = () => sandikSahneHtml(A.dersSandik, 'end-ok');
  // Görev ilerlemesi: günlük görev çubukları dolar, biten görevin ödülü yazar
  function viewGorevIlerleme() {
    const r = A.result, Q = E.quests(A.st), got = new Set(r.quests.got.map(q => q.ad)), mo = Q.month;
    const satir = (q) => `<div class="gi-satir ${q.ok ? 'tamam' : ''}"><div class="grow"><b>${q.ikon} ${esc(q.ad)}</b><div class="qbar"><i style="--hedef:${Math.round(100 * Math.min(1, q.v / q.hedef))}%"></i><span>${Math.min(q.v, q.hedef)} / ${q.hedef}</span></div></div><div class="gi-odul">${q.ok ? (got.has(q.ad) ? `<b>+${q.odul}💎</b>` : '✅') : `🎁<small>${q.odul}💎</small>`}</div></div>`;
    return `<div class="end gorev-ekran"><h1>+${r.quests.got.length} Görev!</h1>
      <div class="card list gi" style="width:100%">${Q.list.map(satir).join('')}</div>
      <div class="card gi-ay" style="width:100%"><div class="grow" style="text-align:left"><b>📅 ${esc(mo.ad)}</b><div class="qbar"><i style="--hedef:${Math.min(100, Math.round(100 * mo.done / mo.hedef))}%"></i><span>${mo.done} / ${mo.hedef}</span></div></div>${r.quests.monthDone ? '<b>+100 💎</b>' : ''}</div>
      <div style="flex:1"></div><button class="btn" data-act="end-ok" style="max-width:420px">Devam</button></div>`;
  }
  // Sayaçlar (puan ve elmas) 0'dan yukarı sayar
  const sayacBaslat = () => document.querySelectorAll('[data-sayac]').forEach(el => { const hedef = +el.dataset.sayac, t0 = performance.now(), sure = 900; const adim = (t) => { const k = Math.min(1, (t - t0) / sure); el.textContent = Math.round(hedef * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(adim); }; requestAnimationFrame(adim); });


  /* ---------------- Karşılama / kayıt ---------------- */
  /* Kayıt akışı (05.11.2026, proje sahibinin isteği: Duolingo'nun kayıt öncesi soruları gibi, kendimize özgü). Üstte ilerleme
     çubuğu ve geri oku, solda konuşan Pi ve balonu, altında büyük seçenek kartları. Pi her seçime kısa bir cevap verir.
     Sorular: nereden duydun, ad, matematikle aran, günlük hedef, seni ne mutlu eder. Ad dışındakiler «Geç» ile atlanabilir
     (veri minimizasyonu). Yaş sorulmaz: uygulama zaten 5. sınıf için; çocuğun yaşını bilmek gerekmez (§1-6). Cevaplar
     yalnız bu telefonda kalır (profile.kaynak, profile.his); günlük hedef A.st.dailyGoal olur. */
  const onbAkis = () => A.onb.rol === 'veli' ? ['vpin', 'vad', 'teslim', 'his', 'hedef', 3] : A.onb.rumuzlu ? [0, 'his', 'hedef', 3] : [0, 'kaynak', 1, 'his', 'hedef', 3];
  /* İlk açılışta «Kim kullanacak?» (09.12.2026, proje sahibinin kararı): veli, öğrenci, öğretmen ayrılır. Hesap açılmaz.
     Veli yolu: izin ekranı → veli şifresi → çocuğun adı → «telefonu çocuğunuza verin» → çocuk kaydı bitirir.
     Öğrenci yolu: izin ekranı yok (onay veliye ait; Veli alanında ve haritadaki yedek kartında sonra istenir).
     Kayıtlı çocukta, kardeş eklerken, pilot davetinde ve yarım kalmış bir izin kararında bu ekran gelmez. */
  const rolGoster = () => !A.secici && !A.st.profile && !pilotDavet() && !A.onb.rol && A.onb.step === 0 && !vitrinGoster() && E.profiller().liste.length < 2;
  function viewRol() { A._onbBalon = null; A._onbAdim = null;
    return `<div class="onb onb-rol"><div class="center" style="margin-top:6px">${PI_GORSEL ? `<img class="hero" src="${PI_GORSEL}kahraman.webp" alt="Pi" width="130" height="130" onerror="this.outerHTML=window.MY_MASCOT_SVG('happy',130)">` : mascot('happy', 130)}</div>
      <h1 class="center onb-baslik" style="margin:0">Matematik Yolu'na hoş geldiniz!</h1>
      <p class="center muted" style="margin:0 0 4px;font-size:17px;font-weight:700">Uygulamayı kim kullanacak?</p>
      <div class="onb-secler giris">
        <button class="onb-sec" data-act="rol" data-v="veli" style="--i:0"><span class="ic" aria-hidden="true">🏡</span><span class="yz"><b>Veliyim</b><small>Çocuğum için kuruyorum</small></span></button>
        <button class="onb-sec" data-act="rol" data-v="ogrenci" style="--i:1"><span class="ic" aria-hidden="true">🧒</span><span class="yz"><b>Öğrenciyim</b><small>Hemen oynamaya başlamak istiyorum</small></span></button>
        <a class="onb-sec" href="sinif/" style="--i:2;text-decoration:none"><span class="ic" aria-hidden="true">🧑‍🏫</span><span class="yz"><b>Öğretmenim</b><small>Sınıf panelini açmak istiyorum</small></span></a>
      </div>
      <div style="flex:1"></div>${aileHazir() ? '<button class="btn ghost" data-act="onb-kod">📲 Başka telefonda kullanıyordum</button>' : ''}
      <p class="onb-veli-not"><a href="gizlilik/" target="_blank" rel="noopener">Gizlilik politikası</a> · <a href="kosullar/" target="_blank" rel="noopener">Kullanım koşulları</a></p></div>`;
  }
  // Veli yolunun adımları: şifre, çocuğun adı, telefonu çocuğa verme
  function viewVeliOnb() { const o = A.onb, d = o.data, ad = esc(d.name || 'çocuğunuz');
    if (o.step === 'vpin') { const var_ = !!(A.st.veli && A.st.veli.pin);
      return `<div class="onb onb-soru">${onbUst()}${onbPi(var_ ? 'Veli şifreniz hazır. ✓' : 'Önce size bir veli şifresi belirleyelim. Haftalık rapor ve ayarlar bu şifrenin arkasında durur. 🔒')}
        ${var_ ? '' : `<div class="field"><label for="f-pin1">Şifre (4 rakam)</label><input id="f-pin1" class="pin-gizli" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" data-lpignore="true"></div>
        <div class="field"><label for="f-pin2">Şifre tekrar</label><input id="f-pin2" class="pin-gizli" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" data-lpignore="true"></div>
        <p class="muted sm" style="margin:0">Çocuğunuzun bilmediği 4 rakam seçin (1111, 1234 gibi kolay şifreler kabul edilmez).</p>`}
        <div class="onb-alt"><button class="btn" data-act="onb-next">Devam et</button></div></div>`; }
    if (o.step === 'vad') return `<div class="onb onb-soru">${onbUst()}${onbPi('Çocuğunuzun adı ne? Pi onu bu adla çağıracak. 🙂')}
      <div class="field onb-ad"><label for="f-name">Çocuğun adı</label><input id="f-name" value="${esc(d.name || '')}" placeholder="Örn: Ela" autocomplete="off" maxlength="30"></div>
      <p class="muted sm" style="margin:0">Yalnız ad yeter; soyadı ya da yaş sormuyoruz.</p>
      <div class="onb-alt"><button class="btn" data-act="onb-next">Devam et</button></div></div>`;
    return `<div class="onb onb-soru onb-teslim">${onbUst()}${onbPi(`Hazırız! Şimdi telefonu ${ad} adlı öğrencimize verebilirsiniz. 📱➡️🧒`, 'pi_sevin.webp')}
      <div class="card"><b>Veli olarak bilmeniz gerekenler</b><ul class="sm" style="margin:6px 0 0;padding-left:20px">
        <li>Alttaki <b>📊 Veli</b> sekmesine şifrenizle girersiniz: haftalık gelişim raporu, yedek, bildirimler.</li>
        <li>Öğretmen bir <b>sınıf kodu</b> verdiyse Veli sekmesindeki «Öğretmenin sınıfı» kartına yazın.</li>
        <li>Haftalık raporu e-postayla almak isterseniz yine Veli sekmesinden açabilirsiniz.</li></ul></div>
      <div class="onb-alt"><button class="btn" data-act="onb-next">${ad[0] ? ad.charAt(0).toLocaleUpperCase('tr') + ad.slice(1) : 'Çocuğum'} hazır, başlayalım 🚀</button></div></div>`;
  }
  // Veli şifresi kurma (Veli alanı ve veli kaydı ortak): doğruysa kaydeder ve true döner
  function veliPinKur(a, b) {
    if (!/^\d{4}$/.test(a)) { toast('Şifre 4 rakam olmalı.'); return false; }
    if (a !== b) { toast('İki şifre aynı değil.'); return false; }
    if (/^(\d)\1{3}$/.test(a) || '0123456789'.includes(a) || '9876543210'.includes(a)) { toast('Bu şifre çok kolay tahmin edilir (1111, 1234 gibi). Başka bir şifre seçin.'); return false; }
    const tuz = Math.random().toString(36).slice(2, 10); A.st.veli = { tuz, pin: pinOzet(tuz, a) }; save(); return true;
  }
  const ONB_KAYNAK = [['ogretmen', '🧑‍🏫', 'Öğretmenimden'], ['aile', '👨‍👩‍👧', 'Ailemden'], ['arkadas', '🧒', 'Arkadaşımdan'], ['youtube', '▶️', 'YouTube\'dan'], ['sosyal', '📱', 'Instagram / TikTok'], ['google', '🔍', 'Google\'da aradım'], ['diger', '💬', 'Başka bir yerden']];
  const ONB_KAYNAK_CEVAP = { ogretmen: 'Öğretmenine benden selam söyle! 👋', aile: 'Ailen seni çok düşünüyor! 💛', arkadas: 'Arkadaşın iyi bir öneri yapmış! 🤝', youtube: 'Videodan buraya, hoş geldin! 🎬', sosyal: 'Ekrandan buraya ışınlandın! ✨', google: 'Araştırmayı seven birine benziyorsun! 🔎', diger: 'Nereden gelirsen gel, hoş geldin! 🌸' };
  const ONB_HIS = [['zor', '😟', 'Zorlanıyorum', 'Bazı konular kafamı karıştırıyor'], ['idare', '🙂', 'İdare eder', 'Bazen kolay, bazen zor'], ['sev', '😄', 'Seviyorum', 'Matematik eğlenceli'], ['usta', '🤩', 'Çok iyiyim', 'Zor sorular istiyorum']];
  const ONB_HIS_CEVAP = { zor: 'Merak etme, adım adım gideceğiz. Hata yapmak öğrenmenin bir parçası! 🌱', idare: 'Güzel! Eksik yerleri birlikte bulup tamamlayacağız. 🧩', sev: 'Harika! O zaman çok eğleneceğiz. 🎉', usta: 'Süper! Sana zorlayıcı sorular da hazırladım. 🚀' };
  /* Günlük hedef süreyle sorulur (15.11.2026, proje sahibi: soru süre soruyor, şıklar da süre olsun). XP karşılığı ölçüme dayanır:
     soru başına ~16 sn düşünme + geri bildirim ≈ dakikada ~16–18 XP. Hedef arka planda yine XP'dir. */
  const ONB_HEDEF = [[80, '🌱', '5 dakika', 'Isınma · yaklaşık 1 ders'], [150, '🙂', '10 dakika', 'Rahat · yaklaşık 2 ders'], [220, '💪', '15 dakika', 'Düzenli · yaklaşık 3 ders'], [300, '🔥', '20 dakika', 'Hırslı · yaklaşık 4 ders']];
  const hedefDk = g => (ONB_HEDEF.find(x => x[0] === g) || [])[2];
  const ONB_MOTIV = [['yaris', '🏆', 'Yarışmak', 'Ligde yükselmek, rekor kırmak'], ['koleksiyon', '🏅', 'Toplamak', 'Rozet, çıkartma ve elmas biriktirmek'], ['kesif', '🧭', 'Keşfetmek', 'Hikâyeler ve yeni konular keşfetmek']];
  const ONB_MOTIV_CEVAP = { yaris: 'Bir yarışçı! Haftalık ligde görüşürüz. 🏁', koleksiyon: 'Albümünü birlikte dolduracağız! 📒', kesif: 'Matematik Diyarı\'nda keşfedecek çok yer var! 🗺️' };
  function onbPiImg(f, boy) { return PI_GORSEL ? `<img src="${PI_GORSEL}${f}" alt="Pi" width="${boy}" height="${boy}" onerror="this.outerHTML=window.MY_MASCOT_SVG('happy',${boy})">` : mascot('happy', boy); }
  function onbUst() {
    const akis = onbAkis(), i = Math.max(0, akis.indexOf(A.onb.step)), y = Math.round(i / (akis.length - 1) * 100);
    return `<div class="onb-ust"><button class="onb-geri" data-act="onb-geri" aria-label="Geri">←</button><div class="onb-bar" role="progressbar" aria-label="Kayıt ilerlemesi" aria-valuenow="${y}" aria-valuemin="0" aria-valuemax="100"><i style="width:${Math.max(6, y)}%"></i></div></div>`;
  }
  // Pi ve konuşma balonu; balon metni değişince yeniden "patlar", aynı kalınca kıpırdamaz
  function onbPi(yazi, gorsel) {
    const yeni = A._onbBalon !== yazi; A._onbBalon = yazi;
    return `<div class="onb-pi"><div class="onb-pi-g ${yeni ? 'yeni' : ''}">${onbPiImg(gorsel || 'pi_konus.webp', 96)}</div><div class="onb-balon ${yeni ? 'yeni' : ''}" aria-live="polite">${yazi}</div></div>`;
  }
  function onbSecenekler(alan, liste, secili) {
    const ilk = A._onbAdim !== A.onb.step; A._onbAdim = A.onb.step;
    return `<div class="onb-secler ${ilk ? 'giris' : ''}">${liste.map(([k, ic, t, alt], i) => `<button class="onb-sec ${String(secili) === String(k) ? 'on' : ''}" data-act="${alan === 'motivation' ? 'motiv' : 'onb-sec'}" data-k="${alan}" data-v="${k}" style="--i:${i}"><span class="ic" aria-hidden="true">${ic}</span><span class="yz"><b>${t}</b>${alt ? `<small>${alt}</small>` : ''}</span></button>`).join('')}</div>`;
  }
  function viewOnboard() {
    if (A.onb.rol === 'veli' && ['vpin', 'vad', 'teslim'].includes(A.onb.step)) return viewVeliOnb();
    if (A.onb.step === 0 && E.profiller().liste.length > 1 && !A.onbGeriYok) { const h0 = viewOnboard0(); return h0.replace('<div class="onb onb-0">', '<div class="onb onb-0"><button class="chip" data-act="onb-iptal" style="align-self:flex-start">← Oyunculara dön</button>'); }
    if (A.onb.step === 0) return viewOnboard0();
    return viewOnboard1();
  }
  function viewOnboard0() { A._onbBalon = null; A._onbAdim = 0;
    const semboller = ['+', '×', '½', '÷', 'π', '%', '−', '='].map((t, i) => `<i style="--i:${i}">${t}</i>`).join('');
    return `<div class="onb onb-0"><div class="onb-hero"><div class="onb-semboller" aria-hidden="true">${semboller}</div>${PI_GORSEL ? `<img class="hero" src="${PI_GORSEL}kahraman.webp" alt="Pi" onerror="this.outerHTML=window.MY_MASCOT_SVG('happy',150)">` : mascot('happy', 150)}</div><h1 class="center onb-baslik">Merhaba, ben <em>Pi</em>!</h1><div class="center"><button class="chip" data-act="pi-hello">🔊 Pi'yi dinle</button></div><p class="center muted" style="font-size:18px;font-weight:700">5. sınıf matematiğini seninle oyun gibi öğreneceğiz. Her öğrenci başka bir çiçektir; ben de sana en uygun yolu bulacağım. 🌸</p><div style="flex:1"></div><button class="btn" data-act="onb-next">Başlayalım</button>${aileHazir() ? `<button class="btn ghost" data-act="onb-kod">${A.onb.rol === 'ogrenci' ? '🔁 Daha önce oynadım' : '📲 Başka telefonda kullanıyordum'}</button>` : ''}${A.onb.rol === 'ogrenci' ? '<button class="btn ghost small" data-act="rol-geri">← Geri</button>' : ''}<p class="onb-veli-not">Veliler için: <a href="gizlilik/" target="_blank" rel="noopener">Gizlilik politikası</a> · <a href="kosullar/" target="_blank" rel="noopener">Kullanım koşulları</a></p></div>`;
  }
  function viewOnboard1() { const o = A.onb, d = o.data;
    if (o.step === 'oyuncu') return `<div class="onb"><h2>Tekrar hoş geldin! 👋</h2>
      ${A.aileBulunan ? aileBulunanKart(A.aileBulunan, 'onb-oy-geri') : `<p class="muted">Oyuncu adını ve 3 resmini gir; ilerlemen bu telefona gelsin.</p>${oyGirisHtml(`<button class="btn ghost" data-act="onb-kod-ac">🔑 Velimin aile kodu var</button><button class="btn ghost" data-act="onb-kod-geri">Geri</button>`)}`}</div>`;
    if (o.step === 'kod') return `<div class="onb"><h2>Aile kodunla devam et</h2><p class="muted">Velinin aldığı aile kodunu yaz. İlerlemen bu telefona gelsin.</p>
      ${A.aileBulunan ? aileBulunanKart(A.aileBulunan, 'onb-kod-geri') : `<div class="field"><label>Aile kodu</label><input id="f-aile-kod" placeholder="ABCD-EFGH-JKMN-PQRS" autocomplete="off" autocapitalize="characters" maxlength="19"></div>
      <p class="muted sm">Kod, eski telefonda Veli alanındaki "Yedek açık" kartında yazar.</p><div style="flex:1"></div><button class="btn" data-act="aile-bul" data-v="onb">Yedeği bul</button><button class="btn ghost" data-act="onb-kod-geri">Geri</button>`}</div>`;
    const ileri = (secili) => `<div class="onb-alt"><button class="btn ${secili ? '' : 'ghost'}" data-act="onb-next">${secili ? 'Devam et' : 'Geç'}</button></div>`;
    if (o.step === 'kaynak') return `<div class="onb onb-soru">${onbUst()}${onbPi(d.kaynak ? ONB_KAYNAK_CEVAP[d.kaynak] : 'Matematik Yolu\'nu nereden duydun?', d.kaynak ? 'pi_sevin.webp' : 'pi_konus.webp')}${onbSecenekler('kaynak', ONB_KAYNAK, d.kaynak)}${ileri(d.kaynak)}</div>`;
    if (o.step === 1) return `<div class="onb onb-soru">${onbUst()}${onbPi('Sana ne diyelim? Sadece adın yeter. 🙂')}
      <div class="field onb-ad"><label for="f-name">Adın</label><input id="f-name" value="${esc(d.name || '')}" placeholder="Örn: Ela" autocomplete="off" maxlength="30"></div>
      <p class="muted sm" style="margin:0">Pi seni bu adla çağıracak.</p>
      <div class="onb-alt"><button class="btn" data-act="onb-next">Devam et</button></div></div>`;
    if (o.step === 'his') return `<div class="onb onb-soru">${onbUst()}${onbPi(d.his ? ONB_HIS_CEVAP[d.his] : `${d.name ? esc(d.name) + ', m' : 'M'}atematikle aran nasıl?`, d.his && d.his !== 'zor' ? 'pi_sevin.webp' : 'pi_konus.webp')}${onbSecenekler('his', ONB_HIS, d.his)}${ileri(d.his)}</div>`;
    if (o.step === 'hedef') { const h = ONB_HEDEF.find(x => x[0] === +d.hedef);
      return `<div class="onb onb-soru">${onbUst()}${onbPi(h ? `Günde ${h[2]}: bu yaklaşık ${h[0]} XP eder. Sonra Ayarlar'dan değiştirebilirsin. ⚡` : 'Her gün ne kadar çalışmak istersin?', h ? 'pi_roket.webp' : 'pi_konus.webp')}${onbSecenekler('hedef', ONB_HEDEF.map(([k, ic, t, a]) => [k, ic, t, `${a} · ${k} XP`]), d.hedef)}${ileri(d.hedef)}</div>`; }
    const bitir = pilotAcik() && !(A.st.olcme && A.st.olcme.on) ? `<button class="btn" data-act="onb-finish" data-v="olcme" ${d.motivation ? '' : 'disabled'}>Kısa teste başla (10 soru)</button>` : `<button class="btn" data-act="onb-finish" ${d.motivation ? '' : 'disabled'}>Seviyemi belirle (7 soru)</button>`;
    return `<div class="onb onb-soru">${onbUst()}${onbPi(d.motivation ? ONB_MOTIV_CEVAP[d.motivation] : 'Son soru: seni en çok ne mutlu eder?', d.motivation ? 'pi_sevin.webp' : 'pi_konus.webp')}${onbSecenekler('motivation', ONB_MOTIV, d.motivation)}
      <div class="onb-alt">${bitir}<button class="btn ghost" data-act="onb-finish-skip" ${d.motivation ? '' : 'disabled'}>Sıfırdan başla</button></div></div>`;
  }


  /* =================== VİTRİN (05.11.2026) ===================
     Kaydı olmayan, ilk kez gelen ziyaretçiye uygulamayı anlatan tanıtım sayfası (Duolingo ana sayfası gibi).
     Görmeyenler: kayıtlı çocuk, pilot bağlantısıyla gelen veli, ana ekrana eklenmiş / Play'den kurulmuş uygulama. */
  const vitrinUygulamaMi = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true || document.referrer.indexOf('android-app://') === 0; } catch (e) { return false; } };
  const vitrinGecti = () => { try { return localStorage.getItem('my_vitrin_gecti') === '1'; } catch (e) { return true; } };
  const vitrinGoster = () => !A.st.profile && !A.secici && !pilotDavet() && !vitrinUygulamaMi() && !vitrinGecti() && E.profiller().liste.length < 2;
  function viewVitrin() {
    const img = (f, alt, cls) => `<img src="${PI_GORSEL}${f}" alt="${alt}" class="${cls || ''}" loading="lazy" decoding="async">`;
    // Kostümlü Pi (Supabase gorsel deposu); gelmezse normal Pi
    const kostum = (id, yedek, cls) => KOSTUM_KOK ? `<img src="${KOSTUM_KOK}${id}.png" alt="" class="${cls}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${PI_GORSEL}${yedek}'">` : img(yedek, '', cls);
    const kart = (g, b, t) => `<div class="vt-kart vt-gor">${img(g, '', 'vt-kart-img')}<h3>${b}</h3><p>${t}</p></div>`;
    const bolge = Object.keys(BOLGE).map((k, i) => `<div class="vt-bolge" data-bg="${PI_GORSEL}fon_${k}_k.webp"><span>${i + 1}. ${BOLGE[k]}</span></div>`).join('');
    const yildiz = Array.from({ length: 28 }, (_, i) => `<i style="left:${(i * 37) % 100}%;top:${(i * 53) % 100}%;--i:${i % 7}"></i>`).join('');
    const sss = [
      ['Ücretli mi?', 'Şu an bütün konular ve özellikler ücretsiz. İleride ek özellikler için isteğe bağlı bir aile aboneliği gelebilir; uygulamada reklam ve elmas satışı hiçbir zaman olmayacak.'],
      ['Hesap açmak gerekiyor mu?', 'Hayır. E-posta, telefon ya da gerçek ad istemiyoruz; çocuğunuz bir takma adla hemen başlar. İlerleme telefonda saklanır.'],
      ['Ders kitabıyla uyumlu mu?', 'Konular ve sıralama 5. sınıf Maarif Modeli matematik programına göre hazırlandı; okulda işlenen haftanın konusu haritada işaretlenir. Sorular ve anlatımlar bize aittir, ders kitabından kopyalanmaz. Matematik Yolu, Millî Eğitim Bakanlığının resmî uygulaması değildir.'],
      ['Telefon değişirse ilerleme kaybolur mu?', 'Veli alanından bulut yedeğini açarsanız kaybolmaz. Yeni telefonda aile kodu ya da çocuğun oyuncu adı ve resimli şifresiyle kaldığı yerden devam eder.'],
      ['Aynı telefonu iki kardeş kullanabilir mi?', 'Evet. Her çocuk kendi adıyla girer; ilerlemeleri, rozetleri ve veli raporları ayrı tutulur.'],
      ['Çocuğumun verileri nerede?', 'Varsayılan olarak yalnızca telefonda. Uygulama ilk açıldığında size tek bir izin sorarız: ilerlemenin yedeklenmesi ve uygulamayı geliştirmek için isimsiz kullanım kaydı. Onay vermeden de her şey çalışır; istediğiniz an Veli bölümünden kapatıp sildirebilirsiniz. Ayrıntılar <a href="cocuklar/">çocuklar için gizlilik özetinde</a>.'],
      ['Kim yapıyor?', 'Matematik Yolu, Türkiye\'de çocuklar ve veliler için bağımsız olarak geliştirilen bir eğitim uygulamasıdır. Sorular bir matematik öğretmeni tarafından incelendi. <a href="hakkimizda/">Hakkımızda</a>']
    ].map(([q, a]) => `<details class="vt-sss"><summary>${q}</summary><p>${a}</p></details>`).join('');
    const telefon = (f, alt, cls) => `<div class="vt-tel ${cls}"><div class="vt-tel-ekran">${img(f, alt, '')}</div></div>`;
    return `<div class="vt">
      <div class="vt-gece">
        <div class="vt-yildizlar" aria-hidden="true">${yildiz}</div><div class="vt-aurora" aria-hidden="true"></div>
        <header class="vt-ust"><div class="vt-logo"><img src="${PI_GORSEL}simge2_192.png" alt="" width="36" height="36"><b>Matematik<span> Yolu</span></b></div>
          <nav class="vt-menu" aria-label="Sayfa bölümleri"><a href="#vt-nasil">Nasıl çalışır</a><a href="#vt-dene">Bir soru dene</a><a href="#vt-veli">Veliler</a><a href="ogretmenler/">Öğretmenler</a><a href="#vt-sss">Sorular</a></nav>
          <div class="vt-ust-sag"><button class="vt-link" data-act="vt-giris">Giriş</button><button class="btn small vt-btn-sari vt-ust-basla" data-act="vt-basla">Başla</button></div></header>
        <section class="vt-hero"><div class="vt-hero-pi"><div class="vt-isik" aria-hidden="true"></div><div class="vt-semboller" aria-hidden="true">${['+', '×', '½', '÷', 'π', '%', '−', '='].map((t, i) => `<i style="--i:${i}">${t}</i>`).join('')}</div>
            <div class="vt-adalar" role="img" aria-label="Matematik Diyarı: bir bölge bitti, Pi bugünün bölgesinde, sıradaki bölge kilitli">
              <svg class="vt-ada-iz" viewBox="0 0 400 260" aria-hidden="true"><path d="M70 190 C 120 250, 160 120, 200 150 S 300 250, 330 170" fill="none" stroke="#FFD15C" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 14"/></svg>
              <div class="vt-ada sol" style="background-image:url(${PI_GORSEL}fon_t1_k.webp)"><span class="vt-ada-etiket"><span class="vt-yildiz">⭐⭐⭐ </span>Şekil Kasabası</span></div>
              <div class="vt-ada orta" style="background-image:url(${PI_GORSEL}fon_t4_k.webp)"><span class="vt-ada-etiket sari">Bugünün bölgesi</span></div>
              <div class="vt-ada sag kilit" style="background-image:url(${PI_GORSEL}fon_t7_k.webp)"><span class="vt-ada-kilit">🔒</span><span class="vt-ada-etiket">Sıradaki bölge</span></div>
              ${img('pi_sevin.webp', 'Pi, Matematik Yolu\'nun maskotu', 'vt-ada-pi')}<span class="vt-bayrak" aria-hidden="true">🚩</span>
            </div></div>
          <div class="vt-hero-yazi"><span class="vt-rozet">📐 5. sınıf · 7 bölge · 35 konu</span><h1><span>Matematiği</span><span class="sari">oyun gibi öğren.</span></h1>
          <p class="vt-alt">Her çocuğa kendi yolunu çizen, yanlışın nedenini bilen ve hatasından öğreten ücretsiz uygulama.</p>
          <div class="vt-cta"><button class="btn vt-btn-sari" data-act="vt-basla">Hemen başla</button><a class="btn ghost vt-btn-cam" href="#vt-dene">Bir soru dene ↓</a></div>
          <ul class="vt-guven-liste"><li>🎁 Ücretsiz</li><li>🚫 Reklam yok</li><li>🔒 Hesap gerekmez</li><li>📗 Maarif programı</li></ul></div></section>
      </div>
      <div class="vt-serit" aria-hidden="true"><div>${[0, 1].map(() => ['Her gün bir adım', 'Hatadan öğren', 'Pi seninle', 'Bugünün bölgesi seni bekliyor', 'Sandığı aç', 'Yıldızları topla'].map(t => `<span>${t}</span><b>✦</b>`).join('')).join('')}</div></div>
      <section class="vt-bolum vt-ilk" id="vt-nasil"><p class="vt-ust-yazi">01 · Nasıl çalışır</p><h2>Her ders <em>kısa</em> ve oyun gibi</h2><p class="vt-giris">Birkaç dakikalık derslerle her gün biraz ilerle. Pi, sana göre hızlanır ya da yavaşlar.</p>
        <div class="vt-teller vt-gor" aria-label="Uygulamadan ekranlar">${telefon('vt_anlatim.webp', 'Pi konuyu anlatıyor', 'sol')}${telefon('vt_harita.webp', 'Matematik Diyarı haritası', 'orta')}${telefon('vt_ders.webp', 'Ders sorusu', 'sag')}</div>
        <div class="vt-kartlar">
          ${kart('pi_roket.webp', 'Sana özel yol', 'Doğru ve yanlışlarına bakarak soruların zorluğunu ve tekrar zamanını ayarlar. Unutmaya başladığın konuyu sana yeniden getirir.')}
          ${kart('pi_dusun.webp', 'Hatadan öğren', 'Yanlış şıkkın nedenini bilir: «Payda büyüdükçe kesir büyür» gibi bir tuzağa düştüysen tam onu anlatır, sonra kolay bir soruyla geri dönmeni sağlar.')}
          ${kart('pi_konus.webp', 'Pi anlatıyor', 'Her konunun sesli mini dersi var: şekil adım adım çizilir, Pi anlatır. Görselle, hikâyeyle ya da kısa kuralla; hangisi işine yarıyorsa.')}
          ${kart('sandik_acik.webp', 'Ödüller ve seri', 'Yıldızlar, sandıklar, çıkartma albümü, Pi\'nin kostümleri ve haftalık lig. Hepsi çalışarak kazanılır; hiçbiri parayla satılmaz.')}
        </div></section>
      <section class="vt-bolum vt-dene" id="vt-dene"><p class="vt-ust-yazi">02 · Hemen dene</p><h2>Bir soru çöz, <em>farkı hisset.</em></h2><p class="vt-giris">Yanlış yapmaktan korkma: Pi, yanlışın nedenini bilir.</p>
        <div class="vt-demo vt-gor" id="vt-demo">${vitrinDemo()}</div></section>
      <div class="vt-gece vt-avci-bant">
        <section class="vt-bolum vt-avci"><p class="vt-ust-yazi">03 · Hata Avcısı</p><h2><span>Hatayı bul.</span> <span class="sari">Sebebini söyle.</span></h2>
          <div class="vt-sinema vt-gor" aria-label="Dedektif Pi, Ece'nin defterindeki hatayı buluyor">
            <div class="vt-sn-pi"><div class="vt-sn-isik" aria-hidden="true"></div>${kostum('dedektif', 'pi_dusun.webp', 'vt-sn-pi-img')}</div>
            <div class="vt-defter"><div class="vt-defter-bas">✏️ Ece'nin defteri</div>
              <ol><li><span>${U.fr(3, 4)} ile ${U.fr(3, 8)}: paylar eşit.</span></li><li class="hatali"><span>Paydası büyük olan daha büyüktür.</span><b class="vt-damga">HATA!</b></li><li><span>O hâlde ${U.fr(3, 8)} &gt; ${U.fr(3, 4)}.</span></li></ol>
              <div class="vt-buyutec" aria-hidden="true">🔍</div><div class="vt-kivilcim" aria-hidden="true">${'<i></i>'.repeat(8)}</div></div>
          </div>
          <p class="vt-sn-yazi">Pi'nin dedektif oyunu: başkasının çözümündeki hatanın <b>ilk başladığı adımı</b> bul, kimin haklı olduğuna karar ver, hatanın sebebini söyle. Ezber değil, muhakeme.</p></section>
      </div>
      <section class="vt-bolum vt-harita"><p class="vt-ust-yazi">04 · Harita</p><h2>Matematik Diyarı'nda <em>7 bölge,</em> 35 konu</h2><p class="vt-giris">Doğal sayılardan olasılığa, okuldaki sırayla ilerleyen tek bir harita. Bu hafta okulda işlenen konu haritada işaretlenir.</p>
        <div class="vt-bolgeler">${bolge}<button class="vt-bolge vt-bolge-cta" data-act="vt-basla"><b>🗺️</b><span>Yola çık →</span></button></div></section>
      <section class="vt-bolum vt-seri-bolum"><p class="vt-ust-yazi">05 · Lig ve seri</p><h2>Her gün bir adım. <em>Her adımda biraz daha ileri.</em></h2>
        <div class="vt-ikili">
          <div class="vt-sahne vt-gor"><div class="vt-sahne-gorsel vt-lig-sahne"><div class="vt-parilti" aria-hidden="true"></div>${kostum('kral', 'pi_sevin.webp', 'vt-kral')}
            ${[['🥈', 'Gümüş', 'sol'], ['🥇', 'Altın', 'orta'], ['💎', 'Elmas', 'sag']].map(([e, a, c]) => `<div class="vt-lig-rozet ${c}"><b>${e}</b><span>${a}</span></div>`).join('')}</div>
            <p class="vt-ust-yazi">Lig yolculuğun</p><h3>Hedefin hep bir üst lig.</h3><p>Haftalık ligde XP topla; Bronz'dan Elmas'a yüksel. İlk haftanda ligden düşmezsin.</p></div>
          <div class="vt-sahne vt-gor vt-seri"><div class="vt-sahne-gorsel"><div class="vt-alevli">${img('pi_sevin.webp', '', 'vt-seri-pi')}<span class="vt-alev" aria-hidden="true">🔥</span></div>
            <div class="vt-gunler">${['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((g, i) => `<div class="vt-gun ${i < 5 ? 'dolu' : ''}" style="--i:${i}"><i>${i < 5 ? '🔥' : ''}</i><span>${g}</span></div>`).join('')}</div></div>
            <p class="vt-ust-yazi">Günlük serin</p><h3>Bugün de geldin. Yarın da görüşelim.</h3><p>Gelemediğin gün seri koruyucun devreye girer. Kimse seni suçlamaz.</p></div>
        </div></section>
      <section class="vt-bolum vt-veli" id="vt-veli"><div class="vt-veli-yazi"><p class="vt-ust-yazi" style="text-align:left">06 · Veliler için</p><h2>Çocuğunuz <em>neyi neden</em> yanlış yapıyor?</h2>
        <ul class="vt-liste">
          <li><b>Haftalık rapor.</b> Raporda güçlü ve zorlanılan konular, sık düşülen kavram yanılgıları ve öneriler.</li>
          <li><b>Problem çözmenin hangi adımında zorlanıyor?</b> Anlama, plan yapma, hesaplama ve kontrol adımları ayrı ayrı ölçülür.</li>
          <li><b>Şifreli veli alanı.</b> Rapor ve ayarlar çocuğun göremeyeceği, size ait bir bölümde.</li>
          <li><b>Baskı yok.</b> Reklam, satın alma ısrarı, «can bitti» kilidi ya da suçlayıcı bildirim yok. Hatırlatma günde en fazla iki kez ve yalnızca siz açarsanız.</li>
        </ul></div>
        <div class="vt-rapor vt-gor" aria-hidden="true"><div class="vt-rapor-bas">📊 Haftalık rapor <span>örnek</span></div>
          ${[['Açılar', 86, 'var(--ok)'], ['Kesirler', 58, 'var(--accent)'], ['Alan ve çevre', 74, 'var(--blue)']].map(([a, y, r]) => `<div class="vt-cubuk"><span>${a}</span><i><b style="--w:${y}%;background:${r}"></b></i><em>%${y}</em></div>`).join('')}
          <div class="vt-rapor-not">🔎 Sık görülen tuzak: <b>paydası büyük olan kesir daha büyüktür</b> sanmak.</div>
          <div class="vt-rapor-not">🧩 Hesaplamada değil, <b>problemi anlamada</b> zorlanıyor.</div></div></section>
      <section class="vt-bolum" id="vt-sss"><p class="vt-ust-yazi">07 · Merak edilenler</p><h2>Sık sorulanlar</h2>${sss}</section>
      <div class="vt-gece vt-final-bant">
        <div class="vt-yildizlar" aria-hidden="true">${yildiz}</div>
        <section class="vt-son vt-gor"><div class="vt-roket">${img('pi_roket.webp', '', 'vt-son-pi')}<i class="vt-iz" aria-hidden="true"></i></div><h2><span>Pi seni</span> <span class="sari">bekliyor!</span></h2><p class="vt-alt">İlk dersin birkaç dakika sürer.</p><button class="btn vt-btn-sari" data-act="vt-basla">Hemen başla</button></section>
        <footer class="vt-alt-bilgi"><div class="vt-alt-sutun">
          <div><b>Keşfet</b><a href="#vt-nasil">Nasıl çalışır</a><a href="#vt-dene">Bir soru dene</a><a href="hakkimizda/">Hakkımızda</a></div>
          <div><b>Birlikte</b><a href="#vt-veli">Veliler için</a><a href="ogretmenler/">Öğretmenler için</a><a href="#vt-sss">Sık sorulanlar</a></div>
          <div><b>Gizlilik ve destek</b><a href="cocuklar/">Çocuklar için gizlilik</a><a href="gizlilik/">Gizlilik politikası</a><a href="kosullar/">Kullanım koşulları</a><a href="veri-sil/">Verilerimi sil</a><a href="mailto:destek@matematikyolu.com">destek@matematikyolu.com</a></div>
        </div><p>© 2026 Matematik Yolu · Reklamsız · Türkiye'de geliştirildi</p></footer>
      </div>
    </div>`;
  }

  /* Vitrinde tek soruluk deneme (ezelingo'nun «Bir ders dene» bölümünden esinlendi, kendi içeriğimiz): yanlış şıkkın
     kavram yanılgısı açıklanır, doğruda kutlama. Sayfanın yalnız bu kutusu yenilenir (kaydırma ve görünme animasyonları bozulmasın). */
  const VT_PIZZA = (n, renk) => { const r = 34, c = 40; let d = ''; for (let i = 0; i < n; i++) { const a0 = -Math.PI / 2 + i * 2 * Math.PI / n, a1 = a0 + 2 * Math.PI / n;
      d += `<path d="M${c} ${c}L${(c + r * Math.cos(a0)).toFixed(1)} ${(c + r * Math.sin(a0)).toFixed(1)}A${r} ${r} 0 0 1 ${(c + r * Math.cos(a1)).toFixed(1)} ${(c + r * Math.sin(a1)).toFixed(1)}Z" fill="${i === 0 ? renk : '#FFE7B3'}" stroke="#C47A1E" stroke-width="2"/>`; }
    return `<svg viewBox="0 0 80 80" width="80" height="80" aria-hidden="true">${d}</svg>`; };
  const VT_DEMO = [
    { t: `${U.fr(1, 8)}`, mis: 'Payda büyüdükçe kesir büyür sanmak, en sık düşülen tuzaklardan biri! Pizzayı 8 parçaya bölersen her dilim <b>daha küçük</b> olur.' },
    { t: `${U.fr(1, 4)}`, ok: true },
    { t: 'İkisi eşit', mis: 'Pay ikisinde de 1, ama bütünler farklı sayıda parçaya bölünmüş. 4 parçaya bölünen pizzanın dilimi <b>daha büyük</b>.' }];
  function vitrinDemo() { const d = A.vtDemo;
    const soru = `<div class="vt-demo-soru"><div class="vt-demo-pi">${onbPiImg(d != null ? (VT_DEMO[d].ok ? 'pi_sevin.webp' : 'pi_dusun.webp') : 'pi_konus.webp', 84)}</div><p>Bir pizza 4, diğeri 8 eşit dilime bölündü. Hangi dilim <b>daha büyük</b>?</p></div>`;
    const siklar = `<div class="vt-demo-siklar">${VT_DEMO.map((o, i) => `<button class="opt ${i === d ? (o.ok ? 'right' : 'wrong') : ''}" data-act="vt-demo" data-v="${i}" ${d != null && VT_DEMO[d].ok ? 'disabled' : ''}><span>${o.t}</span></button>`).join('')}</div>`;
    let fb = '';
    if (d != null) fb = VT_DEMO[d].ok
      ? `<div class="vt-demo-fb ok"><b>🎉 Harika!</b> 4 dilime bölünen pizzanın her dilimi daha büyüktür. Böyle 35 konu seni bekliyor.<button class="btn" data-act="vt-basla">Hemen başla</button></div>`
      : `<div class="vt-demo-fb hata"><b>🤔 Bir daha düşün!</b> ${VT_DEMO[d].mis}<div class="vt-pizzalar">${VT_PIZZA(4, '#FF9F1C')}<span>${U.fr(1, 4)}</span>${VT_PIZZA(8, '#FF9F1C')}<span>${U.fr(1, 8)}</span></div></div>`;
    return soru + siklar + fb;
  }
  // Kaydırınca beliren bölümler. Hareket azaltılmışsa ya da IntersectionObserver yoksa her şey baştan görünür.
  /* Simgeler (07.11.2026, görsel tutarlılık): telefon emojileri her cihazda farklı ve düz görünüyordu; Pi'nin 3B diliyle uyumlu
     Microsoft Fluent 3D simgeleri (MIT lisansı, img/emo/, 96 px webp) kullanılır. render() çıktısındaki metin parçalarında
     eşleşen emoji <img class="emj"> olur; etiket içi (öznitelik), <textarea>, <svg>, <option>, <title> atlanır (rapor metni,
     çizimler ve seçme kutuları düz kalır). Yeni emoji eklenirse EMO tablosuna eklenip img/emo/'ya indirilmeli (CLAUDE.md §3.13). */
  const EMO = {"⏰":"alarm_clock","⏱":"stopwatch","⏳":"hourglass_not_done","☁":"cloud","⚖":"balance_scale","⚠":"warning","⚡":"high_voltage","⚽":"soccer_ball","✅":"check_mark_button","✉":"envelope","✏":"pencil","✨":"sparkles","❓":"red_question_mark","➕":"plus","⭐":"star","🌈":"rainbow","🌋":"volcano","🌟":"glowing_star","🌱":"seedling","🌳":"deciduous_tree","🌸":"cherry_blossom","🌻":"sunflower","🍉":"watermelon","🍎":"red_apple","🍕":"pizza","🍦":"soft_ice_cream","🍩":"doughnut","🍫":"chocolate_bar","🎁":"wrapped_gift","🎂":"birthday_cake","🎈":"balloon","🎉":"party_popper","🎓":"graduation_cap","🎡":"ferris_wheel","🎨":"artist_palette","🎬":"clapper_board","🎯":"bullseye","🎲":"game_die","🎵":"musical_note","🏀":"basketball","🏁":"chequered_flag","🏅":"sports_medal","🏆":"trophy","🏙":"cityscape","🏟":"stadium","🏠":"house","🏡":"house_with_garden","🏦":"bank","🏫":"school","🏰":"castle","🏷":"label","🐉":"dragon","🐘":"elephant","🐙":"octopus","🐢":"turtle","🐧":"penguin","🐨":"koala","🐬":"dolphin","🐯":"tiger_face","🐰":"rabbit_face","🐼":"panda","👆":"backhand_index_pointing_up","👇":"backhand_index_pointing_down","👋":"waving_hand","👍":"thumbs_up","👑":"crown","👕":"t_shirt","👤":"bust_in_silhouette","👥":"busts_in_silhouette","💎":"gem_stone","💙":"blue_heart","💚":"green_heart","💛":"yellow_heart","💡":"light_bulb","💪":"flexed_biceps","💬":"speech_balloon","💯":"hundred_points","💵":"dollar_banknote","📅":"calendar","📈":"chart_increasing","📊":"bar_chart","📋":"clipboard","📌":"pushpin","📏":"straight_ruler","📐":"triangular_ruler","📒":"ledger","📖":"open_book","📗":"green_book","📘":"blue_book","📚":"books","📝":"memo","📞":"telephone_receiver","📥":"inbox_tray","📩":"envelope_with_arrow","📬":"open_mailbox_with_raised_flag","📱":"mobile_phone","📲":"mobile_phone_with_arrow","📴":"mobile_phone_off","📺":"television","🔁":"repeat_button","🔄":"counterclockwise_arrows_button","🔊":"speaker_high_volume","🔍":"magnifying_glass_tilted_left","🔎":"magnifying_glass_tilted_right","🔑":"key","🔒":"locked","🔔":"bell","🔕":"bell_with_slash","🔢":"input_numbers","🔥":"fire","🔧":"wrench","🔬":"microscope","🔷":"large_blue_diamond","🔺":"red_triangle","🕵":"detective","🖼":"framed_picture","🗑":"wastebasket","🗝":"old_key","🗳":"ballot_box_with_ballot","🗺":"world_map","😄":"grinning_face_with_smiling_eyes","😟":"worried_face","🙂":"slightly_smiling_face","🙌":"raising_hands","🚀":"rocket","🚗":"automobile","🚫":"prohibited","🚲":"bicycle","🛑":"stop_sign","🛒":"shopping_cart","🛠":"hammer_and_wrench","🛡":"shield","🤔":"thinking_face","🤖":"robot","🤝":"handshake","🤩":"star_struck","🥇":"1st_place_medal","🥈":"2nd_place_medal","🥉":"3rd_place_medal","🥧":"pie","🦁":"lion","🦅":"eagle","🦉":"owl","🦊":"fox","🦋":"butterfly","🦒":"giraffe","🦔":"hedgehog","🧊":"ice","🧑‍🏫":"teacher","🧒":"child","🧠":"brain","🧩":"puzzle_piece","🧬":"dna","🧭":"compass","🧮":"abacus","🧱":"brick","🧸":"teddy_bear","🧾":"receipt","🪙":"coin","🪜":"ladder","🪤":"mouse_trap","🪵":"wood","👨‍👩‍👧":"busts_in_silhouette"};
  const EMO_RE = new RegExp('(' + Object.keys(EMO).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gu');
  const EMO_ATLA = /^<(textarea|svg|option|title|select)\b/i, EMO_BIT = /^<\/(textarea|svg|option|title|select)\s*>/i;
  function emojiSar(html) {
    if (!html) return html;
    const P = html.split(/(<[^>]*>)/); let atla = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; if (!p) continue;
      if (p[0] === '<') { if (EMO_ATLA.test(p) && !/\/>$/.test(p)) atla++; else if (EMO_BIT.test(p)) atla = Math.max(0, atla - 1); continue; }
      if (atla || !/[\u2600-\u27BF\u2B50\u23E9-\u23FA\u231A\u231B\uD83C-\uD83E]/.test(p)) continue;
      P[i] = p.replace(/\uFE0F/g, '').replace(EMO_RE, (e) => `<img class="emj" src="img/emo/${EMO[e]}.webp" alt="${e}" draggable="false">`);
    }
    return P.join('');
  }
  /* Yeni sürüm uyarısı (07.11.2026): build.py her yayında sw.js'e sürüm özeti yazar; tarayıcı yeni service worker'ı kurup
     devraldığında (controllerchange) açık sayfa hâlâ eski koddadır. Ders sırasında hiçbir şey göstermeyiz; ders dışındayken
     üstte küçük bir şerit: «Yeni sürüm hazır · Yenile». Uygulama arka plandan dönünce güncelleme yoklanır. */
  if ('serviceWorker' in navigator) {
    let vardi = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!vardi) { vardi = true; return; } A.yeniSurum = true; surumOtomatik(); });
    const yokla = () => navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => { });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') yokla(); else surumOtomatik(true); });
    setInterval(() => { if (document.visibilityState === 'visible') yokla(); }, 10 * 60 * 1000);
    try { if (sessionStorage.getItem('my_guncellendi')) { sessionStorage.removeItem('my_guncellendi'); setTimeout(() => toast('✨ Matematik Yolu güncellendi'), 900); } } catch (e) { }
  }
  /* Otomatik güncelleme (07.11.2026, proje sahibi: «alttaki Yenile yazısını görmek zor; değişiklikleri kullanıcı hemen görsün»):
     yeni sürüm devralınınca sayfa kendiliğinden yenilenir, ama yalnız güvenli anda: ders, ders sonu, sandık sahnesi, açık pencere,
     kayıt ve yazı yazılan bir kutu yokken. Değilse beklenir; çocuk haritaya dönünce (render) ya da uygulama arka plana geçince yenilenir.
     Önce kayıt ve bekleyen gönderimler yapılır. Döngüye girmesin diye 2 dakikada en fazla bir kez. */
  function surumGuvenli(arka) {
    if (A.view === 'lesson' || A.view === 'end' || A.sahne || A.modal || A.oyModal || A.secici) return false;
    if (!A.st || !A.st.profile) return false;
    if (arka) return true;
    const el = document.activeElement; return !(el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  }
  let surumYenileniyor = false;
  function surumOtomatik(arka) {
    if (!A.yeniSurum || surumYenileniyor || !surumGuvenli(arka)) return;
    try { const son = +sessionStorage.getItem('my_guncelleme_at') || 0; if (Date.now() - son < 120000) return; sessionStorage.setItem('my_guncelleme_at', String(Date.now())); sessionStorage.setItem('my_guncellendi', '1'); } catch (e) { }
    surumYenileniyor = true; save();
    try { if (A.st.aile && A.st.aile.kirli) aileGonder(); pilotGonder(); istatGonder(); } catch (e) { }
    setTimeout(() => location.reload(), arka ? 50 : 500);
  }
  const surumSerit = () => A.yeniSurum && !A.yeniSurumSonra && !surumYenileniyor && A.view !== 'lesson' && A.view !== 'end' && !surumGuvenli() ? `<div class="surum-serit" role="status">✨ Yeni sürüm hazır <button class="btn small" data-act="surum-yenile">Yenile</button><button class="surum-x" data-act="surum-sonra" aria-label="Sonra">✕</button></div>` : '';
  /* Manzara resimleri ekrana yaklaşınca yüklenir (07.11.2026, zayıf telefon ölçümü): 7 bölge fonu ~900 KB; hepsi açılışta
     inince yavaş 4G'de ilk açılışı ve ses indirmeyi yavaşlatıyordu. Yüklenen bir daha beklemez (GEC_YUKLU). */
  const GEC_YUKLU = new Set(); let gecGozcu = null;
  function gecUygula(el) {
    const f = el.getAttribute('data-fon'), b = el.getAttribute('data-bg');
    if (f) { el.style.setProperty('--fon', `url(${f})`); el.removeAttribute('data-fon'); GEC_YUKLU.add(f); }
    if (b) { el.style.backgroundImage = `url(${b})`; el.removeAttribute('data-bg'); GEC_YUKLU.add(b); }
    if (b && el.parentElement) el.parentElement.querySelectorAll('[data-bg]').forEach(gecUygula);
  }
  function gecYukle() {
    const L = $app.querySelectorAll('[data-fon],[data-bg]'); if (!L.length) return;
    if (!('IntersectionObserver' in window)) { L.forEach(gecUygula); return; }
    if (gecGozcu) gecGozcu.disconnect();
    gecGozcu = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { gecUygula(e.target); gecGozcu.unobserve(e.target); } }), { rootMargin: '900px 400px' });
    L.forEach(el => gecGozcu.observe(el));
  }
  function vitrinCanlandir() {
    const kok = $app.querySelector('.vt'); if (!kok) return;
    let az = false; try { az = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }
    if (az || !('IntersectionObserver' in window)) { kok.querySelectorAll('.vt-gor').forEach(e => e.classList.add('gorundu')); return; }
    kok.classList.add('vt-anim');
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('gorundu'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .12 });
    kok.querySelectorAll('.vt-gor').forEach(e => io.observe(e));
  }

  /* =================== RENDER =================== */
  // Okuma kolaylığı: daha büyük yazı, geniş harf/kelime/satır aralığı, Lexend yazı tipi (yalnız açılınca indirilir; yoksa Nunito kalır)
  function kolayUygula() {
    const on = !!(A.st && A.st.settings && A.st.settings.kolay); document.documentElement.classList.toggle('kolay', on);
  }
  function render() {
    kolayUygula();
    let h = '';
    if (A.secici) h = viewSecici();
    else if (pilotDavetGoster()) h = viewPilotDavet();
    else if (vitrinGoster()) h = viewVitrin();
    else if (rolGoster()) h = viewRol();
    else if (!A.st.profile) h = viewOnboard();
    else if (A.view === 'lesson') h = viewLesson();
    else if (A.view === 'end') h = viewEnd();
    else h = { yol: viewHome, kitap: viewBooks, pratik: viewPractice, lig: viewLeague, profil: viewProfile, veli: viewParent }[A.tab]();
    h += surumSerit();
    if (A.yeniSurum) setTimeout(() => surumOtomatik(), 0);
    yakinlastir(!(vitrinGoster() && !A.st.profile));
    const masa = !A.secici && !pilotDavetGoster() && !vitrinGoster() && !!A.st.profile && A.view !== 'lesson' && A.view !== 'end' && masaGenis();
    if (masa) h += yanPanel();
    $app.classList.toggle('masa', !!masa);
    document.body.classList.toggle('desenli', h.includes('<nav class="nav"') && A.tab !== 'yol');  // matematik deseni yalnız sekme ekranlarında (:has() seçicisi zayıf telefonda kaydırmayı yavaşlattı)
    $app.classList.toggle('ders-genis', !A.secici && !!A.st.profile && (A.view === 'lesson' || A.view === 'end') && dersGenis());
    if (A.modal) h += '<div class="modal-bg" data-act="close-modal"></div>' + A.modal;
    if (A.sahne) h += `<div class="ss-tam" role="dialog" aria-label="Sandık">${sandikSahneHtml(A.sahne, 'sahne-kapat')}</div>`;
    // Tek harita uzun: aynı ekranda yeniden çizerken kaydırma yerinde kalsın; haritaya yeni gelince sıradaki düğüme git
    const onceki = A._ekran, sc0 = $app.querySelector('.scroll'), y0 = scrollY, t0 = sc0 ? sc0.scrollTop : 0;
    $app.classList.toggle('genis', A._vitrin = vitrinGoster() && !A.secici && !pilotDavetGoster());
    $app.innerHTML = emojiSar(h);
    A._ekran = A.secici ? 'secici' : pilotDavetGoster() ? 'pdavet' : A._vitrin ? 'vitrin' : !A.st.profile ? 'onb' : (A.view === 'lesson' || A.view === 'end') ? A.view : A.tab;
    if (A._ekran === 'vitrin') vitrinCanlandir();
    gecYukle(); if (A._geriY == null) yerYaz();
    if (A._ekran === 'yol') {
      const sc = $app.querySelector('.scroll');
      if (onceki === 'yol') { if (sc) sc.scrollTop = t0; scrollTo(0, y0); } else if (A._geriY != null) { const y = A._geriY; A._geriY = null; requestAnimationFrame(() => scrollTo(0, y)); } else requestAnimationFrame(() => haritaKaydir());
      requestAnimationFrame(izCiz); setTimeout(izCiz, 400); requestAnimationFrame(() => requestAnimationFrame(haritaIzle));
    } else if (A._geriY != null && A._ekran === A.tab) { const y = A._geriY; A._geriY = null; requestAnimationFrame(() => scrollTo(0, y)); }
  }

  /* =================== AKIŞ =================== */
  const TIPS = ['Hata yapmak, beynin yeni bağlantılar kurmasıdır.', 'Her gün 10 dakika, haftada bir saatten daha etkilidir.', 'Zorlandığın soru, en çok öğrendiğin sorudur.', 'Bir konuyu birine anlatabiliyorsan, gerçekten öğrenmişsindir.', 'Unuttuğun konuyu tekrar etmek, onu daha kalıcı yapar.', 'Uykudan önce yaptığın kısa tekrar, ertesi güne taşınır.'];
  function startSession(mode, skillId, theme, ek) {
    A.modal = null; A.ses = E.newSession(A.st, mode, skillId, theme); if (ek) Object.assign(A.ses, ek);
    if (!['speed', 'placement'].includes(mode)) { $app.innerHTML = `<div class="mid">${mascot('', 110)}<div class="muted" style="font-weight:900;letter-spacing:.08em">HAZIRLANIYOR…</div><p style="font-weight:800;max-width:300px;text-align:center">💡 ${pick(TIPS)}</p></div>`; return setTimeout(() => startSession2(mode, skillId), 900); }
    startSession2(mode, skillId);
  }
  function startSession2(mode, skillId) {
    if (mode === 'placement') { A.ses.plan = E.placementPlan(); A.ses.len = A.ses.plan.length; }
    if (mode === 'olcme') A.ses.form = A.olcmeForm || 'on';
    if (A.ses.format && mode !== 'lesson' && mode !== 'learn') A.ses.format = null;
    A.ses.showCard = !!A.ses.format;
    if (mode === 'speed') { A.ses.left = 60; clearInterval(A.timer); A.timer = setInterval(() => { A.ses.left -= 1; if (A.ses.left <= 0) { clearInterval(A.timer); finishSession(); } else if (A.view === 'lesson' && !A.fb) { const t = document.querySelector('.timer'); if (t) t.textContent = Math.ceil(A.ses.left) + ' sn'; const p = document.querySelector('.prog>i'); if (p) p.style.width = (100 * (1 - A.ses.left / 60)) + '%'; } }, 1000); }
    A.view = 'lesson'; pilot('ders_basla', { mod: mode, beceri: skillId || undefined }); if (A.ses.showCard) pilot('kart', { beceri: skillId, bicim: A.ses.format }); sfx.swoosh(); sahneHazirla(); if (mode === 'exam') setTimeout(() => piSay('bolge_sinav'), 200); else if (!A.ses.showCard && !['speed', 'placement'].includes(mode)) setTimeout(() => piSay('ders_basla'), 200);
    if (!A.ses.showCard) nextQuestion(); else { render(); if (A.st.settings.voice) setTimeout(() => sayCard(skillId, A.ses.format), 300); }
  }
  // Ders ortası mola ekranı (kısa, motive edici)
  function interstitial() {
    const acc = A.ses.answered.length ? A.ses.correct / A.ses.answered.length : 0;
    const msg = acc >= .85 ? 'Bravo! Yarıyı geçtin, ateş gibisin!' : acc >= .6 ? 'Yarı yoldasın, harika gidiyorsun!' : 'Yarıyı geçtin! Her soru seni güçlendiriyor.';
    $app.innerHTML = `<div class="mid">${mascot('happy', 150)}<h1>${msg}</h1><div class="muted" style="font-weight:800">${A.ses.correct} doğru · ⚡ ${A.ses.xp} XP</div></div>`;
    sfx.fire(); piSay('yari'); setTimeout(() => nextQuestion(), 1700);
  }
  // Takılınca yönlendirme: 25 sn hiçbir şeye dokunmazsa Pi ipucuna yönlendirir.
  // Pi ya da soru okuması sürerken ASLA araya girmez (17.10.2026: iPhone'da soru okunurken yarıda kesiliyordu); dokunuş sayacı sıfırlar.
  const sesSuruyor = () => { try { return (window.speechSynthesis && speechSynthesis.speaking) || (AUDIO.cur && !AUDIO.cur.paused && !AUDIO.cur.ended); } catch (e) { return false; } };
  function idleKur(ms = 25000) {
    clearTimeout(A.idle); if (!A.q) return; const uid = A.q.uid;
    A.idle = setTimeout(() => {
      if (A.view !== 'lesson' || !A.q || A.q.uid !== uid || A.fb || A.ses.mode === 'speed' || A.ses.mode === 'olcme') return;
      if (sesSuruyor()) return idleKur(6000);
      piSay('yonlendir'); const h = document.querySelector('[data-act="hint"]'); if (h) h.classList.add('nudge');
    }, ms);
  }
  function nextQuestion() {
    const temelBekliyor = A.ses.temelKontrol && A.ses.temelKontrol.n < E.TEMEL_SORU;
    if (A.ses.mode !== 'speed' && A.ses.i >= A.ses.len && !A.ses.lastWrong && !temelBekliyor) return finishSession();
    if (!temelBekliyor && !A.ses.halfShown && ['lesson', 'review', 'mix', 'learn'].includes(A.ses.mode) && A.ses.i >= Math.ceil(A.ses.len / 2) && A.ses.i < A.ses.len && !A.ses.lastWrong) { A.ses.halfShown = true; return interstitial(); }
    A.q = E.nextQ(A.st, A.ses); A.sel = null; A.input = '';
    A.tb = A.q.type === 'tablo' ? A.q.satirlar.map(() => null) : null; A.kur = A.q.type === 'kur' ? [] : null;
    A.olc = A.q.type === 'olc' ? { aci: 0 } : null; A.graf = A.q.type === 'graf' ? A.q.kategoriler.map(() => 0) : null;
    A.kes = A.q.type === 'kes' ? { parca: A.q.parca || 1, on: Array(A.q.parca || 1).fill(false), konum: null } : null;
    A.mt = A.q.type === 'match' ? { L: U.shuffle(A.q.pairs.map((_, i) => i)), R: U.shuffle(A.q.pairs.map((_, i) => i)), sL: null, sR: null, done: [], mist: 0, bad: null, just: null } : null; A.hinted = false; A.showHint = false; A.fb = null; A.deneme = 1; A.elenen = []; A.ikinci = null; A.t0 = Date.now(); render();
    const lb = document.getElementById('lbody'); if (lb) lb.scrollTop = 0;
    if (A.q.rescue) setTimeout(() => piSay('telafi_soru', (A.ses.lastLevel || 1) <= 1 ? [0] : []), 250);  // en kolay seviyede telafi daha kolay değildir
    idleKur();
  }
  // Doğru cevap kutlaması: seviye seriye göre yükselir
  /* ---------------- Bilim kurgu kutlama sahneleri (Higgsfield) ----------------
     Seride (3, 5, 8, sonra her 5) ve ders sonunda 2–3 sn'lik kısa sahne. Dokununca geçilir, bitince kendiliğinden kapanır.
     Sıradan doğru cevapta sahne YOK (ders temposu bozulmasın). Hareketi azalt açık cihazlarda hiç oynatılmaz. */
  const SAHNE = { telafi: { yazi: '💪 Hatandan öğrendin!' }, ates: { yazi: '🔥 3 Seri!' }, durdurulamaz: { yazi: 'DURDURULAMAZ!' }, efsane: { yazi: 'EFSANE!' }, bitti: { yazi: '' } };
  const sahneBlob = {};
  // MP4 (H.264) daha küçük ve telefonların hepsinde oynar; oynatamayan tarayıcıda WebM (VP9)
  const SAHNE_UZANTI = (() => { try { const v = document.createElement('video'); return v.canPlayType('video/mp4; codecs="avc1.4D401E"') ? '.mp4' : '.webm'; } catch (e) { return '.mp4'; } })();
  const sahneHazirla = () => ['ahsap', 'nadir', 'efsane'].forEach(n => [0, 1].forEach(a => { const im = new Image(); im.src = sandikSrc(n, a); })) || Object.keys(SAHNE).forEach(k => { if (sahneBlob[k]) return; fetch('img/sahne_' + k + SAHNE_UZANTI).then(r => r.ok ? r.blob() : null).then(b => { if (b) sahneBlob[k] = URL.createObjectURL(b); }).catch(() => { }); });
  const sahneOyna = (ad, bitince) => {
    const azalt = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (azalt || !sahneBlob[ad]) { if (bitince) bitince(); return false; }
    const d = document.createElement('div'); d.className = 'sahne'; d.setAttribute('role', 'presentation');
    d.innerHTML = `<video muted playsinline autoplay preload="auto" src="${sahneBlob[ad]}"></video>${SAHNE[ad].yazi ? `<div class="sahne-yazi">${SAHNE[ad].yazi}</div>` : ''}<div class="sahne-gec">Geçmek için dokun</div>`;
    let kapandi = false; const kapat = () => { if (kapandi) return; kapandi = true; d.classList.add('kapan'); setTimeout(() => d.remove(), 220); if (bitince) bitince(); };
    d.addEventListener('pointerdown', kapat); document.body.appendChild(d);
    const v = d.querySelector('video'); v.addEventListener('ended', kapat); v.play().catch(kapat); setTimeout(kapat, 4200);
    return true;
  };
  const seriSahnesi = (st) => st === 3 ? 'ates' : st === 5 ? 'durdurulamaz' : (st === 8 || (st > 8 && st % 5 === 0)) ? 'efsane' : null;
  function celebrate(q, gain) {
    const st = A.ses.streak, b = document.querySelector('[data-act="check"]'), r = b ? b.getBoundingClientRect() : null;
    const word = q.rescue ? pick(PRAISE_RESCUE) : pick(PRAISE.filter(w => w !== A.sonOvgu)); if (!q.rescue) A.sonOvgu = word; A.fb.word = word;
    // Telafi doğrusu: hatasını düzelten çocuğa aksiyonlu "güçlendin" sahnesi (oynatılamazsa eski filiz efekti)
    if (q.rescue && A.ses.mode !== 'speed' && sahneOyna('telafi')) { sfx.grow(); if (navigator.vibrate) try { navigator.vibrate([30, 40, 60]); } catch (e) { } setTimeout(() => say(`pi_telafi_${PRAISE_RESCUE.indexOf(word) + 1}`, word, false), 300); return; }
    const tier = window.MY_FX ? window.MY_FX.correct({ streak: st, rescue: q.rescue, xp: gain, word, origin: r ? { x: r.left + r.width / 2, y: r.top } : null }) : 'normal';
    ({ normal: sfx.ok, calm: sfx.ok, fire: sfx.fire, unstop: sfx.unstop, legend: sfx.legend, rescue: sfx.grow }[tier] || sfx.ok)();
    if (navigator.vibrate) try { navigator.vibrate(tier === 'normal' || tier === 'calm' ? 25 : [30, 40, 60]); } catch (e) { }
    if (A.ses.mode === 'speed') return;
    const sh = seriSahnesi(st); if (sh && !q.rescue) setTimeout(() => sahneOyna(sh), 350);
    // Sayı söyleyen replik ("Üç doğru üst üste!") yalnız seri tam o sayıdayken; 4, 6, 7… doğruda sayısız replik (25.10.2026)
    const seriSoyle = (grup, sayili, n) => { const arr = PI[grup] || [], sayisiz = arr.map((_, i) => i).filter(i => i !== sayili), i = st === n ? Math.floor(Math.random() * arr.length) : pick(sayisiz); if (arr[i]) say(`pi_${grup}_${i + 1}`, arr[i], false); };
    // 07.11.2026 (proje sahibi: «doğru yaptıkça Pi gaza getirmiyor»): her doğruda Pi konuşur. Seri replikleri yalnız 3, 5, 8 ve
    // sonra her 5'te (sahnelerle aynı anlar); aradaki doğrularda övgü (aynısı üst üste gelmez). Eskiden övgü %40 olasılıktaydı.
    if (tier === 'rescue') say(`pi_telafi_${PRAISE_RESCUE.indexOf(word) + 1}`, word, false);
    else if (st === 3) seriSoyle('seri3', 0, 3); else if (st === 5) seriSoyle('seri5', 1, 5); else if (st >= 8 && (st - 8) % 5 === 0) seriSoyle('seri8', -1, 8);
    else say(`pi_bravo_${PRAISE.indexOf(word) + 1}`, word, false);
  }
  // Sayı cevabı doğruya gerçekten yakın mı? ("Neredeyse!", "Az kaldı!" yalnız o zaman söylenir)
  const cevapYakin = (q) => { if (q.type !== 'input') return false; const v = parseFloat(String(A.input).replace(',', '.')), a = parseFloat(String(q.answer).replace(',', '.')); return isFinite(v) && isFinite(a) && v !== a && Math.abs(v - a) <= Math.max(1, Math.abs(a) * 0.1); };
  function checkAnswer() {
    const q = A.q, ans = q.type === 'tablo' ? A.tb.slice() : q.type === 'kur' ? A.kur.slice() : q.type === 'input' ? A.input : q.type === 'kes' ? { parca: A.kes.parca, boyali: A.kes.on.filter(Boolean).length, konum: A.kes.konum } : q.type === 'olc' ? { aci: A.olc.aci } : q.type === 'graf' ? { h: A.graf.slice() } : A.sel; if (ans === null || ans === '') return;
    const res = E.check(q, ans), ms = Date.now() - A.t0;
    // Tahmin: doğru/yanlış denmez, not edilir; çocuk çözünce tahminiyle karşılaştırılır
    if (q.atolye && q.atolye.asama === 'tahmin') {
      res.secilen = q.options[ans].t; const gain = E.record(A.st, A.ses, q, res, ms, false);
      A.fb = { tahmin: true, secilen: res.secilen, gain }; save(); sfx.tap(); render(); return;
    }
    // İkinci şans: cevabı söylemeden hedefli ipucu, bir yeniden deneme
    if (!res.ok && (A.deneme || 1) === 1 && E.ikinciSansUygun(A.ses, q)) {
      const yakin = cevapYakin(q); E.yanilgiNotu(A.st, q, res.mis); A.deneme = 2;
      const once = q.type === 'input' ? A.input.replace('.', ',') : q.type === 'kur' ? `${kurMetin(q, A.kur)}${res.deger ? ' = ' + res.deger : ''}` : null;
      if (q.type === 'tablo') (res.yanlisSatir || []).forEach(i => { A.tb[i] = null; }); // yanlış satırlar boşalır, doğrular kalır
      else if (q.type === 'kur') A.kur = [];
      else if (q.type !== 'input' && !['kes', 'olc', 'graf'].includes(q.type)) { A.elenen.push(A.sel); A.sel = null; } else if (q.type === 'input') A.input = '';
      A.ikinci = { ipucu: ikinciIpucu(q, res), once }; save();
      sfx.bad(); if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) { }
      piSay('tekrar_dene', yakin ? [] : [0]); render(); const s = document.querySelector('.ikinci'); if (s) s.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); idleKur(); return;
    }
    const kanit = res.ok ? ((A.deneme === 2 || A.hinted) ? 'ipucu' : 'ilk') : 'cozum';
    const gain = E.record(A.st, A.ses, q, res, ms, A.hinted || A.deneme === 2, kanit);
    A.fb = { ok: res.ok, mis: res.mis, ac: res.ac, gain, kanit }; save();
    if (res.ok) celebrate(q, gain); else { sfx.bad(); if (navigator.vibrate) try { navigator.vibrate(120); } catch (e) { } if (A.ses.mode !== 'speed') piSay('yanlis', cevapYakin(q) ? [] : [2]); }
    if (A.ses.mode === 'speed') { A.fb = null; render(); const lb = document.getElementById('lbody'); if (!res.ok) toast(`Doğrusu: ${q.type === 'input' ? esc(q.answer) : q.type === 'cmp' ? esc(q.options.find(o => o.ok).t) : q.options.find(o => o.ok).t}`); A.ses.lastWrong = false; return nextQuestion(); }
    render();
    if (!res.ok) { const s = document.querySelector('.lbody'); if (s) { s.classList.add('shake'); } }
  }
  function finishSession() {
    clearInterval(A.timer); stopVoice();
    if (A.ses.mode === 'placement') E.applyPlacement(A.st, A.ses);
    if (A.ses.mode === 'speed') A.st.speedBest = Math.max(A.st.speedBest, A.ses.correct);
    A.result = E.finish(A.st, A.ses); bildirimDers(); if (A.ses.odevId) { const o = sinifOdevler().find(x => x.id === A.ses.odevId); if (o && A.ses.odevOnce < o.hedef && o.n >= o.hedef) setTimeout(() => toast(`✅ «${esc(o.baslik)}» ödevini tamamladın! Öğretmenin görecek.`), 2200); } pilotDers('ders_bitti'); setTimeout(() => epostaRaporYukle(), 2500); setTimeout(() => tlGonder(true), 1800); setTimeout(() => sinifOzetGonder(true), 3200); if (A.ses.mode === 'olcme' && A.st.olcme && A.st.olcme[A.ses.form]) { const o = A.st.olcme[A.ses.form]; pilot('test', { form: A.ses.form, n: o.n, dogru: o.dogru, sure: o.sure, beceri: Object.fromEntries(o.beceri) }); } if (!['placement', 'hazir', 'olcme'].includes(A.ses.mode)) { const h = hazine(); if (h.anahtar < HAZINE_ANAHTAR && !h.acildi) { h.anahtar++; setTimeout(() => toast(h.anahtar >= HAZINE_ANAHTAR ? '🗝️ Bütün anahtarlar tamam! Hazine sandığı haritada.' : `🗝️ Hazine anahtarı ${h.anahtar}/${HAZINE_ANAHTAR}`), 1200); } } A.dersSandik = A.result.sandik ? { n: A.result.sandik, dokun: 0, acik: false, od: sandikOdulleri(A.result.sandik, A.result.gemsWon, ['speed', 'placement', 'hazir'].includes(A.ses.mode) ? null : dersTemasi(A.ses), CIK_SANS[A.result.sandik]) } : null; A.endSteps = endAdimlari(A.result, A.ses); A.endStep = 0; save(); if (CL) CL.dersBitti(A.ses).then(() => { if (A.tab === 'lig' && A.view !== 'lesson') render(); }); A.view = 'end'; A.fb = null; render(); sfx.win(); confetti(); setTimeout(sayacBaslat, 60); if (!['placement', 'speed', 'hazir'].includes(A.ses.mode)) for (let i = 1; i <= yildizSayisi(A.result.acc); i++) setTimeout(() => tone(660 + 160 * i, .22, 'triangle'), 900 + i * 350 + 150); if (!['speed', 'placement'].includes(A.ses.mode)) sahneOyna('bitti'); setTimeout(() => piSay(A.ses && A.ses.mode === 'speed' ? 'rekor' : A.result.trophy && A.result.trophy.pass ? 'bolge_kupa' : A.result.quests && A.result.quests.got.length ? 'gorev' : 'bitti'), 500);
    if (A.result.newBadges.length) setTimeout(sfx.badge, 700);
  }

  /* =================== OLAYLAR =================== */
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act]'); if (!el) return;
    if (A.view === 'lesson' && A.q && !A.fb && A.idle) idleKur();
    const act = el.dataset.act, v = el.dataset.v;
    switch (act) {
      case 'ust': if (UST[v]) { sfx.tap(); toast(UST[v]()); } break;
      case 'tab': if (v !== 'veli') { A.veliAcik = false; A.veliDuzenle = false; } if (v === 'lig') tlGonder(false); A.tab = v; A.view = 'home'; sfx.tap(); render(); window.scrollTo(0, 0); break;
      case 'yer-git': sfx.tap(); haritaKaydir(null, true); break;
      case 'theme': A.theme = v; sfx.tap(); document.querySelectorAll('.bolge-atla .chip').forEach(c => c.classList.toggle('on', c.dataset.v === v)); haritaKaydir(v, true); setTimeout(() => { const k = document.querySelector(`#bolge-${v} .komsu`); if (k && komsuSay[v] === undefined) k.click(); }, 700); break;
      case 'node': A.modal = skillModal(v); render(); break;
      case 'bil-ac': { const b = bil(); el.disabled = true; bildirimAboneOl().then(j => { b.abone = j; b.acik = true; b.onay = Date.now(); save(); return bildirimKaydet(); })
          .then(() => { toast('🔔 Bildirimler açık. O gün ders yapılmadıysa hatırlatma gelecek.'); render(); })
          .catch(e => { toast(e.message === 'izin' ? 'Bildirim izni verilmedi. İstediğiniz zaman yeniden açabilirsiniz.' : e.message === 'destek' ? 'Bu tarayıcı bildirimi desteklemiyor.' : 'Şu an açılamadı. İnternet bağlantısını kontrol edip tekrar deneyin.'); render(); }); break; }
      case 'bil-kapat': { const b = bil(), ab = b.abone; b.acik = false; b.abone = null; save(); render(); toast('🔕 Bildirimler kapatıldı.');
          if (ab) rpc('bildirim_sil', { p_endpoint: ab.endpoint }).catch(() => { });
          if (bilDestek()) navigator.serviceWorker.ready.then(k => k.pushManager.getSubscription()).then(s2 => s2 && s2.unsubscribe()).catch(() => { }); break; }
      case 'bil-saat1': case 'bil-saat2': { const b = bil(); b[act === 'bil-saat1' ? 'saat1' : 'saat2'] = v; if (dkS(b.saat2) < dkS(b.saat1) + 60) b.saat2 = BIL_SAAT2.find(t => dkS(t) >= dkS(b.saat1) + 60) || '20:30'; save(); render(); if (b.acik) bildirimKaydet().catch(() => { }); break; }
      case 'bil-dene': { if (!bilDestek()) break; navigator.serviceWorker.ready.then(k => k.showNotification('Pi seni bekliyor 🚀', { body: 'Bildirimler çalışıyor! Hatırlatmalar böyle görünecek.', icon: './img/simge2_192.png', tag: 'matematik-yolu-hatirlatma' })).catch(() => toast('Deneme bildirimi gösterilemedi.')); break; }
      case 'yol-sandik': { const [tid, i] = v.split('|'), th = THEMES.find(t => t.id === tid), sk = SKILLS.filter(x => x.theme === tid)[+i], k = `${tid}_${i}`;
        A.st.sandiklar = A.st.sandiklar || {};
        if (A.st.sandiklar[k]) { toast('Bu sandığı açtın. Yolda başka sandıklar var! 🗺️'); break; }
        if (E.crowns(E.eff(A.st.skills[sk.id])) < 1) { toast(`🔒 Önce «${sk.title}» konusunda 1 yıldız kazan, sandık açılsın.`); break; }
        const kazanc = E.sandikElmas('nadir'); A.st.sandiklar[k] = Date.now(); A.st.gems += kazanc;
        A.sahne = { n: 'nadir', dokun: 0, acik: false, ust: `${th.icon} ${bolgeAd(tid)} · yol sandığı`, btn: 'Süper!', od: sandikOdulleri('nadir', kazanc, tid, 1) }; save(); sfx.tap(); render(); break; }
      case 'komsu': { const k = KOMSU[v]; if (!k) break; const n = komsuSay[v] = komsuSay[v] === undefined ? 0 : (komsuSay[v] + 1) % k.soz.length;
        const b = el.querySelector('.kbal'); if (b) { b.textContent = k.soz[n]; b.classList.remove('acik'); void b.offsetWidth; b.classList.add('acik'); }
        el.classList.remove('tik'); void el.offsetWidth; el.classList.add('tik'); tone(520 + 80 * n, .12, 'triangle'); tone(780 + 80 * n, .12, 'triangle', .09);
        clearTimeout(el._t); el._t = setTimeout(() => { el.classList.remove('tik'); b && b.classList.remove('acik'); }, 4200); break; }
      case 'trophy': { const sk = SKILLS.filter(x => x.theme === v); if (A.st.trophies[v] || sk.every(x => E.crowns(E.eff(A.st.skills[x.id])) >= 1)) startSession('exam', null, v); else toast('🎓 Bu bölgedeki tüm konularda en az 1 yıldız topla, sınav açılsın!'); break; }
      case 'exam': startSession('exam', null, v); break;
      case 'hazir': startSession('hazir', null, v); break;
      case 'task': A.modal = taskModal(v); render(); break;
      case 'task-done': A.st.tasks[v] = Date.now(); A.st.xp += 30; A.st.week.xp += 30; save(); A.modal = null; render(); sfx.unstop(); toast('🛠️ Harika iş! +30 XP'); break;
      case 'book': A.book = +v; render(); break;
      case 'mt': if (!A.fb) matchTap(v); break;
      case 'close-modal': A.modal = null; if (A.oyModal) { A.oyModal = false; A.oy = null; A.aileBulunan = null; } render(); break;
      case 'okul': A.modal = okulModal(); render(); break;
      case 'okul-git': { const n = document.querySelector(`.path.harita [data-act=node][data-v="${v}"]`); if (n) n.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => { A.modal = skillModal(v); render(); }, n ? 350 : 0); break; }
      case 'okul-mod': A.st.okul = { mod: v, at: Date.now() }; save(); A.modal = v === 'kapali' ? null : okulModal(); render(); toast(v === 'kapali' ? 'Okul eşleştirmesi kapandı. İstediğin zaman haritadan açabilirsin.' : '📅 Haritan MEB yıllık planına göre ilerleyecek.'); break;
      case 'okul-sec': A.st.okul = { mod: 'elle', sk: v, at: Date.now() }; save(); A.modal = null; render(); toast(`🏫 Okulda «${SKILL[v].title}» konusundasınız. Haritada işaretledim.`); break;
      case 'start': startSession('lesson', v); break;
      case 'learn': startSession('learn', v); break;
      case 'fmt': A.ses.formatTried.push(A.ses.format); A.ses.format = v; render(); sayCard(A.ses.skill, v); break;
      case 'other-fmt': { E.rewardFormat(A.st, A.ses.format, 0.25); A.ses.formatTried.push(A.ses.format); const nf = E.pickFormat(A.st, A.ses.formatTried); A.ses.format = nf || 'gorsel'; if (A.ses.formatTried.length >= 3) A.ses.formatTried = []; render(); sayCard(A.ses.skill, A.ses.format); break; }
      case 'card-ok': A.ses.showCard = false; stopVoice(); nextQuestion(); break;
      case 'say-card': sayCard(el.dataset.s, v); break;
      case 'fmt-modal': A.modal = explainModal(A.q.skill, v); render(); sayCard(A.q.skill, v); break;
      case 'say-q': soruOku(); break;
      case 'tb': if (A.fb || !A.tb) break; { const [i, d] = v.split(':'); A.tb[+i] = A.tb[+i] === d ? null : d; sfx.tap(); render(); } break;
      case 'kur-k': if (A.fb || !A.kur || A.kur.includes('n' + v)) break; A.kur.push('n' + v); tone(600 + 40 * A.kur.length % 400, .07, 'triangle'); render(); break;
      case 'kur-o': if (A.fb || !A.kur) break; A.kur.push(v); sfx.tap(); render(); break;
      case 'kur-sil': if (A.fb || !A.kur) break; A.kur.pop(); sfx.tap(); render(); break;
      case 'kes-dilim': if (A.fb || !A.kes) break; { const i = +v; A.kes.on[i] = !A.kes.on[i]; tone(A.kes.on[i] ? 620 + 30 * A.kes.on.filter(Boolean).length : 420, .09, 'triangle'); render(); } break;
      case 'kes-parca': if (A.fb || !A.kes) break; { const P = Math.max(1, Math.min(12, A.kes.parca + +v)); A.kes = { parca: P, on: Array(P).fill(false), konum: null }; sfx.tap(); render(); } break;
      case 'olc-adim': if (A.fb || !A.olc) break; { const q = A.q, t = Math.max(0, Math.min(180, olcEkran(q, A.olc.aci) + +v)); A.olc.aci = olcEkran(q, t); tone(380 + A.olc.aci * 3, .05, 'triangle'); render(); } break;
      case 'graf': if (A.fb || !A.graf) break; { const [i, k] = v.split(':').map(Number); A.graf[i] = A.graf[i] === k ? 0 : k; tone(A.graf[i] ? 480 + 40 * k : 380, .07, 'triangle'); render(); } break;
      case 'kes-nokta': if (A.fb || !A.kes) break; A.kes.konum = +v; tone(560 + 25 * +v, .08, 'triangle'); render(); break;
      case 'opt': if (A.fb || (A.elenen || []).includes(+v)) break; A.sel = +v; sfx.tap(); render(); break;
      case 'key': if (A.fb) break; sfx.tap(); if (v === '⌫') A.input = A.input.slice(0, -1); else if (A.input.length < 12) { if (v === ',' && (A.input.includes(',') || !A.input)) break; A.input += v; } render(); break;
      case 'hint': A.hinted = true; A.showHint = true; render(); piSay('ipucu'); break;
      case 'check': checkAnswer(); break;
      case 'next': nextQuestion(); break;
      case 'explain-other': { const f = E.pickFormat(A.st, [E.formatRank(A.st)[0].f]); A.modal = explainModal(A.q.skill, f); render(); sayCard(A.q.skill, f); break; }
      case 'quit': A.modal = confirmModal('Dersten çıkmak istiyor musun?', 'Cevapladığın sorular kaydedildi, ama ders tamamlanmış sayılmayacak ve ders XP\'si verilmeyecek.', 'quit-yes', 'Çık', 'Derse devam'); render(); break;
      case 'quit-yes': pilotDers('ders_birak'); clearInterval(A.timer); stopVoice(); A.modal = null; A.view = 'home'; A.ses = null; A.fb = null; render(); break;
      case 'sandik-dokun': { const ss = A.sahne || (A.view === 'end' ? A.dersSandik : null); if (!ss || ss.acik) break; ss.dokun++;
        const kok = el.closest('.ss'), titre = (d) => { if (navigator.vibrate) try { navigator.vibrate(d); } catch (e) { } };
        if (ss.dokun < SANDIK_DOKUN) { tone(392 + ss.dokun * 196, .14, 'triangle'); tone(587 + ss.dokun * 262, .12, 'sine', .07); titre(18 + ss.dokun * 22);
          if (kok) { kok.dataset.dokun = ss.dokun; kok.classList.remove('vur'); void kok.offsetWidth; kok.classList.add('vur'); kok.querySelectorAll('.ss-nokta i').forEach((x, i) => x.classList.toggle('on', i < ss.dokun)); const t = kok.querySelector('.ss-dokun'); if (t) t.textContent = ss.dokun === SANDIK_DOKUN - 1 ? 'Son bir kez!' : 'Bir daha!'; }
          break; }
        ss.acik = true; if (kok) kok.classList.add('patla'); sfx.badge(); titre([30, 30, 80, 30, 140]);
        setTimeout(() => { render(); confetti(); if (ss.n === 'efsane') setTimeout(confetti, 450); setTimeout(sayacBaslat, 250); if (ss.od.some(o => o.tip === 'roket')) setTimeout(() => tone(523, .5, 'sawtooth', 0, .05), 900); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 420); break; }
      case 'sahne-kapat': A.sahne = null; render(); break;
      case 'end-ok': if (A.endSteps && A.endStep < A.endSteps.length - 1) { A.endStep++; sfx.tap(); render(); setTimeout(() => { sayacBaslat(); if (A.endSteps[A.endStep] === 'gorev') sfx.ok(); }, 60); break; }
        document.querySelectorAll('#confetti').forEach(c => c.remove()); A.view = 'home'; A.ses = null; render(); window.scrollTo(0, 0); break;
      case 'p-mistakes': if (A.st.mistakes.length) startSession('mistakes', A.st.mistakes[0].skill); break;
      case 'p-review': startSession('review', (E.dueSkills(A.st)[0] || { id: SKILLS.find(s => A.st.skills[s.id].n > 0).id }).id); break;
      case 'p-speed': startSession('speed', null); break;
      case 'p-atolye': startSession('atolye', null); break;
      case 'p-hata': startSession('hata', E.hataBecerileri(A.st)[0]); break;
      case 'p-mix': startSession('mix', SKILLS.find(s => A.st.skills[s.id].n > 0).id); break;
      case 'p-place': startSession('placement', null); break;
      case 'set-sound': A.st.settings.sound = el.checked; save(); break;
      case 'set-voice': A.st.settings.voice = el.checked; save(); render(); break;
      case 'set-istat': A.st.settings.istat = el.checked; save(); if (!el.checked) istatYaz({ soru: {}, ders: {} }); toast(el.checked ? '💙 Teşekkürler! Sorular isimsiz olarak sayılacak.' : 'Kapatıldı. Bu telefondan istatistik gönderilmeyecek.'); break;
      case 'set-siklar': A.st.settings.siklar = el.checked; save(); if (el.checked) toast('Soruda 🔊\'ya dokununca Pi şıkları da okuyacak.'); break;
      case 'set-kolay': A.st.settings.kolay = el.checked; save(); kolayUygula(); break;
      case 'goal': A.st.dailyGoal = +v; save(); render(); break;
      case 'album': A.albumTema = A.albumTema || A.theme || THEMES[0].id; A.modal = albumModal(); render(); break;
      case 'album-tema': A.albumTema = v; A.modal = albumModal(); render(); break;
      case 'hazine-git': { const h = hazine(); if (h.acildi) { toast('Bu haftanın hazinesini buldun. Pazartesi yenisi gelecek! 🗺️'); break; } A.tab = 'yol'; A.view = 'home'; A.theme = h.tema; render(); setTimeout(() => { const el = document.querySelector('.yolsandik.hazine'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 450); break; }
      case 'hazine-ac': { const h = hazine(), th = THEMES.find(t => t.id === h.tema);
        if (h.acildi) { toast('Bu haftanın hazinesini buldun. Pazartesi yenisi gelecek! 🗺️'); break; }
        if (h.anahtar < HAZINE_ANAHTAR) { toast(`🗝️ ${HAZINE_ANAHTAR - h.anahtar} anahtar daha lazım. Her bitirdiğin ders bir anahtar!`); break; }
        h.acildi = Date.now(); A.st.gems += HAZINE_ELMAS;
        // Ödül: temanın parlak çıkartması; o varsa eksik bir çıkartma; hepsi varsa +10 elmas
        const a = album(), L = CIKARTMA[th.id], son = L.length - 1, eksik = [son, ...L.map((_, i) => i).filter(i => i !== son)].find(i => !a.sahip[`${th.id}_${i}`]);
        let cik = null, ek = 0;
        if (eksik === undefined) { ek = 10; A.st.gems += ek; } else { a.sahip[`${th.id}_${eksik}`] = 1; cik = { tid: th.id, i: eksik, e: L[eksik][0], ad: L[eksik][1], parlak: eksik === son, yeni: true, elmas: 0, sayfa: false };
          if (!a.tamam[th.id] && L.every((_, k) => a.sahip[`${th.id}_${k}`])) { a.tamam[th.id] = Date.now(); A.st.gems += CIK_SAYFA; cik.sayfa = true; } }
        A.sahne = { n: 'efsane', dokun: 0, acik: false, ust: '🗺️ Haftanın hazinesi', btn: 'Harika!', od: sandikBonus('efsane', [{ tip: 'elmas', v: HAZINE_ELMAS + ek }, ...(cik ? [{ tip: 'cik', c: cik }] : [])]) };
        save(); sfx.tap(); render(); break; }
      case 'dolap': A.dolapSec = null; A.dolapOnay = null; A.modal = dolapModal(); render(); break;
      case 'dolap-sec': A.dolapSec = v; A.dolapOnay = null; A.modal = dolapModal(); render(); { const [t, id] = v.split(':'); if (t === 'k') tone(520, .08, 'triangle'); } break;
      case 'dolap-onay': A.dolapOnay = A.dolapSec || 'k:' + dolap().giyili; A.modal = dolapModal(); render(); break;
      case 'dolap-vazgec': A.dolapOnay = null; A.modal = dolapModal(); render(); break;
      case 'dolap-al': { const d = dolap(), [t, id] = (A.dolapOnay || '').split(':'), o = (t === 'k' ? KOSTUMLER : IZLER).find(x => x.id === id);
        if (!o || A.st.gems < o.fiyat) { A.dolapOnay = null; A.modal = dolapModal(); render(); break; }
        const arr = t === 'k' ? d.sahip : d.izler; if (!arr.includes(id)) { A.st.gems -= o.fiyat; arr.push(id); }
        if (t === 'k') d.giyili = id; else d.iz = id; A.dolapOnay = null; save(); A.modal = dolapModal(); render(); sfx.badge(); confetti(); toast(t === 'k' ? `👕 Pi artık ${o.ad}!` : `✨ Haritadaki iz: ${o.ad}`); break; }
      case 'dolap-giy': { const d = dolap(), [t, id] = (A.dolapSec || '').split(':'); if (t === 'k' && d.sahip.includes(id)) d.giyili = id; else if (t === 'i' && d.izler.includes(id)) d.iz = id; save(); A.modal = dolapModal(); render(); tone(700, .12, 'triangle'); break; }
      case 'buy-freeze': if (A.st.freezes >= E.KORUYUCU_EN_FAZLA) { toast(`🧊 En fazla ${E.KORUYUCU_EN_FAZLA} seri koruyucu taşıyabilirsin. Elindekiler seni koruyor!`); break; } if (A.st.gems >= 50) { A.st.gems -= 50; A.st.freezes++; save(); render(); toast('🧊 Seri koruyucu alındı!'); } else toast('Yeterli elmasın yok. Ders yaparak kazanabilirsin!'); break;
      case 'reset': { const cok = E.profiller().liste.length > 1, ad = esc((A.st.profile && A.st.profile.name) || 'bu oyuncu');
        A.modal = confirmModal(cok ? `${ad} silinsin mi?` : 'Tüm veriler silinsin mi?', cok ? `Yalnız ${ad} adlı oyuncunun ilerlemesi, rozetleri ve öğrenme parmak izi bu cihazdan kalıcı olarak silinir. Diğer oyuncular olduğu gibi kalır.` : 'İlerleme, rozetler, öğrenme parmak izi ve veli bilgileri bu cihazdan kalıcı olarak silinir.', 'reset-yes', 'Evet, sil', 'Vazgeç'); render(); break; }
      case 'eposta-kaydet': {
        const v2 = ((document.getElementById('f-eposta') || {}).value || '').trim().toLowerCase(); A.epostaTaslak = v2;
        if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v2)) { toast('Geçerli bir e-posta adresi yazın.'); break; }
        if (!(document.getElementById('f-eposta-onay') || {}).checked) { toast('Göndermek için onay kutusunu işaretleyin.'); break; }
        const k = epostaKimlik(); el.disabled = true; el.textContent = 'Gönderiliyor…';
        epostaCagir({ is: 'kaydet', cihaz: k.cihaz, gizli: k.gizli, eposta: v2, ad: (A.st.profile || {}).name || '', riza: EPOSTA_RIZA }).then(r => {
          if (r && r.ok) { k.durum = r.onayli ? 'onayli' : 'bekliyor'; k.eposta = r.eposta; k.riza = EPOSTA_RIZA; k.at = Date.now(); A.epostaDegis = false; A.epostaTaslak = ''; E.save(A.st); render(); toast(r.onayli ? '✓ Adres kaydedildi' : '📩 Onay e-postası gönderildi'); if (r.onayli) epostaRaporYukle(true); }
          else { render(); toast(r && r.hata === 'eposta' ? 'Bu e-posta adresi geçerli görünmüyor.' : r && r.hata === 'cok' ? 'Bugün çok deneme yapıldı. Yarın tekrar deneyin.' : 'Şu an gönderilemedi. Biraz sonra tekrar deneyin.'); }
        }).catch(() => { render(); toast('İnternet bağlantısını kontrol edip tekrar deneyin.'); });
        break; }
      case 'eposta-yenile': epostaBak(); toast('Bakılıyor…'); setTimeout(() => { const e = A.st.eposta; if (e && e.durum === 'onayli') { toast('✓ Onaylandı! Raporlar her pazar gelecek.'); epostaRaporYukle(true); } else if (e && e.durum === 'bekliyor') toast('Henüz onaylanmamış. E-postadaki bağlantıya dokunun.'); }, 1800); break;
      case 'eposta-degis': A.epostaDegis = true; render(); break;
      case 'sinif-ekle': A.sinifEkle = true; if (A.modal && A.modal.includes('sinif-modal')) A.modal = sinifModal(); render(); break;
      case 'sinif-riza': { const s = A.st.sinif; if (!s) break; if (!(document.getElementById('f-sinif-onay2') || {}).checked) { toast('Onay kutusunu işaretleyin.'); break; }
        rpc('sinif_riza_guncelle', { p_cihaz: s.cihaz, p_gizli: s.gizli, p_riza: SINIF_RIZA }).then(r => { if (r && r.ok) { (s.uyelik || []).forEach(x => { x.riza = SINIF_RIZA; }); E.save(A.st); render(); toast('✓ Onay güncellendi'); sinifOzetGonder(true); } else toast('Şu an güncellenemedi. Biraz sonra tekrar deneyin.'); })
          .catch(() => toast('İnternete bağlanılamadı.')); break; }
      case 'sinif-ac': A.sinifEkle = false; A.modal = sinifModal(); sfx.tap(); render(); sinifUyelikBak(); break;
      case 'sinif-veliye': A.modal = null; A.tab = 'veli'; render(); window.scrollTo(0, 0); break;
      case 'odev-calis': { const o = sinifOdevler().find(x => x.id === v); if (!o) break; startSession('lesson', odevKonu(o), null, { odev: o.beceriler.slice(), odevId: o.id, odevOnce: o.n }); break; }
      case 'sinif-katil': {
        const kod = (document.getElementById('f-sinif-kod') || {}).value || '', ad = ((document.getElementById('f-sinif-ad') || {}).value || '').trim(), onay = document.getElementById('f-sinif-onay') && document.getElementById('f-sinif-onay').checked;
        A.sinifTaslak = { kod, ad };
        const k = kod.toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (k.length !== 6) { toast('Sınıf kodu 6 harf ve rakamdan oluşur.'); break; }
        if (!ad) { toast('Öğretmenin göreceği adı yazın.'); break; }
        if (!onay) { toast('Katılmak için onay kutusunu işaretleyin.'); break; }
        if (v === 'harita') { const V = A.st.veli || {}, simdi = Date.now(), pin = ((document.getElementById('f-sinif-pin') || {}).value || '').trim();
          if (A.veliKilit && simdi < A.veliKilit) { toast(`Çok fazla deneme. ${Math.ceil((A.veliKilit - simdi) / 1000)} sn sonra tekrar deneyin.`); break; }
          if (!V.pin || pinOzet(V.tuz, pin) !== V.pin) { A.veliHata = (A.veliHata || 0) + 1; if (A.veliHata >= 5) { A.veliHata = 0; A.veliKilit = simdi + 60000; toast('5 yanlış deneme: 1 dakika bekleyin.'); } else toast('Veli şifresi yanlış.'); const f = document.getElementById('f-sinif-pin'); if (f) f.value = ''; break; }
          A.veliHata = 0; }
        const s = sinifKimlik();
        rpc('sinif_katil', { p_kod: k, p_cihaz: s.cihaz, p_gizli: s.gizli, p_ad: ad, p_riza: SINIF_RIZA }).then(r => {
          if (r && r.ok) {
            s.uyelik = (s.uyelik || []).filter(x => x.sinif !== r.sinif).concat([{ sinif: String(r.sinif), sinif_ad: String(r.sinif_ad || '').slice(0, 40), ogretmen: String(r.ogretmen || '').slice(0, 60), riza: SINIF_RIZA, odevler: [] }]);
            A.sinifTaslak = null; A.sinifEkle = false; if (A.modal && v === 'harita') A.modal = sinifModal(); E.save(A.st); render(); toast('✓ Sınıfa katıldın: ' + String(r.sinif_ad || '')); sinifOzetGonder(true); setTimeout(sinifUyelikBak, 800); return;
          }
          const H = { kod: 'Bu kodla bir sınıf bulunamadı. Öğretmeninize kodu yeniden sorun.', dolu: 'Bu sınıf dolu (en çok 60 öğrenci).', cok: 'Bir çocuk en çok 5 sınıfa katılabilir.', sinir: 'Bugün çok fazla deneme yapıldı. Yarın yeniden deneyin.', ad: 'Adı yazın.' };
          toast(H[r && r.hata] || 'Şu an katılınamadı. Biraz sonra tekrar deneyin.');
        }).catch(() => toast('İnternete bağlanılamadı. Biraz sonra tekrar deneyin.'));
        break;
      }
      case 'sinif-ayril': {
        const s = A.st.sinif; if (!s) break;
        rpc('sinif_ayril', { p_cihaz: s.cihaz, p_gizli: s.gizli, p_sinif: v }).then(r => {
          if (r && r.ok) { s.uyelik = (s.uyelik || []).filter(x => x.sinif !== v); E.save(A.st); render(); toast('Sınıftan ayrıldınız; öğretmenin panelinden silindi.'); }
          else toast('Şu an yapılamadı. Biraz sonra tekrar deneyin.');
        }).catch(() => toast('İnternete bağlanılamadı. Biraz sonra tekrar deneyin.'));
        break;
      }
      case 'eposta-vazgec': A.epostaDegis = false; render(); break;
      case 'eposta-sil': { const e = A.st.eposta; if (e && e.cihaz) epostaCagir({ is: 'sil', cihaz: e.cihaz, gizli: e.gizli }).catch(() => { }); delete A.st.eposta; A.epostaDegis = false; E.save(A.st); render(); toast('Raporlar durduruldu, adresiniz silindi.'); break; }
      case 'reset-yes': if (pilotAcik()) pilotAyril(true); if (A.st.testLig && A.st.testLig.cihaz && aileAyarli()) rpc('test_lig_sil', { p_cihaz: A.st.testLig.cihaz, p_gizli: A.st.testLig.gizli }).catch(() => { }); if (A.st.eposta && A.st.eposta.durum && aileAyarli()) epostaCagir({ is: 'sil', cihaz: A.st.eposta.cihaz, gizli: A.st.eposta.gizli }).catch(() => { }); if (A.st.sinif && A.st.sinif.cihaz && aileAyarli()) rpc('sinif_ayril', { p_cihaz: A.st.sinif.cihaz, p_gizli: A.st.sinif.gizli, p_sinif: null }).catch(() => { }); A.modal = null; pilotKuyrukYaz([]); A.st = E.reset(); A.onb = { step: 0, data: {} }; A.tab = 'yol'; A.view = 'home'; A.veliAcik = false; A.secici = !!A.st.profile && E.profiller().liste.length > 1; render(); break;
      case 'tl-kapat': tlKapat(); break;
      case 'tl-sec': { const t = A.st.testLig || (A.st.testLig = {}); t.rumuz = v; A.tlOneri = null; E.save(A.st); render(); tlGonder(true); break; }
      case 'tl-yeni': A.tlOneri = tlOner(); render(); break;
      case 'tl-degis': if (A.st.testLig) delete A.st.testLig.rumuz; A.tlOneri = tlOner(); E.save(A.st); render(); break;
      case 'tl-ac': if (A.st.settings) delete A.st.settings.testLig; E.save(A.st); render(); tlGonder(true); toast('Lige katıldınız.'); break;
      case 'copy': try { navigator.clipboard.writeText(E.parentReport(A.st).text).then(() => toast('Rapor kopyalandı ✓'), () => toast('Kopyalanamadı')); } catch (e) { toast('Kopyalanamadı'); } break;
      case 'edit-profile': A.veliDuzenle = true; render(); break;
      case 'veli-vazgec': A.veliDuzenle = false; render(); break;
      case 'veli-kaydet': { const p = A.st.profile || (A.st.profile = {}), g = id => (document.getElementById(id).value || '').trim();
        const ad = g('f-cname'), pn = g('f-pname'), ph = g('f-pphone'), pm = g('f-pmail'), kv = document.getElementById('f-kvkk').checked;
        if (!ad) { toast('Çocuğun adı boş kalamaz.'); break; }
        if ((ph || pm) && !kv) { toast('Telefon ya da e-posta için onay kutusunu işaretlemelisiniz.'); break; }
        Object.assign(p, { name: ad, parentName: pn, parentPhone: ph, parentEmail: pm, kvkk: kv }); save(); A.veliDuzenle = false; toast('Kaydedildi ✓'); render(); break; }
      case 'veli-pin-kur': { const a = (document.getElementById('f-pin1').value || '').trim(), b = (document.getElementById('f-pin2').value || '').trim();
        if (!veliPinKur(a, b)) break; A.veliAcik = true; render(); break; }
      case 'veli-pin-gir': { const V = A.st.veli || {}, simdi = Date.now();
        if (A.veliKilit && simdi < A.veliKilit) { toast(`Çok fazla deneme. ${Math.ceil((A.veliKilit - simdi) / 1000)} sn sonra tekrar deneyin.`); break; }
        const a = (document.getElementById('f-pin').value || '').trim();
        if (V.pin && pinOzet(V.tuz, a) === V.pin) { A.veliAcik = true; A.veliHata = 0; render(); break; }
        A.veliHata = (A.veliHata || 0) + 1; if (A.veliHata >= 5) { A.veliHata = 0; A.veliKilit = simdi + 60000; toast('5 yanlış deneme: 1 dakika bekleyin.'); } else toast('Şifre yanlış.');
        document.getElementById('f-pin').value = ''; break; }
      case 'veli-unuttum': A.modal = confirmModal('Şifre sıfırlansın mı?', 'Güvenlik için veli bilgileri (ad, telefon, e-posta) ve verdiğiniz onay da silinir; yeni şifre belirleyip yeniden girersiniz. Çocuğun ilerlemesi silinmez.', 'veli-unuttum-evet', 'Evet, sıfırla', 'Vazgeç'); render(); break;
      case 'veli-unuttum-evet': { A.modal = null; const p = A.st.profile || {}; delete p.parentName; delete p.parentPhone; delete p.parentEmail; p.kvkk = false; A.st.veli = null; save(); A.veliAcik = false; render(); break; }
      case 'veli-kilitle': A.veliAcik = false; A.veliDuzenle = false; A.tab = 'profil'; render(); window.scrollTo(0, 0); break;
      case 'onb-next': case 'onb-skip': {
        const o = A.onb, d = o.data;
        if (o.step === 1) { d.name = (document.getElementById('f-name').value || '').trim(); if (!d.name) { toast('Adını yazar mısın? 🙂'); break; } }
        if (o.step === 'vad') { d.name = (document.getElementById('f-name').value || '').trim(); if (!d.name) { toast('Çocuğunuzun adını yazın.'); break; } }
        if (o.step === 'vpin' && !(A.st.veli && A.st.veli.pin) && !veliPinKur((document.getElementById('f-pin1').value || '').trim(), (document.getElementById('f-pin2').value || '').trim())) break;
        // Veli bilgileri ve onay çocuğun kaydında sorulmaz; veli bunları şifreli Veli alanında girer
        const akis = onbAkis(), i = akis.indexOf(o.step); o.step = akis[Math.min(i + 1, akis.length - 1)]; render(); scrollTo(0, 0); break; }
      case 'onb-geri': { const akis = onbAkis(), i = akis.indexOf(A.onb.step); if (i > 0) { A.onb.step = akis[i - 1]; render(); scrollTo(0, 0); } else if (A.onb.rol) { A.onb = { step: 0, data: {} }; render(); scrollTo(0, 0); } break; }
      case 'rol': A.onb = v === 'veli' ? { step: 'vpin', rol: 'veli', data: {} } : { step: 0, rol: 'ogrenci', data: {} }; render(); scrollTo(0, 0); break;
      case 'rol-geri': A.onb = { step: 0, data: {} }; render(); scrollTo(0, 0); break;
      case 'onb-sec': { const k = el.dataset.k; if (!['kaynak', 'his', 'hedef'].includes(k)) break; A.onb.data[k] = k === 'hedef' ? +v : v; render(); break; }
      case 'cloud-login': { const m = (document.getElementById('f-cloudmail').value || '').trim(); if (!/.+@.+\..+/.test(m)) { toast('Geçerli bir e-posta yazın.'); break; } CL.girisBaglantisi(m).then(() => toast('📩 Giriş bağlantısı gönderildi. E-postanızı açın.'), () => toast('Gönderilemedi, tekrar deneyin.')); break; }
      case 'cloud-logout': CL.cikis().then(() => render()); break;
      case 'vt-demo': { if (A.vtDemo != null && VT_DEMO[A.vtDemo].ok) break; A.vtDemo = +v; const k = document.getElementById('vt-demo'); if (k) k.innerHTML = vitrinDemo();
        if (VT_DEMO[+v].ok) { const r = el.getBoundingClientRect(); if (window.MY_FX) window.MY_FX.correct({ xp: 10, word: 'Harika!', origin: { x: r.left + r.width / 2, y: r.top } }); if (navigator.vibrate) try { navigator.vibrate(25); } catch (e) { } }
        break; }
      case 'vt-basla': try { localStorage.setItem('my_vitrin_gecti', '1'); } catch (e) {} A.onb = { step: 0, data: {} }; scrollTo(0, 0); render(); break;
      case 'vt-giris': try { localStorage.setItem('my_vitrin_gecti', '1'); } catch (e) {} A.onb = { step: 'oyuncu', data: {} }; A.aileBulunan = null; A.oyModal = false; A.oy = { mod: 'giris', ad: '', hayvan: null, sayi: '', resim: [] }; scrollTo(0, 0); render(); break;
      case 'onb-kod': A.onb.step = 'oyuncu'; A.aileBulunan = null; A.oyModal = false; A.oy = { mod: 'giris', ad: '', hayvan: null, sayi: '', resim: [] }; render(); break;
      case 'onb-kod-ac': A.onb.step = 'kod'; A.aileBulunan = null; A.oy = null; render(); break;
      case 'onb-oy-geri': A.aileBulunan = null; A.oy = { mod: 'giris', ad: '', hayvan: null, sayi: '', resim: [] }; render(); break;
      case 'oy-ac': A.aileBulunan = null; A.oyModal = true; A.oy = { mod: 'giris', ad: '', hayvan: null, sayi: '', resim: [] }; A.modal = oyModal(); render(); break;
      case 'oy-kur-basla': { const y = A.st.oyuncu, r = oyRastgele(), degis = v === 'degis' && !!y; A.aileBulunan = null; A.oyModal = false;
        A.oy = { mod: 'kur', adim: degis ? 'resim' : 'ad', ad: degis ? y.ad : oyIlkAd((A.st.profile || {}).name), hayvan: degis ? y.hayvan : r.hayvan, sayi: degis ? y.sayi : r.sayi, resim: [], ilk: null }; render(); break; }
      case 'oy-yenile': oyOku(); Object.assign(A.oy, oyRastgele(), { hata: '' }); oyCiz(); break;
      case 'oy-ad-tamam': oyOku(); if (oySade(A.oy.ad).length < 2) { A.oy.hata = 'Çocuğun adını yazın (en az 2 harf).'; oyCiz(); break; } A.oy.ad = oyIlkAd(A.oy.ad); Object.assign(A.oy, { adim: 'resim', resim: [], hata: '' }); oyCiz(); break;
      case 'oy-vazgec': case 'oy-bitti': A.oy = null; render(); break;
      case 'oy-hayvan': if (!A.oy) break; oyOku(); A.oy.hayvan = v; A.oy.hata = ''; oyCiz(); break;
      case 'oy-resim': { const o = A.oy; if (!o || o.bekle) break; oyOku(); if (o.resim.length < 3) o.resim.push(+v); o.hata = ''; tone(480 + 70 * o.resim.length, .06, 'triangle'); if (o.mod === 'kur' && o.resim.length === 3) { oyKurResim(); break; } oyCiz(); break; }
      case 'oy-resim-sil': if (!A.oy) break; oyOku(); A.oy.resim.pop(); A.oy.hata = ''; oyCiz(); break;
      case 'yedek-uyari-kapat': A.st.yedekUyariKapat = Date.now(); save(); render(); break;
      case 'oy-giris': if (A.oy && !A.oy.bekle) oyGiris(); break;
      case 'onb-kod-geri': A.onb.step = 0; A.aileBulunan = null; render(); break;
      case 'surum-yenile': save(); try { if (A.st.aile && A.st.aile.kirli) aileGonder(); pilotGonder(); istatGonder(); } catch (e) { } setTimeout(() => location.reload(), 600); break;
      case 'surum-sonra': A.yeniSurumSonra = true; render(); break;
      case 'izin-ver': { const c = document.getElementById('f-izin-onay'); if (!c || !c.checked) { toast('Önce onay kutusunu işaretleyin.'); break; }
        const b = document.querySelector('[data-act=izin-ver]'); if (b) { b.disabled = true; b.textContent = 'Kaydediliyor…'; }
        (async () => { if (!pilotAcik()) await pilotKatil(null); A.st.izin = { karar: 'evet', surum: IZIN_RIZA, at: Date.now() }; save();
          if (!(A.st.aile && A.st.aile.kod)) await aileAc(); render(); })(); break; }
      case 'pilot-katil': { const c = document.getElementById('f-pilot-onay'), g = document.getElementById('f-pilot-grup'); if (!c || !c.checked) { toast('Önce onay kutusunu işaretleyin.'); break; } pilotKatil(g ? g.value.trim() : ''); break; }
      case 'oyuncu-sec': if (v === E.profilId() && A.st.profile) { A.secici = false; render(); } else oyuncuGec(v); break;
      case 'oyuncu-ekle': oyuncuGec(null); break;
      case 'secici-kapat': A.secici = false; render(); break;
      case 'oyuncu-ac': A.secici = true; render(); break;
      case 'onb-iptal': { const bos = E.profilId(); A.st = E.profilSil(bos); A.onb = { step: 0, data: {} }; A.secici = true; render(); break; }
      case 'pd-katil': { if (!pdRumuz()) break; const c = document.getElementById('f-pd-onay'); if (!c || !c.checked) { toast('Önce onay kutusunu işaretleyin.'); break; }
        if (pdMevcut('evet')) break;
        const b = document.querySelector('[data-act=pd-katil]'); if (b) { b.disabled = true; b.textContent = 'Kaydediliyor…'; }
        izinVer(pilotDavet()).then(ok => { if (!ok) { render(); return; } if (A.st.profile && !(A.st.olcme && A.st.olcme.on)) { A.modal = confirmModal('Kısa bir test çözelim mi?', 'Çocuğunuz şimdi 10 soruluk başlangıç testini çözebilir (yaklaşık 10 dakika). İsterseniz sonra da haritadan başlatabilir.', 'pd-test', 'Şimdi başla', 'Sonra'); render(); } }); break; }
      case 'pd-hayir': if (!pdRumuz()) break; if (pdMevcut('hayir')) break; if (pilotDavet()) A.st.pilot = { acik: false, karar: 'hayir', at: Date.now() }; A.st.izin = { karar: 'hayir', at: Date.now() }; save(); render(); break;
      case 'sec-gir': { const ad = ((document.getElementById('f-sec-ad') || {}).value || '').trim(); if (ad.length < 2) { toast('Rumuz en az 2 harf olsun.'); break; }
        const o = rumuzBul(ad); if (o) { if (o.aktif) { A.secici = false; render(); } else oyuncuGec(o.id); toast(`👋 Tekrar hoş geldin, ${esc(o.s.profile.name)}!`); } else oyuncuGec(null, ad); break; }
      case 'pd-test': A.modal = null; A.olcmeForm = 'on'; A.view = 'home'; A.tab = 'yol'; startSession('olcme', null); break;
      case 'olcme': { const o = A.st.olcme || {}; if (o[v]) break; A.olcmeForm = v === 'son' ? 'son' : 'on'; A.view = 'home'; A.tab = 'yol'; startSession('olcme', null); break; }
      case 'pilot-ayril': A.modal = confirmModal('Pilottan ayrılmak istiyor musunuz?', 'Bu telefondan gönderilen bütün isimsiz kayıtlar sunucudan silinir ve kayıt durur. Çocuğunuzun ilerlemesi etkilenmez.', 'pilot-ayril-evet', 'Evet, ayrıl', 'Vazgeç'); render(); break;
      case 'pilot-ayril-evet': A.modal = null; render(); pilotAyril(false); break;
      case 'aile-ac': { const c = document.getElementById('f-aile-onay'); if (!c || !c.checked) { toast('Önce onay kutusunu işaretleyin.'); break; } aileAc(); break; }
      case 'aile-bul': { const inp = document.getElementById('f-aile-kod'); el.disabled = true; aileKodBul(inp && inp.value).then(b => { el.disabled = false; if (b) { A.aileBulunan = b; render(); } }); break; }
      case 'aile-vazgec': A.aileBulunan = null; render(); break;
      case 'aile-yukle': { const b = A.aileBulunan; if (!b) break; aileYukle(b.durum, b.kod, b.surum); if (A.oyBulunan && !A.st.oyuncu) { A.st.oyuncu = Object.assign({ at: Date.now() }, A.oyBulunan); E.save(A.st); } A.oyBulunan = null; A.oy = null; if (A.oyModal) { A.oyModal = false; A.modal = null; } A.aileBulunan = null; A.onb = { step: 0, data: {} }; A.view = 'home'; A.tab = A.tab === 'veli' ? 'veli' : 'yol'; render(); toast(`☁️ Hoş geldin ${esc((A.st.profile || {}).name || '')}! İlerlemen bu telefona geldi.`); break; }
      case 'aile-kopyala': { const k = aileKodYaz(A.st.aile && A.st.aile.kod); (navigator.clipboard ? navigator.clipboard.writeText(k) : Promise.reject()).then(() => toast('📋 Aile kodu kopyalandı.'), () => toast('Kopyalanamadı. Kodu elle yazın: ' + k)); break; }
      case 'aile-simdi': if (A.st.aile) { A.st.aile.kirli = true; A.st.aile.hata = null; aileGonder(true).then(() => { render(); toast(A.st.aile && !A.st.aile.hata ? '☁️ Yedeklendi.' : 'Yedeklenemedi, internetini kontrol et.'); }); } break;
      case 'aile-sil': A.modal = confirmModal('Bulut yedeği silinsin mi?', 'Sunucudaki yedek kalıcı olarak silinir ve aile kodu geçersiz olur. Bu telefondaki ilerleme silinmez.', 'aile-sil-evet', 'Evet, yedeği sil', 'Vazgeç'); render(); break;
      case 'aile-sil-evet': { const k = A.st.aile && A.st.aile.kod; A.modal = null; if (!k) break; rpc('aile_yedek_sil', { p_kod: k }).then(() => { delete A.st.aile; save(); render(); toast('🗑️ Bulut yedeği silindi.'); }, (e) => toast(/404/.test(String(e && e.message)) ? 'Silme şu an kullanılamıyor (sunucu ayarı eksik). Lütfen daha sonra tekrar deneyin.' : 'Silinemedi, internetini kontrol et.')); break; }
      case 'pi-hello': piSay('hosgeldin'); break;
      case 'say-mis': say(misSes(v), MIS[v].t + '. ' + MIS[v].fix); break;
      case 'motiv': A.onb.data.motivation = v; render(); break;
      case 'onb-finish': case 'onb-finish-skip': { const d = A.onb.data; A.st.profile = { name: d.name, parentName: d.parentName, parentPhone: d.parentPhone, parentEmail: d.parentEmail, kvkk: !!d.kvkk, motivation: d.motivation, kaynak: d.kaynak, his: d.his, created: Date.now() }; if (ONB_HEDEF.some(x => x[0] === +d.hedef)) A.st.dailyGoal = +d.hedef; save(); setTimeout(yedekIzinle, 1500); if (act === 'onb-finish' && v === 'olcme') { A.olcmeForm = 'on'; startSession('olcme', null); } else if (act === 'onb-finish') startSession('placement', null); else render(); break; }
    }
  });
  document.addEventListener('keydown', (e) => {
    if (A.view !== 'lesson' || !A.q || A.ses.showCard) return;
    if (A.fb && (e.key === 'Enter')) { document.querySelector('[data-act="next"]').click(); return; }
    if (A.q.type === 'input' && !A.fb) { if (/^[0-9]$/.test(e.key)) { A.input += e.key; render(); } else if (e.key === ',' || e.key === '.') { if (!A.input.includes(',') && A.input) { A.input += ','; render(); } } else if (e.key === 'Backspace') { A.input = A.input.slice(0, -1); render(); } else if (e.key === 'Enter') checkAnswer(); }
    else if (!A.fb) { const n = +e.key; if (n >= 1 && n <= (A.q.options || []).length) { A.sel = n - 1; render(); } else if (e.key === 'Enter') checkAnswer(); }
  });
  if ('speechSynthesis' in window) try { speechSynthesis.onvoiceschanged = () => { }; speechSynthesis.getVoices(); } catch (e) { }
  try { const lr = E.rollWeek(A.st); if (lr) { save(); setTimeout(() => toast(`🏆 Haftalık lig bitti: ${lr.rank}. oldun!`), 800); } } catch (e) { }
  // Seri koruyucu: açılışta ve uygulamaya geri dönülünce (gece yarısını geçtiyse) kendiliğinden kontrol edilir
  const seriBak = () => { try { const r = A.st.profile && E.seriKontrol(A.st); if (!r) return; save(); if (A.view !== 'lesson') render();
    setTimeout(() => toast(r.tip === 'korundu' ? `🧊 ${r.gun > 1 ? r.gun + ' gün' : 'Dün'} gelemedin; seri koruyucun serini korudu! Kalan koruyucu: ${r.kalan}` : '🌱 Yeni bir seri başlıyor! Konuların ve yıldızların yerinde duruyor. Bugün 1. gün olsun mu?'), 900); } catch (e) { } };
  seriBak(); setTimeout(epostaRaporYukle, 3000); setTimeout(istatGonder, 6000); setTimeout(ziyaretSay, 4000); setTimeout(() => tlGonder(true), 5000); setTimeout(() => { sinifUyelikBak(); sinifOzetGonder(false); }, 7000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { seriBak(); aileKontrol(); pilotAcilis(); ziyaretSay(); tlGonder(false); } else { if (A.st.aile && A.st.aile.kirli) aileGonder(); pilotGonder(); istatGonder(); } });
  // Kardeşler: yarım kalmış (adı girilmemiş) oyuncu kayıtlarını temizle; birden çok oyuncu varsa açılışta «Kim oynuyor?»
  { const p = E.profiller(); p.liste.filter(id => id !== p.aktif && !(E.profilOku(id) || {}).profile).forEach(id => E.profilSil(id));
    if (!A.st.profile && E.profiller().liste.length > 1) { const dolu = E.profiller().liste.find(id => (E.profilOku(id) || {}).profile); if (dolu) { E.profilSil(E.profilId()); A.st = E.profilSec(dolu); } }
    if (E.profiller().liste.length > 1 || (pilotDavet() && A.st.profile)) A.secici = true;
    const yer = A.st.profile && yerOku(); if (yer) { A.secici = false; A.tab = yer.tab; A._geriY = yer.y; } }
  aileSunucuBak().then(() => setTimeout(aileKontrol, 800)); pilotSunucuBak(); pilotAcilis(); setTimeout(pilotGonder, 3000);
  if (A.st.bildirim && A.st.bildirim.acik) bildirimKaydet().catch(() => { });  // saatleri, son ders gününü ve seriyi tazele
  if (A.st.profile) document.addEventListener('pointerdown', function once() { document.removeEventListener('pointerdown', once); if (A.view !== 'lesson' && (A.st.sessions || []).length) setTimeout(() => piSay('hosgeldin_geri'), 120); }, { once: true });
  if (CL && CL.ayarli) CL.baslat(() => render()).then(async () => {
    try { if (CL.oturum && A.st.profile) { await CL.ogrenciHazirla(A.st.profile); const uzak = await CL.cek(A.st); if (uzak && (uzak.xp || 0) > (A.st.xp || 0)) { A.st = Object.assign(E.fresh(), uzak); E.save(A.st); toast('☁️ İlerlemen buluttan yüklendi'); } else CL.kaydet(A.st); await CL.ligYenile(); } } catch (e) { }
    render();
  });
  window.MY_CEVRIMDISI = { durum: CEVRIMDISI, hazirla: cevrimdisiHazirla }; window.MY_APP = A; window.MY_MASCOT = mascot; window.MY_APP_RENDER = render; window.MY_APP_START = startSession; window.MY_DERS_SAHNE = DERS_SAHNE;
  render();
})();
