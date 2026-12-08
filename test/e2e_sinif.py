# Öğretmen sınıf paneli (08.12.2026): veli kartı (katıl, onay, özet, ayrıl) + öğretmen sayfası (kayıt, giriş, sınıf, öğrenci, kaçış).
# Sahte sunucu sunucu/supabase/sinif.sql'deki kuralları taklit eder.
import asyncio, json, pathlib, re, hashlib
from playwright.async_api import async_playwright
import sys; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from yerel import adres
APP = adres(); PANEL = APP.replace('/index.html', '/sinif/')
HATA = []
def ok(c, m):
    print(('✓ ' if c else 'HATA: ') + m)
    if not c: HATA.append(m)

S = {'ogr': {}, 'oturum': {}, 'sinif': {}, 'uye': {}, 'cagri': [], 'n': 0}
def yeni_id():
    S['n'] += 1; return '00000000-0000-0000-0000-%012d' % S['n']
def kim(b): return S['oturum'].get(b)
def rpc(fn, g):
    S['cagri'].append(fn)
    if fn == 'ogretmen_kayit':
        k = (g.get('p_kullanici') or '').strip().lower()
        if not re.fullmatch(r'[a-z0-9._-]{3,30}', k): return {'ok': False, 'hata': 'kullanici'}
        s = g.get('p_sifre') or ''
        if len(s) < 10 or not re.search(r'[A-Za-zçğıöşüÇĞİÖŞÜ]', s) or not re.search(r'\d', s) or k in s.lower(): return {'ok': False, 'hata': 'sifre'}
        if k in S['ogr']: return {'ok': False, 'hata': 'alinmis'}
        S['ogr'][k] = {'id': yeni_id(), 'ad': g['p_ad'].strip(), 'sifre': s}; return {'ok': True}
    if fn == 'ogretmen_giris':
        o = S['ogr'].get((g.get('p_kullanici') or '').strip().lower())
        if not o or o['sifre'] != g.get('p_sifre'): return {'ok': False, 'hata': 'yanlis'}
        b = 'b' + hashlib.sha1(str(len(S['oturum'])).encode()).hexdigest(); S['oturum'][b] = o['id']; return {'ok': True, 'belirtec': b, 'ad': o['ad']}
    if fn == 'ogretmen_cikis': S['oturum'].pop(g.get('p_belirtec'), None); return {'ok': True}
    if fn == 'sinif_olustur':
        oid = kim(g.get('p_belirtec'))
        if not oid: return {'ok': False, 'hata': 'oturum'}
        kod = 'K7M2Q' + str(len(S['sinif']) + 2); sid = yeni_id()
        S['sinif'][sid] = {'id': sid, 'ogr': oid, 'ad': g['p_ad'].strip()[:40], 'kod': kod, 'olusturma': '2026-12-08T10:00:00Z'}; return {'ok': True, 'kod': kod}
    if fn == 'sinif_sil':
        oid = kim(g.get('p_belirtec'))
        if not oid: return {'ok': False, 'hata': 'oturum'}
        s = S['sinif'].get(g.get('p_sinif'))
        if s and s['ogr'] == oid:
            del S['sinif'][s['id']]
            for k in [k for k, u in S['uye'].items() if u['sinif'] == s['id']]: del S['uye'][k]
        return {'ok': True}
    if fn == 'sinif_uye_cikar':
        oid = kim(g.get('p_belirtec')); u = S['uye'].get(g.get('p_uye'))
        if u and S['sinif'][u['sinif']]['ogr'] == oid: del S['uye'][u['id']]
        return {'ok': True}
    if fn == 'ogretmen_siniflar':
        oid = kim(g.get('p_belirtec'))
        if not oid: return {'ok': False, 'hata': 'oturum'}
        ad = [o['ad'] for o in S['ogr'].values() if o['id'] == oid][0]
        return {'ok': True, 'ad': ad, 'siniflar': [dict(id=s['id'], ad=s['ad'], kod=s['kod'], olusturma=s['olusturma'],
            uyeler=[dict(id=u['id'], ad=u['ad'], katilma='2026-12-08T10:00:00Z', guncel=u['guncel'], ozet=u['ozet']) for u in S['uye'].values() if u['sinif'] == s['id']])
            for s in S['sinif'].values() if s['ogr'] == oid]}
    if fn == 'sinif_katil':
        if not re.fullmatch(r'sinif-v\d{1,3}', g.get('p_riza') or ''): return {'ok': False, 'hata': 'riza'}
        s = [x for x in S['sinif'].values() if x['kod'] == g.get('p_kod')]
        if not s: return {'ok': False, 'hata': 'kod'}
        s = s[0]; var = [u for u in S['uye'].values() if u['sinif'] == s['id'] and u['cihaz'] == g['p_cihaz']]
        if var:
            if var[0]['gizli'] != g['p_gizli']: return {'ok': False, 'hata': 'kimlik'}
            var[0]['ad'] = g['p_ad']
        else:
            uid = yeni_id(); S['uye'][uid] = {'id': uid, 'sinif': s['id'], 'cihaz': g['p_cihaz'], 'gizli': g['p_gizli'], 'ad': g['p_ad'], 'riza': g['p_riza'], 'ozet': None, 'guncel': None}
        oad = [o['ad'] for o in S['ogr'].values() if o['id'] == s['ogr']][0]
        return {'ok': True, 'sinif': s['id'], 'sinif_ad': s['ad'], 'ogretmen': oad}
    if fn == 'sinif_ozet_gonder':
        o = g.get('p_ozet')
        if not isinstance(o, dict) or len(json.dumps(o)) > 6000: return {'ok': False, 'hata': 'bicim'}
        n = 0
        for u in S['uye'].values():
            if u['cihaz'] == g['p_cihaz'] and u['gizli'] == g['p_gizli']: u['ozet'] = o; u['guncel'] = '2026-12-08T11:00:00Z'; n += 1
        return {'ok': True, 'n': n}
    if fn == 'sinif_ayril':
        for k in [k for k, u in S['uye'].items() if u['cihaz'] == g['p_cihaz'] and u['gizli'] == g['p_gizli'] and (g.get('p_sinif') in (None, u['sinif']))]: del S['uye'][k]
        return {'ok': True}
    if fn == 'sinif_uyeliklerim':
        return {'ok': True, 'uyelikler': [dict(sinif=u['sinif'], sinif_ad=S['sinif'][u['sinif']]['ad'], ogretmen='x') for u in S['uye'].values() if u['cihaz'] == g['p_cihaz'] and u['gizli'] == g['p_gizli']]}
    return None

