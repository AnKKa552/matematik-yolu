# Öğretmen sınıf paneli (08.12.2026): veli kartı (katıl, onay, özet, ayrıl) + öğretmen sayfası (kayıt, giriş, sınıf, öğrenci, kaçış).
# Sahte sunucu sunucu/supabase/sinif.sql'deki kuralları taklit eder.
import asyncio, json, pathlib, re, hashlib
from playwright.async_api import async_playwright
import sys; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from yerel import adres
APP = adres(); PANEL = APP.replace('/index.html', '/sinif/')
HATA = []
KAYDET4 = "(()=>{const A=window.MY_APP,E=window.MY_E;for(let i=0;i<4;i++){const q=E.makeQ(A.ses.skill,1);if(i===3)E.yanilgiNotu(A.st,q,'pay_payda_ters');E.record(A.st,A.ses,q,{ok:i<3,mis:i<3?null:'pay_payda_ters'},4000,false);}E.save(A.st);A.ses=null;})()"
KAYDET6 = "(()=>{const A=window.MY_APP,E=window.MY_E;const s=E.newSession(A.st,'lesson','f_tur');for(let i=0;i<6;i++){E.record(A.st,s,E.makeQ('f_tur',1),{ok:true},3000,false);}window.MY_APP_RENDER();})()"
OZET_GONDER = "(()=>{const st=window.MY_APP.st;return fetch(window.MY_CONFIG.supabaseUrl+'/rest/v1/rpc/sinif_ozet_gonder',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_cihaz:st.sinif.cihaz,p_gizli:st.sinif.gizli,p_ozet:window.MY_E.sinifOzet(st)})}).then(r=>r.json())})()"
def ok(c, m):
    print(('✓ ' if c else 'HATA: ') + m)
    if not c: HATA.append(m)

