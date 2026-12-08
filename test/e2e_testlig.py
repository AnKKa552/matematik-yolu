# Test ligi (22.11.2026): yalnız Play'den kurulan uygulama katılır; ad değil listeden seçilen rumuz + haftalık XP gider;
# alınmış rumuz reddedilir; liste gerçek oyuncularla;
# sunucudan gelen ad kaçışlanır; veli kapatınca satır silinir ve lig demoya döner; web'den açan hiçbir şey göndermez.
import asyncio, json, re, datetime
from playwright.async_api import async_playwright
from yerel import adres
APP = adres()
HATA = []
def ok(c, m):
    print(('✓ ' if c else 'HATA: ') + m)
    if not c: HATA.append(m)

SUNUCU = {}   # cihaz -> {ad, xp, hafta}
GELEN = []; SIL = []; DURUM = {'alinmis': 0}
def hafta():
    d = datetime.date.today(); return (d - datetime.timedelta(days=d.weekday())).isoformat()

async def yol(route):
    u = route.request.url; g = json.loads(route.request.post_data or '{}')
    if u.endswith('/test_lig_kaydet'):
        GELEN.append(g)
        if DURUM['alinmis'] > 0:
            DURUM['alinmis'] -= 1
            return await route.fulfill(status=200, content_type='application/json', body='{"ok":false,"hata":"alinmis"}')
        SUNUCU[g['p_cihaz']] = {'ad': g['p_ad'], 'xp': g['p_xp'], 'hafta': g['p_hafta']}
        liste = sorted([{'ad': v['ad'], 'xp': v['xp'], 'ben': k == g['p_cihaz']} for k, v in SUNUCU.items() if v['hafta'] == g['p_hafta']], key=lambda x: -x['xp'])
        return await route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'liste': liste}))
    if u.endswith('/test_lig_sil'):
        SIL.append(g); SUNUCU.pop(g['p_cihaz'], None)
        return await route.fulfill(status=200, content_type='application/json', body='{"ok":true}')
    await route.fulfill(status=200, content_type='application/json', body='null')

KUR = """(()=>{const A=window.MY_APP;A.st.profile={name:'Elif Kaya',motivation:'kesif',created:Date.now()};A.st.settings.voice=false;A.st.settings.sound=false;A.st.week.xp=140;window.MY_E.save(A.st);window.MY_APP_RENDER();})()"""

