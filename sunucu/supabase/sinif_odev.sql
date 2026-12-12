-- Öğretmen ödevi (12.12.2026, proje sahibinin isteği: "şu üniteye buradan çalışın, sistemden kontrol edeceğim")
-- Öğretmen sınıfına konu listesi + hedef soru sayısı + isteğe bağlı son tarih verir.
-- Uygulama ödevi sinif_uyeliklerim ile alır, ödevdeki konularda çözülen soruları kendisi sayar ve
-- sinif_ozet_gonder özetinin "od" alanında ({ödev: [soru, ilk denemede doğru]}) gönderir.
-- Bölüm 1 (silme içermez) + Bölüm 2 (sinif_odev_silme.sql: odev_kaldir ve temizlik).

create table if not exists public.sinif_odev (
  id uuid primary key default gen_random_uuid(),
  sinif_id uuid not null references public.sinif(id) on delete cascade,
  baslik text not null,
  beceriler text[] not null,
  hedef int not null,
  son date,
  olusturma timestamptz not null default now()
);
create index if not exists sinif_odev_sinif on public.sinif_odev (sinif_id);
alter table public.sinif_odev enable row level security;
revoke all on public.sinif_odev from anon, authenticated;

create or replace function public.odev_ver(p_belirtec text, p_sinif uuid, p_baslik text, p_beceriler text[], p_hedef int, p_son date default null) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare oid_ uuid := public.ogretmen_kim(p_belirtec); b text := public.sinif_temiz(p_baslik, 60); x text; n int;
begin
  if oid_ is null then return jsonb_build_object('ok', false, 'hata', 'oturum'); end if;
  if not exists (select 1 from sinif where id = p_sinif and ogretmen_id = oid_) then return jsonb_build_object('ok', false, 'hata', 'sinif'); end if;
  if b is null then return jsonb_build_object('ok', false, 'hata', 'baslik'); end if;
  n := coalesce(array_length(p_beceriler, 1), 0);
  if n < 1 or n > 12 then return jsonb_build_object('ok', false, 'hata', 'beceri'); end if;
  foreach x in array p_beceriler loop
    if coalesce(x, '') !~ '^[a-z0-9_]{2,30}$' then return jsonb_build_object('ok', false, 'hata', 'beceri'); end if;
  end loop;
  if coalesce(p_hedef, 0) < 5 or p_hedef > 200 then return jsonb_build_object('ok', false, 'hata', 'hedef'); end if;
  if p_son is not null and (p_son < current_date or p_son > current_date + 120) then return jsonb_build_object('ok', false, 'hata', 'son'); end if;
  if (select count(*) from sinif_odev where sinif_id = p_sinif and (son is null or son >= current_date - 14)) >= 20 then
    return jsonb_build_object('ok', false, 'hata', 'cok'); end if;
  -- Çift gönderim (düğmeye iki kez basma, 12.12.2026'da yaşandı): aynı ödev 1 dakika içinde yeniden yazılmaz
  if exists (select 1 from sinif_odev where sinif_id = p_sinif and baslik = b and beceriler = p_beceriler and olusturma > now() - interval '1 minute') then
    return jsonb_build_object('ok', true, 'tekrar', true); end if;
  insert into sinif_odev (sinif_id, baslik, beceriler, hedef, son) values (p_sinif, b, p_beceriler, p_hedef, p_son);
  return jsonb_build_object('ok', true);
end $$;

-- Öğretmen paneli: sınıfların ödevleri de gelsin
create or replace function public.ogretmen_siniflar(p_belirtec text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare oid_ uuid := public.ogretmen_kim(p_belirtec);
begin
  if oid_ is null then return jsonb_build_object('ok', false, 'hata', 'oturum'); end if;
  return jsonb_build_object('ok', true, 'ad', (select ad from ogretmen where id = oid_), 'siniflar', coalesce((
    select jsonb_agg(jsonb_build_object('id', s.id, 'ad', s.ad, 'kod', s.kod, 'olusturma', s.olusturma,
      'uyeler', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'ad', u.ad, 'katilma', u.riza_at, 'guncel', u.guncel, 'ozet', u.ozet) order by u.ad)
                          from sinif_uye u where u.sinif_id = s.id), '[]'::jsonb),
      'odevler', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'baslik', d.baslik, 'beceriler', d.beceriler, 'hedef', d.hedef, 'son', d.son, 'olusturma', d.olusturma) order by d.olusturma desc)
                          from sinif_odev d where d.sinif_id = s.id), '[]'::jsonb)) order by s.olusturma)
    from sinif s where s.ogretmen_id = oid_), '[]'::jsonb));
end $$;

-- Uygulama: üyelikler + her sınıfın süresi geçmemiş ödevleri (son tarihten 3 gün sonrasına kadar, en çok 10)
create or replace function public.sinif_uyeliklerim(p_cihaz text, p_gizli text) returns jsonb
language sql stable security definer set search_path = public, extensions as $$
  select jsonb_build_object('ok', true, 'uyelikler', coalesce(jsonb_agg(jsonb_build_object('sinif', s.id, 'sinif_ad', s.ad, 'ogretmen', o.ad,
    'odevler', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'baslik', d.baslik, 'beceriler', d.beceriler, 'hedef', d.hedef, 'son', d.son, 'olusturma', d.olusturma) order by d.olusturma desc)
      from (select * from sinif_odev d where d.sinif_id = s.id and (d.son is null or d.son >= current_date - 3) order by d.olusturma desc limit 10) d), '[]'::jsonb))), '[]'::jsonb))
  from sinif_uye u join sinif s on s.id = u.sinif_id join ogretmen o on o.id = s.ogretmen_id
  where u.cihaz = coalesce(p_cihaz, '') and u.gizli_ozet = encode(extensions.digest(coalesce(p_gizli, ''), 'sha256'), 'hex') $$;

revoke all on function public.odev_ver(text, uuid, text, text[], int, date) from public;
grant execute on function public.odev_ver(text, uuid, text, text[], int, date) to anon, authenticated;
