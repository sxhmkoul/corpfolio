-- Uploaded project images and captured screenshots.
-- Public-read: anyone with an image's address can load it, as on any website.
-- No storage policies are added, so browsers can't list, upload, overwrite or delete;
-- only the server, with the secret key, writes to this bucket.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;
