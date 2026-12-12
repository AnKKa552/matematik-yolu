-- Ödev ayrıntısı (12.12.2026, proje sahibinin kararı): özet "oa" alanında ödevde konu konu sonuç, süre, yanılgılar ve
-- çözümü görülen birkaç sorunun metni (uygulamanın ürettiği soru; çocuğun cevabı değil). Onay metni sinif-v2.
-- sinif-v1 ile katılan üyenin özetinden "oa" sunucuda atılır; veli Veli alanından onayı güncelleyince gelir.
create or replace function public.sinif_ozet_gonder(p_cihaz text, p_gizli text, p_ozet jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  if coalesce(p_cihaz, '') !~ '^[A-Za-z0-9_-]{16,40}$' then return jsonb_build_object('ok', false, 'hata', 'cihaz'); end if;
  if jsonb_typeof(p_ozet) is distinct from 'object' or octet_length(p_ozet::text) > 14000 then return jsonb_build_object('ok', false, 'hata', 'bicim'); end if;
  if not public.ag_hak('sinif_ozet', 2000) then return jsonb_build_object('ok', false, 'hata', 'sinir'); end if;
  update sinif_uye set ozet = case when riza = 'sinif-v1' then p_ozet - 'oa' else p_ozet end, guncel = now()
    where cihaz = p_cihaz and gizli_ozet = encode(extensions.digest(coalesce(p_gizli, ''), 'sha256'), 'hex');
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'n', n);
end $$;

create or replace function public.sinif_riza_guncelle(p_cihaz text, p_gizli text, p_riza text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  if coalesce(p_riza, '') !~ '^sinif-v[0-9]{1,3}$' then return jsonb_build_object('ok', false, 'hata', 'riza'); end if;
  update sinif_uye set riza = p_riza, riza_at = now()
    where cihaz = coalesce(p_cihaz, '') and gizli_ozet = encode(extensions.digest(coalesce(p_gizli, ''), 'sha256'), 'hex');
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'n', n);
end $$;

create or replace function public.sinif_uyeliklerim(p_cihaz text, p_gizli text) returns jsonb
language sql stable security definer set search_path = public, extensions as $$
  select jsonb_build_object('ok', true, 'uyelikler', coalesce(jsonb_agg(jsonb_build_object('sinif', s.id, 'sinif_ad', s.ad, 'ogretmen', o.ad, 'riza', u.riza,
    'odevler', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'baslik', d.baslik, 'beceriler', d.beceriler, 'hedef', d.hedef, 'son', d.son, 'olusturma', d.olusturma) order by d.olusturma desc)
      from (select * from sinif_odev d where d.sinif_id = s.id and (d.son is null or d.son >= current_date - 3) order by d.olusturma desc limit 10) d), '[]'::jsonb))), '[]'::jsonb))
  from sinif_uye u join sinif s on s.id = u.sinif_id join ogretmen o on o.id = s.ogretmen_id
  where u.cihaz = coalesce(p_cihaz, '') and u.gizli_ozet = encode(extensions.digest(coalesce(p_gizli, ''), 'sha256'), 'hex') $$;

revoke all on function public.sinif_riza_guncelle(text, text, text) from public;
grant execute on function public.sinif_riza_guncelle(text, text, text) to anon, authenticated;
