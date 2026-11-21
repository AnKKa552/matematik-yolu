-- Test ligi (22.11.2026)
-- Play kapalı testine katılanlar birbirini görüp yarışsın diye. Yalnız Play'den kurulan uygulama katılır
-- (web'den açan kimse listeye girmez ve listeyi görmez). Katılım otomatik; veli Veli alanından kapatabilir.
-- Çocuk ligde gerçek adıyla DEĞİL, hazır listeden seçtiği rumuzla görünür («Hızlı Kaplan»; 24 sıfat × 16 hayvan).
-- Sunucu yalnız listedeki rumuzları kabul eder (serbest metin yok) ve aynı rumuzu iki cihaza vermez.
-- Saklanan: rastgele cihaz numarası, gizli anahtarın özeti, rumuz, hafta, haftalık XP.
-- Silme parçası test_lig_silme.sql dosyasında.

create table if not exists public.test_lig (
  cihaz text primary key,
  gizli text not null,                 -- sha256(gizli) onaltılık
  ad text not null,                    -- rumuz: «Sıfat Hayvan», yalnız aşağıdaki listelerden
  hafta date not null,
  xp int not null default 0,
  guncel timestamptz not null default now()
);
create index if not exists test_lig_hafta_idx on public.test_lig (hafta, xp desc);
create unique index if not exists test_lig_rumuz_tekil on public.test_lig (ad);

create or replace function public.test_lig_rumuz_gecerli(p text)
 returns boolean language sql immutable set search_path to 'public'
as $$
  select p is not null and array_length(string_to_array(p, ' '), 1) = 2
    and split_part(p, ' ', 1) = any (array['Hızlı','Parlak','Cesur','Neşeli','Meraklı','Çevik','Sakin','Şanslı','Güçlü','Uçan','Minik','Kocaman','Gizemli','Altın','Gümüş','Mavi','Mor','Turuncu','Yeşil','Pembe','Kahraman','Bilge','Yıldız','Şimşek'])
    and split_part(p, ' ', 2) = any (array['Kaplan','Aslan','Panda','Tilki','Baykuş','Penguen','Yunus','Kartal','Fil','Zürafa','Koala','Kirpi','Tavşan','Ahtapot','Kelebek','Kaplumbağa']);
$$;
revoke all on function public.test_lig_rumuz_gecerli(text) from public, anon, authenticated;
alter table public.test_lig enable row level security;
revoke all on public.test_lig from anon, authenticated;

create or replace function public.test_lig_liste(p_hafta date, p_cihaz text)
 returns jsonb language sql stable security definer set search_path to 'public'
as $$
  select coalesce(jsonb_agg(jsonb_build_object('ad', ad, 'xp', xp, 'ben', cihaz = p_cihaz) order by xp desc, guncel), '[]'::jsonb)
  from (select ad, xp, cihaz, guncel from public.test_lig where hafta = p_hafta order by xp desc, guncel limit 50) s;
$$;
revoke all on function public.test_lig_liste(date, text) from public, anon, authenticated;

create or replace function public.test_lig_kaydet(p_cihaz text, p_gizli text, p_ad text, p_hafta date, p_xp int)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare
  ozet text; h date; bugun date := (now() at time zone 'Europe/Istanbul')::date;
  mevcut public.test_lig;
begin
  if p_cihaz !~ '^[A-Za-z0-9_-]{16,32}$' or p_gizli !~ '^[A-Za-z0-9_-]{24,48}$' then return jsonb_build_object('ok', false, 'hata', 'kimlik'); end if;
  if not public.test_lig_rumuz_gecerli(p_ad) then return jsonb_build_object('ok', false, 'hata', 'ad'); end if;
  -- Hafta pazartesi olmalı ve bugünün haftası olmalı (cihaz saati bir gün oynayabilir)
  h := bugun - ((extract(isodow from bugun)::int) - 1);
  if p_hafta is null or extract(isodow from p_hafta) <> 1 or abs(p_hafta - h) > 1 then return jsonb_build_object('ok', false, 'hata', 'hafta'); end if;
  if p_xp is null or p_xp < 0 or p_xp > 10000 then return jsonb_build_object('ok', false, 'hata', 'xp'); end if;
  if not public.ag_hak('test_lig', 600) then return jsonb_build_object('ok', false, 'hata', 'sinir'); end if;
  ozet := encode(extensions.digest(p_gizli, 'sha256'), 'hex');
  select * into mevcut from public.test_lig where cihaz = p_cihaz for update;
  if found and mevcut.gizli <> ozet then return jsonb_build_object('ok', false, 'hata', 'kimlik'); end if;
  begin
    if found then
      update public.test_lig set ad = p_ad, hafta = p_hafta, xp = p_xp, guncel = now() where cihaz = p_cihaz;
    else
      insert into public.test_lig (cihaz, gizli, ad, hafta, xp) values (p_cihaz, ozet, p_ad, p_hafta, p_xp);
    end if;
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'hata', 'alinmis');
  end;
  return jsonb_build_object('ok', true, 'liste', public.test_lig_liste(p_hafta, p_cihaz));
end $$;
revoke all on function public.test_lig_kaydet(text, text, text, date, int) from public;
grant execute on function public.test_lig_kaydet(text, text, text, date, int) to anon, authenticated;
