-- Run this in Supabase SQL Editor AFTER creating the storage bucket
-- First, create a bucket called 'screenshots' in Storage settings (set it to public)

-- Storage policies for the screenshots bucket
create policy "Authenticated users can upload"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'screenshots');

create policy "Authenticated users can delete"
  on storage.objects for delete to authenticated
  using (bucket_id = 'screenshots');

create policy "Public read access"
  on storage.objects for select to public
  using (bucket_id = 'screenshots');
