-- ============================================================
-- PROMPT CREATOR MVP — Supabase Schema
-- Run this in the Supabase SQL Editor
-- ============================================================

-- Enable UUID generation
create extension if not exists "uuid-ossp";

-- ============================================================
-- 1. PROFILES (extends Supabase Auth users)
-- ============================================================
create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  display_name  text,
  avatar_url    text,
  plan          text default 'free' check (plan in ('free', 'pro', 'team')),
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email));
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- 2. CHARACTERS (Consistency Hub)
-- ============================================================
create table public.characters (
  id               uuid primary key default uuid_generate_v4(),
  user_id          uuid not null references public.profiles(id) on delete cascade,
  name             text not null,
  description      text,

  -- Physical attributes (structured JSON for flexible schema)
  physical_traits  jsonb default '{}'::jsonb,
  -- Example: { "age": "30s", "hair": "dark brown, wavy", "eyes": "green",
  --            "build": "athletic", "skin": "olive", "height": "tall",
  --            "distinguishing_features": "scar on left eyebrow" }

  -- Color palette (array of hex codes)
  color_palette    text[] default '{}',

  -- Reference images stored in Supabase Storage
  reference_images jsonb default '[]'::jsonb,
  -- Example: [{ "url": "https://...supabase.co/storage/v1/...", "label": "front view" }]

  -- Default expression and action
  default_emotion  text default 'neutral',
  default_action   text default 'standing',

  -- Prompt template fragments (pre-built for consistency)
  prompt_seed      text,  -- The base description that never changes

  is_archived      boolean default false,
  created_at       timestamptz default now(),
  updated_at       timestamptz default now()
);

create index idx_characters_user on public.characters(user_id);

-- ============================================================
-- 3. PROMPT_HISTORY (Version Control "Git-style")
-- ============================================================
create type public.target_model as enum (
  'midjourney_v6',
  'midjourney_v7',
  'flux_2',
  'stable_diffusion_xl',
  'stable_diffusion_3',
  'dall_e_3',
  'kling_3',
  'sora_2',
  'runway_gen4',
  'custom'
);

create type public.prompt_type as enum (
  'image',
  'video'
);

create table public.prompt_history (
  id                uuid primary key default uuid_generate_v4(),
  user_id           uuid not null references public.profiles(id) on delete cascade,

  -- Version control
  parent_id         uuid references public.prompt_history(id),
  version           integer not null default 1,
  branch_label      text default 'main',

  -- Intent & output
  prompt_type       public.prompt_type not null default 'image',
  user_intent       text not null,               -- Original natural language input
  target_model      public.target_model not null,
  generated_prompt  text not null,               -- Final translated prompt
  negative_prompt   text,                        -- For SD-based models

  -- Parameters snapshot (model-specific)
  parameters        jsonb default '{}'::jsonb,
  -- MJ example: { "ar": "16:9", "stylize": 750, "chaos": 20, "cref": "url", "cw": 100 }
  -- Kling example: { "duration": "5s", "camera_move": "push_in", "fps": 24 }

  -- Character reference (if used)
  character_id      uuid references public.characters(id) on delete set null,

  -- Realism validator scores
  density_score     integer check (density_score between 0 and 60),
  was_enhanced      boolean default false,
  enhancement_diff  text,                        -- What the validator added

  -- Video-specific cinematic blocks (for video prompts)
  cinematic_blocks  jsonb,
  -- Example: { "subject": "...", "camera_move": "arc_shot", "shot_type": "close_up",
  --            "lighting": "chiaroscuro", "mood": "tense", "environment": "foggy alley" }

  -- Metadata
  seed              text,
  tags              text[] default '{}',
  is_favorite       boolean default false,
  is_archived       boolean default false,
  created_at        timestamptz default now()
);

create index idx_prompt_history_user     on public.prompt_history(user_id);
create index idx_prompt_history_parent   on public.prompt_history(parent_id);
create index idx_prompt_history_model    on public.prompt_history(target_model);
create index idx_prompt_history_created  on public.prompt_history(created_at desc);
create index idx_prompt_history_char     on public.prompt_history(character_id);

-- ============================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ============================================================
alter table public.profiles enable row level security;
alter table public.characters enable row level security;
alter table public.prompt_history enable row level security;

-- Profiles: users can only read/write their own
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Characters: users can CRUD their own
create policy "Users can view own characters"
  on public.characters for select
  using (auth.uid() = user_id);

create policy "Users can insert own characters"
  on public.characters for insert
  with check (auth.uid() = user_id);

create policy "Users can update own characters"
  on public.characters for update
  using (auth.uid() = user_id);

create policy "Users can delete own characters"
  on public.characters for delete
  using (auth.uid() = user_id);

-- Prompt History: users can CRUD their own
create policy "Users can view own prompts"
  on public.prompt_history for select
  using (auth.uid() = user_id);

create policy "Users can insert own prompts"
  on public.prompt_history for insert
  with check (auth.uid() = user_id);

create policy "Users can update own prompts"
  on public.prompt_history for update
  using (auth.uid() = user_id);

create policy "Users can delete own prompts"
  on public.prompt_history for delete
  using (auth.uid() = user_id);

-- ============================================================
-- 5. STORAGE BUCKET (for reference images)
-- ============================================================
-- Run this separately or via Supabase Dashboard:
-- insert into storage.buckets (id, name, public)
-- values ('reference-images', 'reference-images', false);

-- Storage policies
-- create policy "Users can upload reference images"
--   on storage.objects for insert
--   with check (bucket_id = 'reference-images' and auth.uid()::text = (storage.foldername(name))[1]);

-- create policy "Users can view own reference images"
--   on storage.objects for select
--   using (bucket_id = 'reference-images' and auth.uid()::text = (storage.foldername(name))[1]);

-- create policy "Users can delete own reference images"
--   on storage.objects for delete
--   using (bucket_id = 'reference-images' and auth.uid()::text = (storage.foldername(name))[1]);

-- ============================================================
-- 6. HELPER FUNCTIONS
-- ============================================================

-- Get the next version number for a prompt chain
create or replace function public.next_prompt_version(p_parent_id uuid)
returns integer as $$
  select coalesce(max(version), 0) + 1
  from public.prompt_history
  where parent_id = p_parent_id or id = p_parent_id;
$$ language sql stable;

-- Get full version tree for a prompt
create or replace function public.get_prompt_tree(p_root_id uuid)
returns setof public.prompt_history as $$
  with recursive tree as (
    select * from public.prompt_history where id = p_root_id
    union all
    select ph.* from public.prompt_history ph
    inner join tree t on ph.parent_id = t.id
  )
  select * from tree order by version;
$$ language sql stable;
