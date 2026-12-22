-- Permite al Coordinador consultar informes y sus fotos solo en sedes
-- asignadas explícitamente con assignment_role = 'Coordinador'.
-- No concede permisos de escritura ni acceso a otras sedes.

drop policy if exists "coordinators read assigned inspection reports"
  on public.inspection_records;
create policy "coordinators read assigned inspection reports"
  on public.inspection_records
  for select
  to authenticated
  using (
    public.current_app_role() = 'Coordinador'
    and exists (
      select 1
      from public.site_assignments sa
      where sa.site_id = inspection_records.site_id
        and sa.user_id = (select auth.uid())
        and sa.assignment_role = 'Coordinador'
    )
  );

drop policy if exists "coordinators read assigned inspection photos"
  on storage.objects;
create policy "coordinators read assigned inspection photos"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'site-inspections'
    and public.current_app_role() = 'Coordinador'
    and exists (
      select 1
      from public.inspection_records r
      join public.site_assignments sa
        on sa.site_id = r.site_id
       and sa.user_id = (select auth.uid())
       and sa.assignment_role = 'Coordinador'
      where r.photos @> jsonb_build_array(jsonb_build_object('path', storage.objects.name))
    )
  );

grant select on public.inspection_records to authenticated;

