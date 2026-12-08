-- Öğretmen sınıf paneli (08.12.2026, proje sahibinin kararı)
-- Öğretmen ad + şifreyle girer (matematikyolu.com/sinif/), sınıf açar, 6 harfli sınıf kodu alır.
-- Öğrenci sınıfa VELİ ALANINDAN, velinin onayıyla katılır; adı (velinin yazdığı) ve öğrenme özeti öğretmene görünür.
-- Özet: konu ustalıkları, haftalık süre/XP, ilk denemede doğruluk, sık yanılgı kimlikleri. Soru metni, cevaplar, veli bilgisi gitmez.
-- Tablolara doğrudan erişim yok (RLS açık, politika yok); her şey aşağıdaki SECURITY DEFINER fonksiyonlarla.

create table if not exists public.ogretmen (
  id uuid primary key default gen_random_uuid(),
  kullanici text not null unique,
  ad text not null,
  sifre text not null,
  yanlis int not null default 0,
  kilit timestamptz,
  olusturma timestamptz not null default now(),
  son_giris timestamptz
);
create table if not exists public.ogretmen_oturum (
  belirtec_ozet text primary key,
  ogretmen_id uuid not null references public.ogretmen(id) on delete cascade,
  bitis timestamptz not null
);
create index if not exists ogretmen_oturum_ogretmen on public.ogretmen_oturum (ogretmen_id);
create table if not exists public.sinif (
  id uuid primary key default gen_random_uuid(),
  ogretmen_id uuid not null references public.ogretmen(id) on delete cascade,
  ad text not null,
  kod text not null unique,
  olusturma timestamptz not null default now()
);
create index if not exists sinif_ogretmen on public.sinif (ogretmen_id);
create table if not exists public.sinif_uye (
  id uuid primary key default gen_random_uuid(),
  sinif_id uuid not null references public.sinif(id) on delete cascade,
  cihaz text not null,
  gizli_ozet text not null,
  ad text not null,
  riza text not null,
  riza_at timestamptz not null default now(),
  ozet jsonb,
  guncel timestamptz,
  unique (sinif_id, cihaz)
);
create index if not exists sinif_uye_cihaz on public.sinif_uye (cihaz);
alter table public.ogretmen enable row level security;
alter table public.ogretmen_oturum enable row level security;
alter table public.sinif enable row level security;
alter table public.sinif_uye enable row level security;
revoke all on public.ogretmen, public.ogretmen_oturum, public.sinif, public.sinif_uye from anon, authenticated;

-- Yardımcılar (dışarıdan çağrılamaz)
create or replace function public.sinif_temiz(p text, n int) returns text language sql immutable as $$
  select nullif(left(btrim(regexp_replace(regexp_replace(coalesce(p, ''), '[<>&"`\\]', '', 'g'), '\s+', ' ', 'g')), n), '') $$;
create or replace function public.ogretmen_kim(p_belirtec text) returns uuid
language sql stable security definer set search_path = public, extensions as $$
  select o.ogretmen_id from ogretmen_oturum o
  where o.belirtec_ozet = encode(extensions.digest(coalesce(p_belirtec, ''), 'sha256'), 'hex') and o.bitis > now() $$;
create or replace function public.sinif_kod_uret() returns text language plpgsql set search_path = public, extensions as $$
declare a text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea; k text; i int;
begin
  loop
    b := extensions.gen_random_bytes(6); k := '';
    for i in 0..5 loop k := k || substr(a, 1 + (get_byte(b, i) % length(a)), 1); end loop;
    exit when not exists (select 1 from sinif where kod = k);
  end loop;
  return k;
end $$;
create or replace function public.ogretmen_sifre_uygun(p_kullanici text, p_sifre text) returns boolean language sql immutable as $$
  select length(coalesce(p_sifre, '')) between 10 and 72 and p_sifre ~ '[A-Za-zÇĞİÖŞÜçğıöşü]' and p_sifre ~ '[0-9]'
    and position(lower(p_kullanici) in lower(p_sifre)) = 0 $$;
revoke all on function public.sinif_temiz(text, int), public.ogretmen_kim(text), public.sinif_kod_uret(), public.ogretmen_sifre_uygun(text, text) from public, anon, authenticated;

