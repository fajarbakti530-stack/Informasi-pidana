-- INFORMASI PIDANA | Supabase schema and access control
create extension if not exists pgcrypto;

create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null default '',
 role text not null default 'author' check (role in ('admin','editor_in_chief','section_editor','author')),
 assigned_field text,
 created_at timestamptz not null default now()
);

create table if not exists public.articles (
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null references auth.users(id) on delete cascade,
 title text not null,
 author_name text not null,
 author_nim text,
 author_email text,
 field text not null,
 status text not null default 'Masuk' check (status in ('Masuk','Seleksi Awal','Revisi','Diterima','Ditolak','Terbit')),
 abstract text,
 keywords text,
 editorial_notes text,
 manuscript_url text,
 received_date date default current_date,
 published_date date,
 updated_at timestamptz not null default now(),
 created_at timestamptz not null default now()
);

create index if not exists articles_author_id_idx on public.articles(author_id);
create index if not exists articles_field_idx on public.articles(field);
create index if not exists articles_status_idx on public.articles(status);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into public.profiles(id,full_name,role)
 values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''),'author');
 return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.current_role()
returns text language sql stable security definer set search_path=public as $$
 select role from public.profiles where id=auth.uid()
$$;

create or replace function public.current_field()
returns text language sql stable security definer set search_path=public as $$
 select assigned_field from public.profiles where id=auth.uid()
$$;

alter table public.profiles enable row level security;
alter table public.articles enable row level security;

drop policy if exists "profile self read" on public.profiles;
create policy "profile self read" on public.profiles for select to authenticated
using (id=auth.uid() or public.current_role() in ('admin','editor_in_chief'));

drop policy if exists "admin manage profiles" on public.profiles;
create policy "admin manage profiles" on public.profiles for update to authenticated
using (public.current_role()='admin') with check (public.current_role()='admin');

drop policy if exists "read articles by role" on public.articles;
create policy "read articles by role" on public.articles for select to authenticated using (
 public.current_role() in ('admin','editor_in_chief') or
 (public.current_role()='section_editor' and field=public.current_field()) or
 author_id=auth.uid()
);

drop policy if exists "author and staff insert" on public.articles;
create policy "author and staff insert" on public.articles for insert to authenticated with check (
 author_id=auth.uid() and
 public.current_role() in ('admin','editor_in_chief','section_editor','author') and
 (public.current_role()<>'section_editor' or field=public.current_field())
);

drop policy if exists "staff update articles" on public.articles;
create policy "staff update articles" on public.articles for update to authenticated
using (
 public.current_role() in ('admin','editor_in_chief') or
 (public.current_role()='section_editor' and field=public.current_field()) or
 (author_id=auth.uid() and status in ('Masuk','Revisi'))
)
with check (
 public.current_role() in ('admin','editor_in_chief') or
 (public.current_role()='section_editor' and field=public.current_field()) or
 (author_id=auth.uid() and status in ('Masuk','Revisi'))
);

drop policy if exists "staff delete articles" on public.articles;
create policy "staff delete articles" on public.articles for delete to authenticated using (
 public.current_role() in ('admin','editor_in_chief') or
 (public.current_role()='section_editor' and field=public.current_field())
);

drop policy if exists "public read published" on public.articles;
create policy "public read published" on public.articles for select to anon using (status='Terbit');

create or replace function public.protect_author_edits()
returns trigger language plpgsql security invoker set search_path=public as $$
begin
 if auth.uid() = old.author_id and public.current_role() = 'author' then
  if new.author_id is distinct from old.author_id
   or new.field is distinct from old.field
   or new.status is distinct from old.status
   or new.editorial_notes is distinct from old.editorial_notes
   or new.published_date is distinct from old.published_date then
   raise exception 'Penulis tidak dapat mengubah bidang atau keputusan editorial.';
  end if;
 end if;
 return new;
end;
$$;

drop trigger if exists protect_author_edits_trigger on public.articles;
create trigger protect_author_edits_trigger before update on public.articles
for each row execute function public.protect_author_edits();

-- Anonymous users can read publication columns only.
revoke select on public.articles from anon;
grant select (id,title,author_name,field,abstract,keywords,received_date,published_date,updated_at)
on public.articles to anon;

insert into storage.buckets(id,name,public)
values('manuscripts','manuscripts',false)
on conflict(id) do nothing;

drop policy if exists "users upload own manuscripts" on storage.objects;
create policy "users upload own manuscripts" on storage.objects for insert to authenticated
with check (
 bucket_id='manuscripts' and
 (storage.foldername(name))[1]=auth.uid()::text
);

drop policy if exists "users read own or editors read all manuscripts" on storage.objects;
create policy "users read own or editors read all manuscripts" on storage.objects for select to authenticated
using (
 bucket_id='manuscripts' and (
  (storage.foldername(name))[1]=auth.uid()::text or
  public.current_role() in ('admin','editor_in_chief')
 )
);

-- After creating the first user in Authentication > Users, promote that UUID:
-- update public.profiles set role='admin',
-- full_name='Administrator INFORMASI PIDANA'
-- where id='UUID_DARI_AUTH_USERS';
--
-- Assign a section editor:
-- update public.profiles set role='section_editor',
-- assigned_field='Hukum Pidana Materiil'
-- where id='UUID';