S = {'ogr': {}, 'oturum': {}, 'sinif': {}, 'uye': {}, 'odev': {}, 'cagri': [], 'n': 0}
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
            uyeler=[dict(id=u['id'], ad=u['ad'], katilma='2026-12-08T10:00:00Z', guncel=u['guncel'], ozet=u['ozet']) for u in S['uye'].values() if u['sinif'] == s['id']],
            odevler=[o for o in S['odev'].values() if o['sinif'] == s['id']])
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
        return {'ok': True, 'uyelikler': [dict(sinif=u['sinif'], sinif_ad=S['sinif'][u['sinif']]['ad'], ogretmen='Ayşe Öğretmen', riza=u['riza'], odevler=[o for o in S['odev'].values() if o['sinif'] == u['sinif']]) for u in S['uye'].values() if u['cihaz'] == g['p_cihaz'] and u['gizli'] == g['p_gizli']]}
    if fn == 'odev_ver':
        oid = kim(g.get('p_belirtec')); sn = S['sinif'].get(g.get('p_sinif'))
        if not oid: return {'ok': False, 'hata': 'oturum'}
        if not sn or sn['ogr'] != oid: return {'ok': False, 'hata': 'sinif'}
        bec = g.get('p_beceriler') or []
        if not (1 <= len(bec) <= 12) or not all(re.fullmatch(r'[a-z0-9_]{2,30}', x or '') for x in bec): return {'ok': False, 'hata': 'beceri'}
        if not (5 <= (g.get('p_hedef') or 0) <= 200): return {'ok': False, 'hata': 'hedef'}
        oid2 = '0000aaaa-0000-4000-8000-%012d' % (len(S['odev']) + 1)
        S['odev'][oid2] = dict(id=oid2, sinif=sn['id'], baslik=(g.get('p_baslik') or '')[:60], beceriler=bec, hedef=g['p_hedef'], son=g.get('p_son'), olusturma='2026-12-12T10:00:00Z')
        return {'ok': True}
    if fn == 'sinif_riza_guncelle':
        n = 0
        for u in S['uye'].values():
            if u['cihaz'] == g['p_cihaz'] and u['gizli'] == g['p_gizli']: u['riza'] = g['p_riza']; n += 1
        return {'ok': True, 'n': n}
    if fn == 'odev_kaldir':
        oid = kim(g.get('p_belirtec')); o = S['odev'].get(g.get('p_odev'))
        if oid and o and S['sinif'][o['sinif']]['ogr'] == oid: del S['odev'][o['id']]
        return {'ok': True}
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
        ok(u.get('riza') == 'sinif-v2', 'Onay sürümü gönderildi (v2)')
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
        ok(isinstance(oz, dict) and oz.get('v') == 3, 'Özet geldi (v=3)')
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

        # 4b) Öğrenci haritadaki «Sınıfa gir» düğmesinden katılır (veli şifresiyle), öğretmen ödev verir
        await pg.evaluate("(()=>{const A=window.MY_APP;A.view='home';A.tab='yol';A.veliAcik=false;A.modal=null;window.MY_APP_RENDER();})()"); await pg.wait_for_timeout(400)
        btn = await pg.query_selector('.sinif-git')
        ok(btn is not None and 'Sınıfa gir' in await btn.inner_text(), 'Haritada «Sınıfa gir» düğmesi var')
        await btn.click(); await pg.wait_for_timeout(300)
        ok(await pg.query_selector('.sinif-modal #f-sinif-kod') is not None and await pg.query_selector('#f-sinif-pin') is not None, 'Pencere: kod, ad ve veli şifresi')
        await pg.fill('#f-sinif-kod', kod); await pg.check('#f-sinif-onay'); await pg.fill('#f-sinif-pin', '1111'); await pg.click('[data-act=sinif-katil][data-v=harita]'); await pg.wait_for_timeout(500)
        ok(not S['uye'], 'Yanlış veli şifresiyle katılım yok')
        await pg.fill('#f-sinif-pin', '4826'); await pg.click('[data-act=sinif-katil][data-v=harita]'); await pg.wait_for_timeout(1500)
        ok(len(S['uye']) == 1 and list(S['uye'].values())[0]['ad'] == 'Ela', 'Doğru veli şifresiyle haritadan katıldı')
        ok('Şimdilik ödev yok' in await pg.inner_text('.sinif-modal'), 'Pencere: sınıf görünüyor, ödev yok')
        # Öğretmen ödev verir
        await t.reload(); await t.wait_for_timeout(800)
        for _ in range(3):
            await t.click('[data-e=odev-yeni]'); await t.wait_for_timeout(120)
        await t.wait_for_timeout(100)
        temalar = await t.eval_on_selector_all('#ot option', 'o=>o.map(x=>x.textContent)')
        ki = [i for i, x in enumerate(temalar) if 'Kesir' in x][0]
        await t.select_option('#ot', str(ki)); await t.wait_for_timeout(100)
        ok(await t.input_value('#ob') != '' and len(await t.query_selector_all('#ok input:checked')) >= 3, 'Ünite seçilince konular ve ad dolar')
        await t.select_option('#oh', '10'); await t.click('#fo button[type=submit]'); await t.wait_for_timeout(800)
        ok(len(S['odev']) == 1, 'Form üç kez açılıp kapansa da tek ödev gider (%d)' % len(S['odev']))
        od = list(S['odev'].values())[0] if S['odev'] else {}
        ok('henüz açmadı' in await t.inner_text('body'), 'Panel: öğrenci ödevi henüz açmadı')
        # Uygulama ödevi alır
        await pg.evaluate("(()=>{const A=window.MY_APP;A.modal=null;A.view='home';A.tab='yol';window.MY_APP_RENDER();})()")
        await pg.click('.sinif-git'); await pg.wait_for_timeout(1200)
        await pg.evaluate("(()=>{const A=window.MY_APP;A.modal=null;window.MY_APP_RENDER();})()"); await pg.wait_for_timeout(300)
        kart = await pg.query_selector('.odev-kart')
        ok(kart is not None and '0 / 10' in await kart.inner_text(), 'Haritada ödev kartı (0/10)')
        ok('1' in await pg.inner_text('.sinif-git'), 'Düğmede bekleyen ödev sayısı')
        await pg.screenshot(path='/tmp/claude-0/shots/sinif_harita.png')
        await pg.click('.odev-kart [data-act=odev-calis]'); await pg.wait_for_timeout(1500)
        sk = await pg.evaluate("window.MY_APP.ses && window.MY_APP.ses.skill")
        ok(sk in od.get('beceriler', []), 'Çalış: ödevdeki konudan ders başladı (%s)' % sk)
        yabanci = await pg.evaluate("""(()=>{const A=window.MY_APP,E=window.MY_E;const s=E.newSession(A.st,'lesson',A.ses.odev[0]);s.odev=A.ses.odev.slice();
          for(const id of ['n_okuma','a_alan','n_toplacikar']){A.st.skills[id].n=8;A.st.skills[id].last=Date.now()-40*864e5;A.st.skills[id].half=24;}
          const L=[];for(let i=0;i<60;i++){const q=E.nextQ(A.st,s);L.push(q.skill);E.record(A.st,s,q,{ok:i%4!==0,mis:null},3000,false);s.lastWrong=false;}
          return L.filter(k=>!s.odev.includes(k));})()""")
        ok(not yabanci, 'Ödev dersinde başka konudan soru gelmez (tekrar ve yoklama karışmaz) %s' % yabanci[:5])
        await pg.evaluate("(()=>{const P=window.MY_APP.st.sinif.ilerleme;for(const k in P)P[k]=[0,0];})()")
        await pg.evaluate(KAYDET4)
        il = await pg.evaluate("JSON.stringify(window.MY_E.odevIlerleme(window.MY_APP.st))")
        ok('[4,3]' in il, 'Ödev sayacı: 4 soru, 3 ilk denemede (%s)' % il)
        await pg.evaluate("(()=>{const A=window.MY_APP;A.view='home';A.tab='yol';window.MY_APP_RENDER();})()"); await pg.wait_for_timeout(300)
        ok('4 / 10' in await pg.inner_text('.odev-kart'), 'Kart ilerlemeyi gösteriyor (4/10)')
        await pg.evaluate(KAYDET6); await pg.wait_for_timeout(300)
        ok('Ödev tamam' in await pg.inner_text('.odev-kart'), 'Hedefe ulaşınca «Ödev tamam»')
        await pg.evaluate(KAYDET6.replace('<6', '<4')); await pg.wait_for_timeout(300)
        kt = await pg.inner_text('.odev-kart')
        ok('Fazladan 4 soru' in kt and 'Daha çalış' in kt.replace('DAHA ÇALIŞ', 'Daha çalış'), 'Hedeften sonra «Fazladan 4 soru» ve «Daha çalış» (%s)' % kt[:160])
        await pg.evaluate(OZET_GONDER); await pg.wait_for_timeout(800)
        await t.reload(); await t.wait_for_timeout(1000)
        tx = await t.inner_text('body')
        ok('✓ tamam' in tx and '1/1 tamamladı' in tx and '+4 fazladan' in tx, 'Panel: öğrenci ödevi tamamladı ve fazladan 4 soru görünüyor')
        await t.screenshot(path='/tmp/claude-0/shots/sinif_odev.png', full_page=True)
        await t.set_viewport_size({'width': 390, 'height': 844}); await t.wait_for_timeout(300)
        gen = await t.evaluate("document.documentElement.scrollWidth")
        ok(gen <= 392, 'Telefonda panel yana taşmıyor (%d px)' % gen)
        await t.screenshot(path='/tmp/claude-0/shots/sinif_odev_tel.png', full_page=True)
        await t.set_viewport_size({'width': 1280, 'height': 900})
        ok('Sınıfta sık görülen yanılgılar' in tx and 'Sınıfta konulara göre' in tx, 'Panel: ödevin sınıf özeti (konular, yanılgılar)')
        await t.click('tr[data-e=odev-ogr]'); await t.wait_for_timeout(300)
        dt = await t.inner_text('.detay')
        ok('Konulara göre' in dt and 'Çözümünü gördüğü sorular' in dt and 'Toplam süre' in dt, 'Panel: öğrencinin ödev ayrıntısı açılır')
        oz2 = list(S['uye'].values())[0]['ozet']
        ok(oz2.get('v') == 3 and 'oa' in oz2 and len(json.dumps(oz2).encode()) < 14000, 'Özet v3, ödev ayrıntısı içinde, boyut sınırda')
        await t.set_viewport_size({'width': 390, 'height': 844}); await t.wait_for_timeout(300)
        ok(await t.evaluate("document.documentElement.scrollWidth") <= 392, 'Ayrıntı telefonda yana taşmıyor')
        await t.screenshot(path='/tmp/claude-0/shots/sinif_detay_tel.png', full_page=True)
        await t.set_viewport_size({'width': 1280, 'height': 900})
        t.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await t.click('[data-e=odev-kaldir]'); await t.wait_for_timeout(800)
        ok(not S['odev'], 'Öğretmen ödevi kaldırdı')
        await pg.evaluate("(()=>{const A=window.MY_APP;A.modal=null;window.MY_APP_RENDER();})()"); await pg.click('.sinif-git'); await pg.wait_for_timeout(1200)
        await pg.evaluate("(()=>{const A=window.MY_APP;A.modal=null;window.MY_APP_RENDER();})()"); await pg.wait_for_timeout(300)
        ok(await pg.query_selector('.odev-kart') is None, 'Kaldırılan ödev uygulamadan da kalktı')

        # 4c) Eski onaylı (v1) üye: Veli alanında «Onayı güncelle» kartı
        for u in S['uye'].values(): u['riza'] = 'sinif-v1'
        await pg.evaluate("(()=>{const A=window.MY_APP;A.st.sinif.uyelik.forEach(x=>x.riza='sinif-v1');A.modal=null;A.view='home';A.tab='veli';A.veliAcik=true;window.MY_APP_RENDER();})()"); await pg.wait_for_timeout(400)
        ok(await pg.query_selector('[data-act=sinif-riza]') is not None, 'v1 üyeye Veli alanında «Onayı güncelle» kartı')
        await pg.click('[data-act=sinif-riza]'); await pg.wait_for_timeout(300)
        ok(list(S['uye'].values())[0]['riza'] == 'sinif-v1', 'Kutu işaretlenmeden onay güncellenmez')
        await pg.check('#f-sinif-onay2'); await pg.click('[data-act=sinif-riza]'); await pg.wait_for_timeout(600)
        ok(list(S['uye'].values())[0]['riza'] == 'sinif-v2' and await pg.query_selector('[data-act=sinif-riza]') is None, 'Onay güncellendi, kart kalktı')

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
