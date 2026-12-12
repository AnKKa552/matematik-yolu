-- Öğretmen ödevi, bölüm 2 (silme içerir): ödevi kaldır + aylık temizlik (son tarihinden 6 ay geçen ya da 8 aylık ödevler)
create or replace function public.odev_kaldir(p_belirtec text, p_odev uuid) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare oid_ uuid := public.ogretmen_kim(p_belirtec);
begin
  if oid_ is null then return jsonb_build_object('ok', false, 'hata', 'oturum'); end if;
  delete from sinif_odev d using sinif s where d.id = p_odev and s.id = d.sinif_id and s.ogretmen_id = oid_;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.odev_kaldir(text, uuid) from public;
grant execute on function public.odev_kaldir(text, uuid) to anon, authenticated;

select cron.schedule('sinif-odev-temizle', '7 4 3 * *', $c$
  delete from public.sinif_odev where coalesce(son, olusturma::date) < current_date - 180 or olusturma < now() - interval '8 months';
$c$);
