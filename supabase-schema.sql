-- Run this in your Supabase SQL Editor to set up the database schema

-- Tags table
create table tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz default now()
);

-- Images table
create table images (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  file_hash text unique,
  original_filename text,
  created_at timestamptz default now()
);

-- Junction table for image-tag relationships
create table image_tags (
  image_id uuid references images(id) on delete cascade,
  tag_id uuid references tags(id) on delete cascade,
  primary key (image_id, tag_id)
);

-- Index for faster untagged image queries
create index idx_images_created_at on images(created_at desc);
create index idx_image_tags_image_id on image_tags(image_id);
create index idx_image_tags_tag_id on image_tags(tag_id);

-- Row Level Security policies
alter table images enable row level security;
alter table tags enable row level security;
alter table image_tags enable row level security;

-- Only authenticated users can access data
create policy "Authenticated users can read images"
  on images for select to authenticated using (true);

create policy "Authenticated users can insert images"
  on images for insert to authenticated with check (true);

create policy "Authenticated users can delete images"
  on images for delete to authenticated using (true);

create policy "Authenticated users can read tags"
  on tags for select to authenticated using (true);

create policy "Authenticated users can insert tags"
  on tags for insert to authenticated with check (true);

create policy "Authenticated users can delete tags"
  on tags for delete to authenticated using (true);

create policy "Authenticated users can read image_tags"
  on image_tags for select to authenticated using (true);

create policy "Authenticated users can insert image_tags"
  on image_tags for insert to authenticated with check (true);

create policy "Authenticated users can delete image_tags"
  on image_tags for delete to authenticated using (true);

-- Function to check if any user exists (for signup lock)
create or replace function get_user_count()
returns integer
language sql
security definer
as $$
  select count(*)::integer from auth.users;
$$;
