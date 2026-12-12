import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { failedLoginResponse, loginAttemptId } from "./login-attempt-key.mjs";

globalThis.crypto ??= webcrypto;

test("login attempt key is stable for case and surrounding whitespace", async () => {
  const first = await loginAttemptId("  EduAr  ", "test-secret");
  const second = await loginAttemptId("eduar", "test-secret");
  assert.equal(first, second);
  assert.match(first, /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

test("different names or server secrets produce different keys", async () => {
  const baseline = await loginAttemptId("tecnico.prueba", "secret-a");
  assert.notEqual(baseline, await loginAttemptId("supervisor.prueba", "secret-a"));
  assert.notEqual(baseline, await loginAttemptId("tecnico.prueba", "secret-b"));
});

test("failure and lock messages do not depend on profile existence", () => {
  assert.deepEqual(failedLoginResponse({ remaining: 4, locked: false }), {
    status: 401,
    body: { error: "Usuario o contraseña incorrectos. Te quedan 4 intentos.", attemptsRemaining: 4 },
  });
  assert.deepEqual(failedLoginResponse({ remaining: 0, locked: true }), {
    status: 423,
    body: {
      error: "Cuenta bloqueada tras cinco intentos fallidos. Solicita al administrador una contraseña temporal nueva.",
      locked: true,
      attemptsRemaining: 0,
    },
  });
});