async def main():
    SUNUCU['b' * 20] = {'ad': 'Cesur Baykuş', 'xp': 300, 'hafta': hafta()}
    SUNUCU['c' * 20] = {'ad': '<img src=x onerror="window.KOTU=1">', 'xp': 50, 'hafta': hafta()}
    async with async_playwright() as p:
        b = await p.chromium.launch(); errs = []
        # 1) Web'den açan: hiçbir şey gitmez
        c = await b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
        await c.add_init_script("try{localStorage.setItem('my_vitrin_gecti','1')}catch(e){}")
        pg = await c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route(re.compile(r'.*/rest/v1/rpc/.*'), yol)
        await pg.goto(APP); await pg.wait_for_timeout(400); await pg.evaluate(KUR)
        await pg.click('[data-act=tab][data-v=lig]'); await pg.wait_for_timeout(6000)
        ok(len(GELEN) == 0, 'web\'den açan test ligine bir şey göndermez')
        ok('(demo)' in await pg.inner_text('body'), 'web\'de lig demo kalır')
        await c.close()

        # 2) Play'den kurulan
        c = await b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
        await c.add_init_script("try{localStorage.setItem('my_vitrin_gecti','1');localStorage.setItem('my_play','1')}catch(e){}")
        pg = await c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route(re.compile(r'.*/rest/v1/rpc/.*'), yol)
        await pg.goto(APP); await pg.wait_for_timeout(400); await pg.evaluate(KUR)
        await pg.wait_for_timeout(5600)  # açılıştan 5 sn sonraki gönderim denemesi geçsin (rumuz yokken gitmemeli)
        await pg.click('[data-act=tab][data-v=lig]'); await pg.wait_for_timeout(1500)
        ok(len(GELEN) == 0, 'rumuz seçilmeden hiçbir şey gönderilmez')
        secenek = await pg.eval_on_selector_all('[data-act=tl-sec]', "e=>e.map(x=>x.dataset.v)")
        ok(len(secenek) == 3 and all(len(x.split(' ')) == 2 for x in secenek), f'3 rumuz önerisi var {secenek}')
        await pg.click('[data-act=tl-yeni]'); await pg.wait_for_timeout(200)
        ok(await pg.eval_on_selector_all('[data-act=tl-sec]', "e=>e.length") == 3, 'başka öneriler gelir')
        # İlk seçim sunucuda alınmış çıkar
        DURUM['alinmis'] = 1
        await pg.click('[data-act=tl-sec] >> nth=0'); await pg.wait_for_timeout(1200)
        ok(len(GELEN) == 1 and await pg.query_selector('[data-act=tl-sec]') is not None and 'almış' in await pg.inner_text('body'), 'alınmış rumuz reddedildi, yeniden seçim istendi')
        ok(await pg.evaluate("!window.MY_APP.st.testLig.rumuz"), 'alınmış rumuz telefonda tutulmadı')
        yeni = await pg.eval_on_selector_all('[data-act=tl-sec]', "e=>e.map(x=>x.dataset.v)")
        ok(len(yeni) == 3 and all(re.fullmatch(r'\S+ \S+ [1-9][0-9]', x) for x in yeni), f'alınmışsa sayılı öneriler gelir {yeni}')
        sec = await pg.eval_on_selector('[data-act=tl-sec]', "e=>e.dataset.v")
        await pg.click('[data-act=tl-sec] >> nth=0'); await pg.wait_for_timeout(1500)
        ok(len(GELEN) == 2, f'rumuz seçilince gönderildi ({len(GELEN)})')
        g = GELEN[-1] if GELEN else {}
        ok(set(g) == {'p_cihaz', 'p_gizli', 'p_ad', 'p_hafta', 'p_xp'}, f'yalnız izinli alanlar {sorted(g)}')
        ok(g.get('p_ad') == sec and 'Elif' not in json.dumps(g) and 'Kaya' not in json.dumps(g), f'ad değil seçilen rumuz gider ({g.get("p_ad")})')
        ok(g.get('p_hafta') == hafta() and g.get('p_xp') == 140, f"hafta pazartesi ve XP doğru ({g.get('p_hafta')}, {g.get('p_xp')})")
        govde = await pg.inner_text('body')
        ok('Cesur Baykuş' in govde and '(demo)' not in govde, 'liste gerçek oyuncularla, demo yok')
        ok('gerçek oyuncular' in govde, 'gerçek lig açıklaması görünür')
        sira = await pg.evaluate("[...document.querySelectorAll('.lrow')].map(r=>r.innerText.replace(/\\s+/g,' '))")
        ok(len(sira) == 3 and 'Cesur Baykuş' in sira[0] and sec in sira[1] and 'Elif' not in ' '.join(sira), f'sıralama XP\'ye göre, kendi satırında da rumuz {sira}')
        ok(await pg.evaluate("!window.KOTU && !document.querySelector('.lrow img[src=x]')"), 'sunucudan gelen ad HTML olarak çalışmaz')
        # 3 dk içinde ikinci açılış yeniden göndermez; ders sonu (zorla) gönderir
        await pg.click('[data-act=tab][data-v=yol]'); await pg.click('[data-act=tab][data-v=lig]'); await pg.wait_for_timeout(700)
        ok(len(GELEN) == 2, 'kısa sürede tekrar gönderilmez')
        # Buluta yedek kopyasında test ligi kimliği yok
        ok(await pg.evaluate("!!window.MY_APP.st.testLig && !!window.MY_APP.st.testLig.cihaz"), 'cihaz kimliği telefonda tutuldu')
        # 3) Veli kapatır
        await pg.click('[data-act=tab][data-v=veli]'); await pg.wait_for_timeout(300)
        await pg.fill('#f-pin1', '4826'); await pg.fill('#f-pin2', '4826'); await pg.click('[data-act=veli-pin-kur]'); await pg.wait_for_timeout(800)
        ok(await pg.query_selector('[data-act=tl-kapat]') is not None, 'Veli alanında «Ligden çık» var')
        await pg.click('[data-act=tl-kapat]'); await pg.wait_for_timeout(800)
        ok(len(SIL) == 1 and SIL[0]['p_cihaz'] == g.get('p_cihaz'), 'kapatınca sunucudan silindi')
        ok(await pg.evaluate("!window.MY_APP.st.testLig && window.MY_APP.st.settings.testLig===false"), 'telefonda kimlik silindi, ayar kapalı')
        n = len(GELEN)
        await pg.click('[data-act=tab][data-v=lig]'); await pg.wait_for_timeout(1200)
        ok(len(GELEN) == n and '(demo)' in await pg.inner_text('body'), 'kapalıyken gönderim yok, lig demoya döndü')
        # 4) Yeniden katılım
        await pg.click('[data-act=tab][data-v=veli]'); await pg.wait_for_timeout(300)
        if await pg.query_selector('#f-pin'): await pg.fill('#f-pin', '4826'); await pg.click('[data-act=veli-pin-gir]'); await pg.wait_for_timeout(500)
        if await pg.query_selector('[data-act=tl-ac]'):
            await pg.click('[data-act=tl-ac]'); await pg.wait_for_timeout(1200)
        ok(len(GELEN) == n, 'veli yeniden açınca rumuz seçilene kadar gönderim yok')
        await pg.click('[data-act=tab][data-v=lig]'); await pg.wait_for_timeout(500)
        await pg.click('[data-act=tl-sec] >> nth=0'); await pg.wait_for_timeout(1200)
        ok(len(GELEN) == n + 1, 'yeniden rumuz seçince katıldı')
        ok(not errs, f'sayfa hatası yok {errs[:2]}')
        await b.close()
    print('\nHATA: %d' % len(HATA) if HATA else '\nTest ligi testi geçti.')
    raise SystemExit(1 if HATA else 0)

asyncio.run(main())
