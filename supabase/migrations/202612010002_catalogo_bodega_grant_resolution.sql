begin;

-- Resuelve el rol efectivo del Catálogo. Bodega puede provenir del perfil
-- principal o de la concesión independiente de Pedidos, sin cambiar perfiles.
create or replace function repuestos.rol_catalogo() returns text
language sql stable security definer set search_path = ''
as $$
  select case
    when lower(p.role) in ('administrador', 'supervisor') then lower(p.role)
    when lower(p.role) = 'bodega' then 'bodega'
    when exists (
      select 1
      from repuestos.accesos_pedidos a
      where a.user_id = p.id
        and a.active
        and a.role = 'bodega'
    ) then 'bodega'
    else lower(p.role)
  end
  from public.profiles p
  where p.id = auth.uid()
    and p.active
$$;
revoke all on function repuestos.rol_catalogo() from public, anon;
grant execute on function repuestos.rol_catalogo() to authenticated;

commit;
