create table if not exists public.market_state (
  id integer primary key check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- لا نفتح صلاحيات الكتابة للعامة؛ عمليات القراءة والكتابة تمر عبر API خادم Vercel.
alter table public.market_state enable row level security;
revoke all on table public.market_state from anon, authenticated;
