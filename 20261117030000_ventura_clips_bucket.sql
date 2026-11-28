-- Bucket público para os clipes verticais gerados pela automação social
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ventura-clips', 'ventura-clips', true, 104857600, array['video/mp4'])
on conflict (id) do update set public = true;

drop policy if exists "ventura_clips_public_read" on storage.objects;
create policy "ventura_clips_public_read"
  on storage.objects for select
  using (bucket_id = 'ventura-clips');

drop policy if exists "ventura_clips_insert" on storage.objects;
create policy "ventura_clips_insert"
  on storage.objects for insert
  with check (bucket_id = 'ventura-clips');

drop policy if exists "ventura_clips_update" on storage.objects;
create policy "ventura_clips_update"
  on storage.objects for update
  using (bucket_id = 'ventura-clips')
  with check (bucket_id = 'ventura-clips');