-- ---------- Öğretmen hesabı ----------
create or replace function public.ogretmen_kayit(p_kullanici text, p_ad text, p_sifre text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare k text := lower(btrim(coalesce(p_kullanici, ''))); a text := public.sinif_temiz(p_ad, 60);
begin
  if k !~ '^[a-z0-9._-]{3,30}$' then return jsonb_build_object('ok', false, 'hata', 'kullanici'); end if;
  if a is null or length(a) < 2 then return jsonb_build_object('ok', false, 'hata', 'ad'); end if;
  if not public.ogretmen_sifre_uygun(k, p_sifre) then return jsonb_build_object('ok', false, 'hata', 'sifre'); end if;
  if not public.ag_hak('ogretmen_kayit', 5) then return jsonb_build_object('ok', false, 'hata', 'sinir'); end if;
  if exists (select 1 from ogretmen where kullanici = k) then return jsonb_build_object('ok', false, 'hata', 'alinmis'); end if;
  insert into ogretmen (kullanici, ad, sifre) values (k, a, extensions.crypt(p_sifre, extensions.gen_salt('bf', 10)));
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.ogretmen_giris(p_kullanici text, p_sifre text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare o ogretmen; k text := lower(btrim(coalesce(p_kullanici, ''))); b text;
begin
  if not public.ag_hak('ogretmen_giris', 60) then return jsonb_build_object('ok', false, 'hata', 'sinir'); end if;
  select * into o from ogretmen where kullanici = k for update;
  if o.id is null then
    perform extensions.crypt(coalesce(p_sifre, ''), extensions.gen_salt('bf', 10));   -- süre farkından ad anlaşılmasın
    return jsonb_build_object('ok', false, 'hata', 'yanlis');
  end if;
  if o.kilit is not null and o.kilit > now() then return jsonb_build_object('ok', false, 'hata', 'yanlis'); end if;
  if extensions.crypt(coalesce(p_sifre, ''), o.sifre) <> o.sifre then
    update ogretmen set yanlis = case when kilit is not null and kilit <= now() then 1 else yanlis + 1 end,
      kilit = case when (case when kilit is not null and kilit <= now() then 1 else yanlis + 1 end) >= 5 then now() + interval '30 minutes' else null end
    where id = o.id;
    return jsonb_build_object('ok', false, 'hata', 'yanlis');
  end if;
  b := encode(extensions.gen_random_bytes(32), 'hex');
  insert into ogretmen_oturum (belirtec_ozet, ogretmen_id, bitis) values (encode(extensions.digest(b, 'sha256'), 'hex'), o.id, now() + interval '14 days');
  update ogretmen set yanlis = 0, kilit = null, son_giris = now() where id = o.id;
  delete from ogretmen_oturum where ogretmen_id = o.id and bitis < now();
  return jsonb_build_object('ok', true, 'belirtec', b, 'ad', o.ad);
end $$;

create or replace function public.ogretmen_cikis(p_belirtec text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
begin
  update ogretmen_oturum set bitis = now() where belirtec_ozet = encode(extensions.digest(coalesce(p_belirtec, ''), 'sha256'), 'hex');
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.ogretmen_sifre_degistir(p_belirtec text, p_eski text, p_yeni text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare oid_ uuid := public.ogretmen_kim(p_belirtec); o ogretmen;
begin
  if oid_ is null then return jsonb_build_object('ok', false, 'hata', 'oturum'); end if;
  select * into o from ogretmen where id = oid_;
  if extensions.crypt(coalesce(p_eski, ''), o.sifre) <> o.sifre then return jsonb_build_object('ok', false, 'hata', 'yanlis'); end if;
  if not public.ogretmen_sifre_uygun(o.kullanici, p_yeni) then return jsonb_build_object('ok', false, 'hata', 'sifre'); end if;
  update ogretmen set sifre = extensions.crypt(p_yeni, extensions.gen_salt('bf', 10)) where id = oid_;
  update ogretmen_oturum set bitis = now() where ogretmen_id = oid_ and bitis > now();
  return jsonb_build_object('ok', true);
end $$;

-- Hesabı ve bütün sınıfları (üyelikler dahil) siler
create or replace function public.ogretmen_hesap_sil(p_belirtec text, p_sifre text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare oid_ uuid := public.ogretmen_kim(p_belirtec); o ogretmen;
begin
  if oid_ is null then return jsonb_build_object('ok', false, 'hata', 'oturum'); end if;
  select * into o from ogretmen where id = oid_;
  if extensions.crypt(coalesce(p_sifre, ''), o.sifre) <> o.sifre then return jsonb_build_object('ok', false, 'hata', 'yanlis'); end if;
  delete from ogretmen where id = oid_;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- Sınıflar (öğretmen) ----------
create or replace function public.sinif_olustur(p_belirtec text, p_ad text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare oid_ uuid := public.ogretmen_kim(p_belirtec); a text := public.sinif_temiz(p_ad, 40); k text;
begin
  if oid_ is null then return jsonb_build_object('ok', false, 'hata', 'oturum'); end if;
  if a is null then return jsonb_build_object('ok', false, 'hata', 'ad'); end if;
  if (select count(*) from sinif where ogretmen_id = oid_) >= 20 then return jsonb_build_object('ok', false, 'hata', 'cok'); end if;
  k := public.sinif_kod_uret();
  insert into sinif (ogretmen_id, ad, kod) values (oid_, a, k);
  return jsonb_build_object('ok', true, 'kod', k);
end $$;

create or replace function public.sinif_sil(p_belirtec text, p_sinif uuid) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare oid_ uuid := public.ogretmen_kim(p_belirtec);
begin
  if oid_ is null then return jsonb_build_object('ok', false, 'hata', 'oturum'); end if;
  delete from sinif where id = p_sinif and ogretmen_id = oid_;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.sinif_uye_cikar(p_belirtec text, p_uye uuid) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare oid_ uuid := public.ogretmen_kim(p_belirtec);
begin
  if oid_ is null then return jsonb_build_object('ok', false, 'hata', 'oturum'); end if;
  delete from sinif_uye u using sinif s where u.id = p_uye and s.id = u.sinif_id and s.ogretmen_id = oid_;
  return jsonb_build_object('ok', true);
end $$;

-- Öğretmenin bütün sınıfları ve öğrencileri (özetleriyle)
create or replace function public.ogretmen_siniflar(p_belirtec text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare oid_ uuid := public.ogretmen_kim(p_belirtec);
begin
  if oid_ is null then return jsonb_build_object('ok', false, 'hata', 'oturum'); end if;
  return jsonb_build_object('ok', true, 'ad', (select ad from ogretmen where id = oid_), 'siniflar', coalesce((
    select jsonb_agg(jsonb_build_object('id', s.id, 'ad', s.ad, 'kod', s.kod, 'olusturma', s.olusturma,
      'uyeler', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'ad', u.ad, 'katilma', u.riza_at, 'guncel', u.guncel, 'ozet', u.ozet) order by u.ad)
                          from sinif_uye u where u.sinif_id = s.id), '[]'::jsonb)) order by s.olusturma)
    from sinif s where s.ogretmen_id = oid_), '[]'::jsonb));
end $$;

-- ---------- Öğrenci tarafı (uygulama, Veli alanı) ----------
create or replace function public.sinif_katil(p_kod text, p_cihaz text, p_gizli text, p_ad text, p_riza text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare s sinif; u sinif_uye; a text := public.sinif_temiz(p_ad, 30); k text := upper(regexp_replace(coalesce(p_kod, ''), '[^A-Za-z0-9]', '', 'g'));
  oz text := encode(extensions.digest(coalesce(p_gizli, ''), 'sha256'), 'hex');
begin
  if coalesce(p_cihaz, '') !~ '^[A-Za-z0-9_-]{16,40}$' or coalesce(p_gizli, '') !~ '^[A-Za-z0-9_-]{16,64}$' then return jsonb_build_object('ok', false, 'hata', 'cihaz'); end if;
  if coalesce(p_riza, '') !~ '^sinif-v[0-9]{1,3}$' then return jsonb_build_object('ok', false, 'hata', 'riza'); end if;
  if a is null then return jsonb_build_object('ok', false, 'hata', 'ad'); end if;
  if not public.ag_hak('sinif_katil', 30) then return jsonb_build_object('ok', false, 'hata', 'sinir'); end if;
  select * into s from sinif where kod = k;
  if s.id is null then return jsonb_build_object('ok', false, 'hata', 'kod'); end if;
  select * into u from sinif_uye where sinif_id = s.id and cihaz = p_cihaz for update;
  if u.id is not null then
    if u.gizli_ozet <> oz then return jsonb_build_object('ok', false, 'hata', 'kimlik'); end if;
    update sinif_uye set ad = a, riza = p_riza, riza_at = now() where id = u.id;
  else
    if (select count(*) from sinif_uye where sinif_id = s.id) >= 60 then return jsonb_build_object('ok', false, 'hata', 'dolu'); end if;
    if (select count(*) from sinif_uye where cihaz = p_cihaz) >= 5 then return jsonb_build_object('ok', false, 'hata', 'cok'); end if;
    insert into sinif_uye (sinif_id, cihaz, gizli_ozet, ad, riza) values (s.id, p_cihaz, oz, a, p_riza);
  end if;
  return jsonb_build_object('ok', true, 'sinif', s.id, 'sinif_ad', s.ad, 'ogretmen', (select ad from ogretmen where id = s.ogretmen_id));
end $$;

-- Özet: yalnız nesne, en çok 6 KB; cihazın bütün sınıf üyeliklerine yazılır
create or replace function public.sinif_ozet_gonder(p_cihaz text, p_gizli text, p_ozet jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  if coalesce(p_cihaz, '') !~ '^[A-Za-z0-9_-]{16,40}$' then return jsonb_build_object('ok', false, 'hata', 'cihaz'); end if;
  if jsonb_typeof(p_ozet) is distinct from 'object' or octet_length(p_ozet::text) > 6000 then return jsonb_build_object('ok', false, 'hata', 'bicim'); end if;
  if not public.ag_hak('sinif_ozet', 2000) then return jsonb_build_object('ok', false, 'hata', 'sinir'); end if;
  update sinif_uye set ozet = p_ozet, guncel = now()
    where cihaz = p_cihaz and gizli_ozet = encode(extensions.digest(coalesce(p_gizli, ''), 'sha256'), 'hex');
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'n', n);
end $$;

-- Ayrıl: p_sinif boşsa bütün sınıflardan
create or replace function public.sinif_ayril(p_cihaz text, p_gizli text, p_sinif uuid default null) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
begin
  delete from sinif_uye where cihaz = coalesce(p_cihaz, '') and gizli_ozet = encode(extensions.digest(coalesce(p_gizli, ''), 'sha256'), 'hex')
    and (p_sinif is null or sinif_id = p_sinif);
  return jsonb_build_object('ok', true);
end $$;

-- Uygulama hangi sınıflarda olduğunu sorar (öğretmen sınıfı sildiyse ya da öğrenciyi çıkardıysa düşer)
create or replace function public.sinif_uyeliklerim(p_cihaz text, p_gizli text) returns jsonb
language sql stable security definer set search_path = public, extensions as $$
  select jsonb_build_object('ok', true, 'uyelikler', coalesce(jsonb_agg(jsonb_build_object('sinif', s.id, 'sinif_ad', s.ad, 'ogretmen', o.ad)), '[]'::jsonb))
  from sinif_uye u join sinif s on s.id = u.sinif_id join ogretmen o on o.id = s.ogretmen_id
  where u.cihaz = coalesce(p_cihaz, '') and u.gizli_ozet = encode(extensions.digest(coalesce(p_gizli, ''), 'sha256'), 'hex') $$;

revoke all on function public.ogretmen_kayit(text, text, text), public.ogretmen_giris(text, text), public.ogretmen_cikis(text),
  public.ogretmen_sifre_degistir(text, text, text), public.ogretmen_hesap_sil(text, text), public.sinif_olustur(text, text),
  public.sinif_sil(text, uuid), public.sinif_uye_cikar(text, uuid), public.ogretmen_siniflar(text), public.sinif_katil(text, text, text, text, text),
  public.sinif_ozet_gonder(text, text, jsonb), public.sinif_ayril(text, text, uuid), public.sinif_uyeliklerim(text, text) from public;
grant execute on function public.ogretmen_kayit(text, text, text), public.ogretmen_giris(text, text), public.ogretmen_cikis(text),
  public.ogretmen_sifre_degistir(text, text, text), public.ogretmen_hesap_sil(text, text), public.sinif_olustur(text, text),
  public.sinif_sil(text, uuid), public.sinif_uye_cikar(text, uuid), public.ogretmen_siniflar(text), public.sinif_katil(text, text, text, text, text),
  public.sinif_ozet_gonder(text, text, jsonb), public.sinif_ayril(text, text, uuid), public.sinif_uyeliklerim(text, text) to anon, authenticated;

-- Temizlik: 13 ay güncellenmeyen üyelik, süresi geçmiş oturumlar (ayın 2'si 03.52)
select cron.schedule('sinif-temizle', '52 3 2 * *', $c$
  delete from public.sinif_uye where coalesce(guncel, riza_at) < now() - interval '13 months';
  delete from public.ogretmen_oturum where bitis < now() - interval '1 day';
$c$);
