create policy "Users can read own expense bills"
on storage.objects for select to authenticated
using (bucket_id = 'expense-bills' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users can upload own expense bills"
on storage.objects for insert to authenticated
with check (bucket_id = 'expense-bills' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users can update own expense bills"
on storage.objects for update to authenticated
using (bucket_id = 'expense-bills' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users can delete own expense bills"
on storage.objects for delete to authenticated
using (bucket_id = 'expense-bills' and (storage.foldername(name))[1] = auth.uid()::text);