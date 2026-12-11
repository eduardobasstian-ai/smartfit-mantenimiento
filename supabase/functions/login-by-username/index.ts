import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return jsonResponse({ error: "Solicitud no válida." }, 405);

  let username = "";
  let password = "";
  try {
    const body = await request.json();
    username = String(body?.username ?? "").trim().toLocaleLowerCase("es");
    password = String(body?.password ?? "");
  } catch {
    return jsonResponse({ error: "Usuario o contraseña incorrectos." }, 400);
  }
  if (!username || !password || username.length > 120 || password.length > 256) {
    return jsonResponse({ error: "Usuario o contraseña incorrectos." }, 400);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse({ error: "El acceso no está configurado en el servidor." }, 503);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: profile, error: profileError } = await adminClient
    .from("profiles")
    .select("id, legacy_id, full_name, username, role, active, password_change_required")
    .eq("username_normalized", username)
    .maybeSingle();

  if (profileError) {
    console.error("login_profile_lookup_failed", { code: profileError.code, message: profileError.message });
  }

  let authEmail = "invalid-login@invalid.invalid";
  if (!profileError && profile?.active) {
    const { data: authUser } = await adminClient.auth.admin.getUserById(profile.id);
    if (authUser?.user?.email) authEmail = authUser.user.email;
  }

  if (profile?.active && !profileError) {
    const { data: attemptState, error: attemptCheckError } = await adminClient
      .rpc("smartfit_login_attempt", { p_user_id: profile.id, p_action: "check" });
    if (attemptCheckError) {
      console.error("login_attempt_check_failed", { code: attemptCheckError.code });
      return jsonResponse({ error: "No se pudo validar el acceso. Intenta nuevamente." }, 503);
    }
    if (attemptState?.locked) {
      return jsonResponse({ error: "Cuenta bloqueada tras cinco intentos fallidos. Solicita al administrador una contraseña temporal nueva.", locked: true, attemptsRemaining: 0 }, 423);
    }
  }

  // Siempre se consulta Auth, incluso si el usuario no existe, para aprovechar
  // sus límites de intentos y responder con el mismo mensaje en ambos casos.
  const { data: authResult, error: authError } = await authClient.auth.signInWithPassword({
    email: authEmail,
    password,
  });
  if (profileError || !profile?.active || authError || !authResult.session) {
    let attemptsRemaining: number | undefined;
    if (!profileError && profile?.active) {
      const { data: attemptState, error: attemptError } = await adminClient
        .rpc("smartfit_login_attempt", { p_user_id: profile.id, p_action: "fail" });
      if (attemptError) {
        console.error("login_attempt_register_failed", { code: attemptError.code });
        return jsonResponse({ error: "No se pudo validar el acceso. Intenta nuevamente." }, 503);
      }
      attemptsRemaining = Number(attemptState?.remaining ?? 0);
      if (attemptState?.locked) {
        const { error: banError } = await adminClient.auth.admin.updateUserById(profile.id, { ban_duration: "876000h" });
        if (banError) {
          console.error("login_lock_auth_ban_failed", { code: banError.code, status: banError.status });
          return jsonResponse({ error: "La cuenta llegó al límite de intentos. Contacta al administrador para proteger el acceso.", locked: true, attemptsRemaining: 0 }, 423);
        }
        return jsonResponse({ error: "Cuenta bloqueada tras cinco intentos fallidos. Solicita al administrador una contraseña temporal nueva.", locked: true, attemptsRemaining: 0 }, 423);
      }
    }
    console.warn("login_rejected", {
      profileFound: Boolean(profile),
      profileActive: Boolean(profile?.active),
      authErrorCode: authError?.code || null,
      authErrorStatus: authError?.status || null,
    });
    const message = attemptsRemaining === undefined
      ? "Usuario o contraseña incorrectos, o cuenta inactiva."
      : `Usuario o contraseña incorrectos. Te quedan ${attemptsRemaining} ${attemptsRemaining === 1 ? "intento" : "intentos"}.`;
    return jsonResponse({ error: message, ...(attemptsRemaining === undefined ? {} : { attemptsRemaining }) }, 401);
  }

  const { error: resetError } = await adminClient.rpc("smartfit_login_attempt", { p_user_id: profile.id, p_action: "reset" });
  if (resetError) {
    console.error("login_attempt_reset_failed", { code: resetError.code });
    return jsonResponse({ error: "Acceso validado, pero no se pudo actualizar el estado de seguridad. Intenta nuevamente." }, 503);
  }

  const { data: assignments } = await adminClient
    .from("site_assignments")
    .select("site_id, assignment_role")
    .eq("user_id", profile.id);

  return jsonResponse({
    user: {
      id: profile.legacy_id || profile.id,
      authId: profile.id,
      name: profile.full_name,
      username: profile.username,
      role: profile.role,
      active: profile.active,
      mustChangePassword: profile.password_change_required === true,
      siteIds: (assignments || []).map((assignment) => assignment.site_id),
    },
    auth: {
      access_token: authResult.session.access_token,
      refresh_token: authResult.session.refresh_token,
      expires_at: authResult.session.expires_at,
      token_type: authResult.session.token_type,
    },
  });
});

