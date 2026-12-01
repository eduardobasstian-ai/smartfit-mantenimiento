begin;

create or replace function repuestos.puede_editar_catalogo() returns boolean
language sql stable security invoker set search_path = ''
as $$ select coalesce(repuestos.rol_catalogo() in ('administrador', 'supervisor', 'bodega'), false) $$;
revoke all on function repuestos.puede_editar_catalogo() from public, anon;
grant execute on function repuestos.puede_editar_catalogo() to authenticated;

alter policy "Lectura de cambios del catálogo" on repuestos.cambios_catalogo
using ((select repuestos.rol_catalogo()) in ('administrador', 'supervisor', 'bodega'));
alter policy inventario_read on repuestos.inventario
using ((select repuestos.rol_catalogo()) in ('administrador', 'supervisor', 'bodega'));
alter policy inventario_vinculos_read on repuestos.inventario_vinculos
using ((select repuestos.rol_catalogo()) in ('administrador', 'supervisor', 'bodega'));
alter policy "Lectura de fotos compartidas del catálogo" on storage.objects
using (bucket_id = 'catalogo-fotos-compartidas'
  and (select repuestos.rol_catalogo()) in ('administrador', 'supervisor', 'bodega'));

create or replace function public.catalogo_pedidos_contexto() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  actor_role text;
  all_sites boolean;
  allowed_sites jsonb;
  allowed_technicians jsonb;
begin
  select lower(p.role) into actor_role
  from public.profiles p
  where p.id = actor and p.active;

  if actor_role is null then
    raise exception 'Sesión no autorizada.' using errcode = '42501';
  end if;

  if actor_role not in ('administrador', 'supervisor', 'bodega') then
    select a.role into actor_role
    from repuestos.accesos_pedidos a
    where a.user_id = actor and a.active;
  end if;

  if actor_role is null or actor_role not in ('administrador', 'supervisor', 'bodega') then
    raise exception 'Perfil no autorizado para Pedidos.' using errcode = '42501';
  end if;

  all_sites := actor_role in ('administrador', 'bodega');

  with permitted as (
    select s.id, s.name
    from public.sites s
    where s.active
      and (
        all_sites
        or exists (
          select 1
          from public.site_assignments a
          where a.user_id = actor
            and a.site_id = s.id
            and a.assignment_role = 'Supervisor'
        )
      )
  )
  select coalesce(
    jsonb_agg(jsonb_build_object('id', id, 'name', name) order by name, id),
    '[]'::jsonb
  ) into allowed_sites
  from permitted;

  with permitted as (
    select p.id, p.full_name,
      coalesce((
        select jsonb_agg(distinct a.site_id)
        from public.site_assignments a
        where a.user_id = p.id
          and a.assignment_role = 'Técnico'
          and exists (
            select 1
            from jsonb_array_elements(allowed_sites) s
            where s ->> 'id' = a.site_id::text
          )
      ), '[]'::jsonb) as site_ids
    from public.profiles p
    where p.active and p.role = 'Técnico'
      and (
        all_sites
        or exists (
          select 1
          from public.site_assignments a
          where a.user_id = p.id
            and a.assignment_role = 'Técnico'
            and exists (
              select 1
              from jsonb_array_elements(allowed_sites) s
              where s ->> 'id' = a.site_id::text
            )
        )
      )
  )
  select coalesce(
    jsonb_agg(jsonb_build_object('id', id, 'name', full_name, 'siteIds', site_ids) order by full_name, id),
    '[]'::jsonb
  ) into allowed_technicians
  from permitted;

  return jsonb_build_object(
    'role', actor_role,
    'allSites', all_sites,
    'sites', allowed_sites,
    'technicians', allowed_technicians,
    'canExport', actor_role in ('administrador', 'supervisor', 'bodega'),
    'canEdit', false
  );
end;
$$;

revoke all on function public.catalogo_pedidos_contexto() from public, anon;
grant execute on function public.catalogo_pedidos_contexto() to authenticated;

commit;