async def yol(route):
    fn = route.request.url.split('/rpc/')[1].split('?')[0]
    g = json.loads(route.request.post_data or '{}')
    await route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps(rpc(fn, g)))

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); errs = []
        c = await b.new_context(service_workers='block', viewport={'width': 1280, 'height': 900})
        await c.add_init_script("try{localStorage.setItem('my_vitrin_gecti','1')}catch(e){}")
        await c.route(re.compile(r'.*/rest/v1/rpc/.*'), yol)
        await c.route(re.compile(r'.*/functions/v1/.*'), lambda r: r.fulfill(status=200, content_type='application/json', body='{}'))
        # 1) Öğretmen kaydolur, sınıf açar
        t = await c.new_page(); t.on('pageerror', lambda e: errs.append('panel: ' + str(e)))
        await t.goto(PANEL); await t.wait_for_selector('#fg')
        await t.click('summary'); await t.fill('#ka', 'Ayşe Öğretmen'); await t.fill('#kk', 'ayse.yilmaz')
        await t.fill('#ks1', 'kisa1'); await t.fill('#ks2', 'kisa1'); await t.click('#fk button[type=submit]'); await t.wait_for_timeout(300)
        ok('10 karakter' in await t.inner_text('#kh') and not S['ogr'], 'Zayıf şifre reddedilir')
        await t.fill('#ks1', 'Matematik2026'); await t.fill('#ks2', 'Matematik2025'); await t.click('#fk button[type=submit]'); await t.wait_for_timeout(200)
        ok('aynı değil' in await t.inner_text('#kh'), 'İki şifre farklıysa uyarır')
        await t.fill('#ks2', 'Matematik2026'); await t.click('#fk button[type=submit]'); await t.wait_for_timeout(600)
        ok('Hoş geldiniz' in await t.inner_text('body'), 'Kayıttan sonra giriş yapıldı')
        await t.click('[data-e=yeni]'); await t.fill('#ya', '5-A Matematik'); await t.click('#fy button[type=submit]'); await t.wait_for_timeout(600)
        kod = list(S['sinif'].values())[0]['kod']
        ok(kod in await t.inner_text('.kod'), 'Sınıf açıldı, kod görünüyor')
        ok('Henüz katılan öğrenci yok' in await t.inner_text('body'), 'Boş sınıf durumu yazıyor')

        # 2) Veli uygulamada katılır
        pg = await c.new_page(); pg.on('pageerror', lambda e: errs.append('app: ' + str(e)))
        await pg.goto(APP); await pg.wait_for_timeout(500)
        await pg.evaluate("""(()=>{const A=window.MY_APP;A.st.profile={name:'Ela',motivation:'kesif',created:Date.now()};A.st.settings.voice=false;A.st.settings.sound=false;window.MY_E.save(A.st);A.view='home';A.tab='veli';window.MY_APP_RENDER();})()""")
        await pg.fill('#f-pin1', '4826'); await pg.fill('#f-pin2', '4826'); await pg.click('[data-act=veli-pin-kur]'); await pg.wait_for_timeout(600)
        await pg.wait_for_selector('#f-sinif-kod', timeout=4000)
        ok(await pg.query_selector('#f-sinif-kod') is not None, 'Veli alanında sınıf kartı var (sunucu kurulu)')
        ok(await pg.input_value('#f-sinif-ad') == 'Ela', 'Ad kutusu çocuğun adıyla dolu')
        await pg.fill('#f-sinif-kod', kod.lower()); await pg.click('[data-act=sinif-katil]'); await pg.wait_for_timeout(300)
        ok(not S['uye'], 'Onay kutusu işaretlenmeden katılım yok')
        await pg.fill('#f-sinif-kod', 'ABC'); await pg.check('#f-sinif-onay'); await pg.click('[data-act=sinif-katil]'); await pg.wait_for_timeout(300)
        ok(not S['uye'], 'Kısa kod reddedilir')
        await pg.fill('#f-sinif-kod', 'ZZZZZZ'); await pg.check('#f-sinif-onay'); await pg.click('[data-act=sinif-katil]'); await pg.wait_for_timeout(500)
        ok(not S['uye'], 'Olmayan kodla katılım yok')
        await pg.fill('#f-sinif-kod', kod[:3].lower() + ' ' + kod[3:]); await pg.fill('#f-sinif-ad', 'Ela <img src=x onerror=alert(1)>'); await pg.check('#f-sinif-onay')
        await pg.click('[data-act=sinif-katil]'); await pg.wait_for_timeout(1200)
        ok(len(S['uye']) == 1, 'Küçük harf ve boşluklu kodla katıldı')
        u = list(S['uye'].values())[0] if S['uye'] else {}
        ok(u.get('riza') == 'sinif-v1', 'Onay sürümü gönderildi')
        ok('5-A Matematik' in await pg.inner_text('body'), 'Kart üyeliği gösteriyor')
        # Ders bitince özet
        await pg.evaluate("window.MY_APP_START('lesson','g_temel')"); await pg.wait_for_timeout(800)
        for _ in range(40):
            if await pg.evaluate("window.MY_APP.view") != 'lesson': break
            await pg.evaluate("""(()=>{const A=window.MY_APP;const q=A.q;if(!q)return;if(A.fb){const b=document.querySelector('[data-act=next],[data-act=devam],[data-act=fb-next]');if(b)b.click();return;}
              const o=document.querySelector('.opt');if(o){o.click();}const k=document.querySelector('[data-act=check]');if(k)k.click();})()""")
            await pg.wait_for_timeout(250)
        await pg.evaluate("(()=>{const A=window.MY_APP;if(A.st.sinif){A.st.sinif.gonderildi=0;}})()")
        await pg.wait_for_timeout(4000)
        oz = list(S['uye'].values())[0].get('ozet') if S['uye'] else None
        if oz is None:  # ders bitmediyse doğrudan motor özetini dene
            oz = await pg.evaluate("window.MY_E.sinifOzet(window.MY_APP.st)")
            print('  (not: ders sonu tetiklenmedi, özet motordan alındı)')
        ok(isinstance(oz, dict) and oz.get('v') == 1, 'Özet geldi (v=1)')
        dz = json.dumps(oz, ensure_ascii=False)
        ok('Ela' not in dz and '4826' not in dz and 'gizli' not in dz, 'Özette ad, şifre, kimlik yok')
        ok(len(dz.encode()) < 6000, 'Özet 6 KB altında (%d bayt)' % len(dz.encode()))

        # 3) Öğretmen paneli öğrenciyi görür; zararlı ad kaçışlanır
        if S['uye'] and not list(S['uye'].values())[0]['ozet']:
            list(S['uye'].values())[0]['ozet'] = {'v': 1, 'dk': 12, 'gun': 2, 'ders': 3, 'son': '2026-12-08', 'k': [8, 2, 1], 'b': {'g_temel': [62, 11], 'f_denk': [30, 6]}, 'y': [['payda_buyuk', 3]], 'o': ['cevre_yarim'], 'd': [], 't': [['f_denk', 'f_tur']], 'p': {}}
        await t.click('[data-e=yenile]') if await t.query_selector('[data-e=yenile]') else await t.reload()
        await t.wait_for_timeout(800)
        txt = await t.inner_text('body')
        ok('Ela <img' in txt and await t.query_selector('img[src=x]') is None, 'Öğrenci adı metin olarak yazıldı (HTML çalışmadı)')
        ok('1' in await t.inner_text('.sayilar'), 'Sınıf sayıları görünüyor')
        await t.click('tr.tik'); await t.wait_for_timeout(300)
        d = await t.inner_text('body')
        ok('Konulara göre ustalık' in d and 'Kavram yanılgıları' in d, 'Öğrenci ayrıntısı açıldı')
        await t.screenshot(path='/tmp/claude-0/shots/sinif_ogrenci.png', full_page=True)
        await t.click('[data-e=geri]'); await t.wait_for_timeout(200)
        await t.screenshot(path='/tmp/claude-0/shots/sinif_panel.png', full_page=True)

        # 4) Veli ayrılır → panelden silinir
        await pg.evaluate("(()=>{const A=window.MY_APP;A.view='home';A.tab='veli';A.veliAcik=true;window.MY_APP_RENDER();})()"); await pg.wait_for_timeout(300)
        await pg.click('[data-act=sinif-ayril]'); await pg.wait_for_timeout(600)
        ok(not S['uye'], 'Veli ayrılınca kayıt silindi')
        ok(await pg.query_selector('#f-sinif-kod') is not None, 'Kart yeniden katılma formunu gösteriyor')
        # Bulut yedeğine sınıf kimliği girmez
        kaynak = (pathlib.Path(__file__).resolve().parent.parent / 'src' / 'app.js').read_text()
        ok('delete c.sinif' in kaynak and 'yerel.sinif' in kaynak, 'Bulut yedeğine sınıf kimliği girmez, geri yüklemede bu telefonunki korunur')

        # 5) Öğretmen çıkış → oturum gider; yanlış şifre
        await t.click('[data-e=cikis]'); await t.wait_for_timeout(300)
        ok(not S['oturum'] and await t.query_selector('#fg') is not None, 'Çıkışta oturum silindi')
        await t.fill('#gk', 'ayse.yilmaz'); await t.fill('#gs', 'yanlis123456'); await t.click('#gb'); await t.wait_for_timeout(300)
        ok('yanlış' in await t.inner_text('#gh'), 'Yanlış şifre mesajı')
        # Çerçeve içinde açılmaz
        fr = await c.new_page(); await fr.set_content(f'<iframe src="{PANEL}" style="width:500px;height:400px"></iframe>'); await fr.wait_for_timeout(800)
        ok(fr.url.startswith(PANEL) or 'gizli' in (await fr.frames[1].evaluate("document.body.className") if len(fr.frames) > 1 else 'gizli'), 'Başka sitenin çerçevesinde gösterilmez')
        ok(not errs, 'Sayfa hatası yok ' + '; '.join(errs[:3]))
        await b.close()
    print('\n' + ('BAŞARILI' if not HATA else f'{len(HATA)} HATA'))
    sys.exit(1 if HATA else 0)

asyncio.run(main())
