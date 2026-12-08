-- Lig üretime hazırlık (08.12.2026). test_lig.sql'deki tanımların yerine geçer.
-- 1) 20'şer kişilik haftalık gruplar: herkes kendi grubunu görür (önceden herkes tek liste, ilk 50 kişi).
-- 2) Rumuz havuzu: «Sıfat Hayvan» ya da «Sıfat Hayvan NN» (10–99). 384 → ~35 000 rumuz.
alter table public.test_lig add column if not exists grup int not null default 0;
create index if not exists test_lig_hafta_grup on public.test_lig (hafta, grup);

create or replace function public.test_lig_rumuz_gecerli(p text)
 returns boolean language sql immutable set search_path to 'public'
as $$
  select p is not null and array_length(string_to_array(p, ' '), 1) in (2, 3)
    and split_part(p, ' ', 1) = any (array['Hızlı','Parlak','Cesur','Neşeli','Meraklı','Çevik','Sakin','Şanslı','Güçlü','Uçan','Minik','Kocaman','Gizemli','Altın','Gümüş','Mavi','Mor','Turuncu','Yeşil','Pembe','Kahraman','Bilge','Yıldız','Şimşek'])
    and split_part(p, ' ', 2) = any (array['Kaplan','Aslan','Panda','Tilki','Baykuş','Penguen','Yunus','Kartal','Fil','Zürafa','Koala','Kirpi','Tavşan','Ahtapot','Kelebek','Kaplumbağa'])
    and (array_length(string_to_array(p, ' '), 1) = 2 or split_part(p, ' ', 3) ~ '^[1-9][0-9]$');
$$;
revoke all on function public.test_lig_rumuz_gecerli(text) from public, anon, authenticated;

create or replace function public.test_lig_liste(p_hafta date, p_cihaz text)
 returns jsonb language sql stable security definer set search_path to 'public'
as $$
  with g as (select grup from public.test_lig where cihaz = p_cihaz and hafta = p_hafta)
  select coalesce(jsonb_agg(jsonb_build_object('ad', ad, 'xp', xp, 'ben', cihaz = p_cihaz) order by xp desc, guncel), '[]'::jsonb)
  from (select t.ad, t.xp, t.cihaz, t.guncel from public.test_lig t, g where t.hafta = p_hafta and t.grup = g.grup order by t.xp desc, t.guncel limit 30) s;
$$;
revoke all on function public.test_lig_liste(date, text) from public, anon, authenticated;

create or replace function public.test_lig_kaydet(p_cihaz text, p_gizli text, p_ad text, p_hafta date, p_xp int)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare
  ozet text; h date; bugun date := (now() at time zone 'Europe/Istanbul')::date;
  mevcut public.test_lig; yeni_grup int; var_mi boolean;
begin
  if p_cihaz !~ '^[A-Za-z0-9_-]{16,32}$' or p_gizli !~ '^[A-Za-z0-9_-]{24,48}$' then return jsonb_build_object('ok', false, 'hata', 'kimlik'); end if;
  if not public.test_lig_rumuz_gecerli(p_ad) then return jsonb_build_object('ok', false, 'hata', 'ad'); end if;
  h := bugun - ((extract(isodow from bugun)::int) - 1);
  if p_hafta is null or extract(isodow from p_hafta) <> 1 or abs(p_hafta - h) > 1 then return jsonb_build_object('ok', false, 'hata', 'hafta'); end if;
  if p_xp is null or p_xp < 0 or p_xp > 10000 then return jsonb_build_object('ok', false, 'hata', 'xp'); end if;
  if not public.ag_hak('test_lig', 600) then return jsonb_build_object('ok', false, 'hata', 'sinir'); end if;
  ozet := encode(extensions.digest(p_gizli, 'sha256'), 'hex');
  select * into mevcut from public.test_lig where cihaz = p_cihaz for update;
  var_mi := found;  -- FOUND sonraki select count(*) ile değişir; önce sakla
  if var_mi and mevcut.gizli <> ozet then return jsonb_build_object('ok', false, 'hata', 'kimlik'); end if;
  -- Haftanın ilk kaydında grup verilir: gruplar sırayla 20'şer kişi dolar
  if not var_mi or mevcut.hafta <> p_hafta then
    perform pg_advisory_xact_lock(hashtext('test_lig_grup_' || p_hafta::text));
    select count(*) / 20 into yeni_grup from public.test_lig where hafta = p_hafta;
  else
    yeni_grup := mevcut.grup;
  end if;
  begin
    if var_mi then
      update public.test_lig set ad = p_ad, hafta = p_hafta, xp = p_xp, grup = yeni_grup, guncel = now() where cihaz = p_cihaz;
    else
      insert into public.test_lig (cihaz, gizli, ad, hafta, xp, grup) values (p_cihaz, ozet, p_ad, p_hafta, p_xp, yeni_grup);
    end if;
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'hata', 'alinmis');
  end;
  return jsonb_build_object('ok', true, 'liste', public.test_lig_liste(p_hafta, p_cihaz));
end $$;
revoke all on function public.test_lig_kaydet(text, text, text, date, int) from public;
grant execute on function public.test_lig_kaydet(text, text, text, date, int) to anon, authenticated;
