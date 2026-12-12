const encoder = new TextEncoder();

/**
 * Produce a stable, non-reversible UUID for a normalized login name.
 * The server secret keeps usernames from being guessed from the attempts table.
 */
export async function loginAttemptId(username, secret) {
  const normalized = String(username ?? "").trim().toLocaleLowerCase("es");
  if (!normalized || !secret) throw new Error("Login-attempt key inputs are required.");

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = new Uint8Array(await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`smartfit.login-attempts.v1:${normalized}`),
  ));
  const bytes = digest.slice(0, 16);
  // UUID version 8 identifies a custom, deterministic UUID layout.
  bytes[6] = (bytes[6] & 0x0f) | 0x80;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, value => value.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function failedLoginResponse(attemptState) {
  if (attemptState?.locked) {
    return {
      status: 423,
      body: {
        error: "Cuenta bloqueada tras cinco intentos fallidos. Solicita al administrador una contraseña temporal nueva.",
        locked: true,
        attemptsRemaining: 0,
      },
    };
  }

  const attemptsRemaining = Math.min(5, Math.max(0, Number(attemptState?.remaining ?? 0)));
  return {
    status: 401,
    body: {
      error: `Usuario o contraseña incorrectos. Te quedan ${attemptsRemaining} ${attemptsRemaining === 1 ? "intento" : "intentos"}.`,
      attemptsRemaining,
    },
  };
}
