import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async request => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Método no permitido." }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!url || !anon || !serviceRole || !token) return json({ error: "Sesión o configuración inválida." }, 401);

  const admin = createClient(url, serviceRole, { auth: { persistSession: false, autoRefreshToken: false } });
  const authClient = createClient(url, anon, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  const actorId = authData?.user?.id;
  if (authError || !actorId) return json({ error: "La sesión expiró. Inicia sesión nuevamente." }, 401);

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("id,role,active")
    .eq("id", actorId)
    .maybeSingle();
  if (profileError || !profile?.active || profile.role !== "Administrador") {
    return json({ error: "Solo un administrador activo puede cerrar todas las sesiones." }, 403);
  }

  const { data: revokedSessions, error: revokeError } = await admin.rpc("admin_revoke_all_auth_sessions");
  if (revokeError) return json({ error: "No se pudieron cerrar las sesiones. Inténtalo nuevamente." }, 500);

  const { error: auditError } = await admin.from("audit_log").insert({
    actor_id: actorId,
    action: "all_user_sessions_revoked",
    entity_type: "auth_sessions",
    entity_id: "all",
    details: { revoked_sessions: Number(revokedSessions) || 0 },
  });
  return json({ ok: true, revokedSessions: Number(revokedSessions) || 0, auditLogged: !auditError });
});

