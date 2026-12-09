create table public.destination_wishlist (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.workspaces(id) on delete cascade,
 name text not null check (char_length(btrim(name)) between 1 and 160),
 country text not null check (char_length(btrim(country)) between 1 and 100),
 target_date date,
 occasion text check (char_length(occasion)<=160),
 status text not null default 'wish' check (status in ('wish','research','saving','planning','visited')),
 priority text not null default 'normal' check (priority in ('normal','high','low')),
 budget_brl numeric(14,2) check (budget_brl>=0),
 notes text check (char_length(notes)<=4000),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index destination_wishlist_workspace_idx on public.destination_wishlist(workspace_id);
create trigger destination_wishlist_updated before update on public.destination_wishlist for each row execute function private.set_updated_at();
alter table public.destination_wishlist enable row level security;
alter table public.destination_wishlist force row level security;
revoke all on public.destination_wishlist from public, anon, authenticated;
grant select, insert, delete on public.destination_wishlist to authenticated;
grant update(name,country,target_date,occasion,status,priority,budget_brl,notes) on public.destination_wishlist to authenticated;
create policy destination_select on public.destination_wishlist for select to authenticated using ((select private.has_workspace_role(workspace_id)));
create policy destination_insert on public.destination_wishlist for insert to authenticated with check ((select private.has_workspace_role(workspace_id)));
create policy destination_update on public.destination_wishlist for update to authenticated using ((select private.has_workspace_role(workspace_id))) with check ((select private.has_workspace_role(workspace_id)));
create policy destination_delete on public.destination_wishlist for delete to authenticated using ((select private.has_workspace_role(workspace_id)));
