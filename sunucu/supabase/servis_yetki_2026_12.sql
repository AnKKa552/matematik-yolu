-- 08.12.2026: service_role (yalnız sunucu fonksiyonlarının kullandığı rol) public tablolarda okuma/yazma yetkisini kaybetmişti.
-- Belirti: veli-eposta onay e-postasını gönderiyor ama kaydı yazamıyordu (supabase-js hatayı fırlatmıyor), bağlantı «geçerli değil» diyordu.
-- service_role istemciye hiç verilmez (anahtar yalnız Supabase sunucusunda); Supabase'in varsayılanı da budur.
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;
