create or replace function public.catalogo_editar(cambios jsonb) returns void
language plpgsql security invoker set search_path = ''
as $$
declare change jsonb; current_value jsonb; expected_value jsonb;
begin
  if not (select repuestos.puede_editar_catalogo()) then
    raise exception 'Solo administradores y supervisores pueden editar el catálogo.' using errcode='42501';
  end if;
  if jsonb_typeof(cambios) is distinct from 'array' or jsonb_array_length(cambios) > 1000 then
    raise exception 'El lote de cambios es inválido.' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(230113, 2);
  for change in select value from jsonb_array_elements(cambios) loop
    select valor into current_value from repuestos.cambios_catalogo
    where tipo = change ->> 'tipo' and clave = change ->> 'clave' for update;
    expected_value := nullif(change -> 'expected', 'null'::jsonb);
    if current_value is distinct from expected_value then
      -- Conflicto de versión de Catálogo: HTTP 409 evita el reintento automático de PostgREST para SQLSTATE 40001.
      raise sqlstate 'PT409'
        using message = 'Otro usuario modificó esta referencia o marcador. Actualiza la vista y revisa tus cambios.';
    end if;
    insert into repuestos.cambios_catalogo (tipo,clave,valor)
    values (change ->> 'tipo', change ->> 'clave', change -> 'valor')
    on conflict (tipo,clave) do update set valor=excluded.valor;
  end loop;
end
$$;
revoke all on function public.catalogo_editar(jsonb) from public, anon;
grant execute on function public.catalogo_editar(jsonb) to authenticated;
