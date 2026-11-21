-- Test ligi silme parçası (22.11.2026). İçinde "delete" geçtiği için onayla çalıştırılır.
-- Veli Veli alanında ligi kapatınca ya da «Tüm verileri sıfırla» denince çocuğun satırı silinir.
-- 60 gün güncellenmeyen satırlar gece temizliğiyle silinir.

create or replace function public.test_lig_sil(p_cihaz text, p_gizli text)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $$
begin
  if p_cihaz !~ '^[A-Za-z0-9_-]{16,32}$' or p_gizli !~ '^[A-Za-z0-9_-]{24,48}$' then return jsonb_build_object('ok', false, 'hata', 'kimlik'); end if;
  if not public.ag_hak('test_lig_sil', 100) then return jsonb_build_object('ok', false, 'hata', 'sinir'); end if;
  delete from public.test_lig where cihaz = p_cihaz and gizli = encode(extensions.digest(p_gizli, 'sha256'), 'hex');
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.test_lig_sil(text, text) from public;
grant execute on function public.test_lig_sil(text, text) to anon, authenticated;

select cron.unschedule('test-lig-temizle') where exists (select 1 from cron.job where jobname = 'test-lig-temizle');
select cron.schedule('test-lig-temizle', '47 3 * * *', $$delete from public.test_lig where guncel < now() - interval '60 days'$$);
