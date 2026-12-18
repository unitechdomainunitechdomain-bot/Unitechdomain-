import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { spawn } from "node:child_process";
import { join } from "node:path";
import { tmpdir } from "node:os";

const root = new URL("../", import.meta.url);

async function startServer() {
  const dataDir = await mkdtemp(join(tmpdir(), "bb-electronics-"));
  const port = 32000 + Math.floor(Math.random() * 2000);
  const child = spawn(process.execPath, ["server.js"], {
    cwd: root,
    env: { ...process.env, PORT: String(port), UNITECH_DATA_DIR: dataDir, ADMIN_INITIAL_PASSWORD: "test-initial-password" },
    stdio: ["ignore", "pipe", "pipe"]
  });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Server did not start")), 8000);
    child.once("error", reject);
    child.stdout.on("data", chunk => {
      if (String(chunk).includes("is running")) {
        clearTimeout(timer);
        resolve();
      }
    });
  });
  return { child, dataDir, base: `http://127.0.0.1:${port}` };
}

async function json(base, path, options = {}) {
  const response = await fetch(base + path, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  return { response, body: await response.json() };
}

test("admin can sign in, edit content and change the password", async t => {
  const service = await startServer();
  t.after(async () => {
    service.child.kill();
    await rm(service.dataDir, { recursive: true, force: true });
  });

  const home = await fetch(service.base + "/");
  assert.equal(home.status, 200);
  assert.match(await home.text(), /Unitech TV Repair Services/);

  const initial = await json(service.base, "/api/content");
  assert.equal(initial.response.status, 200);
  assert.equal(initial.body.phone, "+919701775558");

  const login = await json(service.base, "/api/admin/login", {
    method: "POST",
    body: JSON.stringify({ email: "admin@unitechtvrepair.in", password: "test-initial-password" })
  });
  assert.equal(login.response.status, 200);
  const cookie = login.response.headers.get("set-cookie").split(";")[0];

  const edited = { ...initial.body, name: "Unitech TV Repair Services", location: "Hyderabad" };
  const update = await json(service.base, "/api/admin/content", {
    method: "PUT",
    headers: { Cookie: cookie },
    body: JSON.stringify(edited)
  });
  assert.equal(update.response.status, 200);
  const publicContent = await json(service.base, "/api/content");
  assert.equal(publicContent.body.name, "Unitech TV Repair Services");
  assert.equal(publicContent.body.location, "Hyderabad");

  const changed = await json(service.base, "/api/admin/password", {
    method: "PUT",
    headers: { Cookie: cookie },
    body: JSON.stringify({ currentPassword: "test-initial-password", newPassword: "test-changed-password" })
  });
  assert.equal(changed.response.status, 200);

  const oldLogin = await json(service.base, "/api/admin/login", {
    method: "POST",
    body: JSON.stringify({ email: "admin@unitechtvrepair.in", password: "test-initial-password" })
  });
  assert.equal(oldLogin.response.status, 401);

  const newLogin = await json(service.base, "/api/admin/login", {
    method: "POST",
    body: JSON.stringify({ email: "admin@unitechtvrepair.in", password: "test-changed-password" })
  });
  assert.equal(newLogin.response.status, 200);
});
