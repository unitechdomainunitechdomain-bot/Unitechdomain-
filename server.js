import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scrypt = promisify(scryptCallback);
const root = dirname(fileURLToPath(import.meta.url));
const publicDir = join(root, "dist");
const dataDir = resolve(process.env.UNITECH_DATA_DIR || join(root, "data"));
const siteFile = join(dataDir, "site.json");
const adminFile = join(dataDir, "admin.json");
const port = Number(process.env.PORT || 3000);
const sessions = new Map();
const loginAttempts = new Map();
const sessionLifetime = 8 * 60 * 60 * 1000;
const maxBodyBytes = 100_000;

const defaultSite = {
  name: "Unitech TV Repair Services",
  intendedDomain: "unitechtvrepair.in",
  phone: "+919701775558",
  phoneDisplay: "+91 97017 75558",
  whatsapp: "919701775558",
  email: "",
  location: "Hyderabad",
  address: "Flat No. 327, HMT Hills, Addagutta, Hyderabad, Telangana 500085",
  serviceAreas: "Miyapur, Patancheruvu, Kondapur, Madhapur, Moosapet, Bachupally, Kukatpally, Chedda Nagar, Sanjeeva Reddy Nagar, Kukatpally Housing Board Colony, Addagutta, Nandan Nagar, East Marredpally, Nizampet, Hitech City, Gachibowli, Kokapet, Narsingi, Manikonda, Borabanda, Balanagar, Jeedimetla",
  openingHours: "Every day, 8 AM – 10 PM",
  heroEyebrow: "Your local TV repair experts",
  heroLine1: "Professional TV repair.",
  heroLine2: "Right when you need it.",
  heroLead: "Expert television repair, servicing and installation across Hyderabad.",
  heroDesktopImage: "assets/hero-technician-desktop.png",
  heroMobileImage: "assets/hero-technician-mobile.png",
  aboutHeading: "Your television is in experienced hands.",
  aboutImage: "assets/unitech-workshop-new.png",
  aboutBody1: "Established in April 1996, Unitech brings 30 years of television repair experience to Hyderabad. Our HMT Hills workshop diagnoses LED, LCD and Smart TV faults, including backlight failure, display lines and motherboard problems.",
  aboutBody2: "From an in-home assessment to workshop repair, pickup and delivery, Unitech keeps every step clear before work begins.",
  closingHeading: "Let’s get your TV working again.",
  metaTitle: "TV Repair in Hyderabad & Kukatpally | Unitech TV Repair Services",
  metaDescription: "Unitech has repaired TVs in Hyderabad since 1996. Call or WhatsApp for LED backlight, screen and motherboard repair in Kukatpally, Miyapur and nearby areas.",
  brands: ["Samsung","LG","Sony","TCL","Mi / Xiaomi","VU","OnePlus","Acer","Kodak","Coocaa","Haier","Philips","Panasonic","Hisense","BPL","Thomson","iFFALCON","Sansui","Lloyd","Zebronics","Onida","Toshiba","Videocon","Micromax","Skyworth","Reconnect","Sharp","Realme","Motorola","Daiwa"],
  sizes: ["19–32 inches", "40–43 inches", "49–55 inches", "58–65 inches", "70–75 inches", "85–98 inches", "Not sure"],
  technologies: ["LED", "LCD", "Smart TV", "Android TV", "OLED", "QLED", "Plasma", "Not sure"]
};

const textFields = {
  name: 80,
  intendedDomain: 120,
  phone: 24,
  phoneDisplay: 30,
  whatsapp: 20,
  email: 160,
  location: 120,
  address: 300,
  serviceAreas: 400,
  openingHours: 200,
  heroEyebrow: 80,
  heroLine1: 80,
  heroLine2: 80,
  heroLead: 300,
  heroDesktopImage: 240,
  heroMobileImage: 240,
  aboutHeading: 140,
  aboutImage: 240,
  aboutBody1: 500,
  aboutBody2: 500,
  closingHeading: 160,
  metaTitle: 160,
  metaDescription: 300
};
const listFields = ["brands", "sizes", "technologies"];
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".mp4": "video/mp4",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8"
};

async function hashPassword(password, salt = randomBytes(16).toString("hex")) {
  const key = await scrypt(password, salt, 64);
  return { salt, passwordHash: Buffer.from(key).toString("hex") };
}

async function verifyPassword(password, account) {
  const candidate = Buffer.from(await scrypt(password, account.salt, 64));
  const expected = Buffer.from(account.passwordHash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

async function atomicWrite(file, value) {
  const temporary = file + "." + process.pid + ".tmp";
  await writeFile(temporary, JSON.stringify(value, null, 2) + "\n", "utf8");
  await rename(temporary, file);
}

async function ensureData() {
  await mkdir(dataDir, { recursive: true });
  try {
    await stat(siteFile);
  } catch {
    await atomicWrite(siteFile, defaultSite);
  }
  try {
    await stat(adminFile);
  } catch {
    const password = process.env.ADMIN_INITIAL_PASSWORD;
    if (!password) throw new Error("Set ADMIN_INITIAL_PASSWORD before the first start.");
    const credentials = await hashPassword(password);
    await atomicWrite(adminFile, {
      email: "admin@unitechtvrepair.in",
      ...credentials,
      updatedAt: new Date().toISOString()
    });
  }
}

function json(response, status, value, extraHeaders = {}) {
  const body = JSON.stringify(value);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...extraHeaders
  });
  response.end(body);
}

async function readJson(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (Buffer.byteLength(body) > maxBodyBytes) throw new Error("Request is too large");
  }
  try {
    return JSON.parse(body || "{}");
  } catch {
    throw new Error("Invalid JSON");
  }
}

function cookies(request) {
  return Object.fromEntries((request.headers.cookie || "").split(";").filter(Boolean).map(part => {
    const index = part.indexOf("=");
    return [part.slice(0, index).trim(), decodeURIComponent(part.slice(index + 1))];
  }));
}

function activeSession(request) {
  const token = cookies(request).bb_admin;
  const session = token && sessions.get(token);
  if (!session) return null;
  if (session.expiresAt < Date.now()) {
    sessions.delete(token);
    return null;
  }
  return { token, ...session };
}

function sessionCookie(token, request) {
  const secure = request.headers["x-forwarded-proto"] === "https";
  return `bb_admin=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${sessionLifetime / 1000}${secure ? "; Secure" : ""}`;
}

function verifyOrigin(request) {
  const origin = request.headers.origin;
  if (!origin) return true;
  const host = request.headers.host;
  return origin === `http://${host}` || origin === `https://${host}`;
}

function validateContent(input) {
  const output = {};
  for (const [field, maximum] of Object.entries(textFields)) {
    if (typeof input[field] !== "string") throw new Error(`${field} must be text`);
    output[field] = input[field].trim().slice(0, maximum);
  }
  if (!output.name || !output.phone || !output.phoneDisplay || !output.whatsapp) {
    throw new Error("Business name, phone and WhatsApp are required");
  }
  if (!/^\+?[0-9]{10,15}$/.test(output.phone.replace(/[\s()-]/g, ""))) throw new Error("Enter a valid phone number");
  if (!/^[0-9]{10,15}$/.test(output.whatsapp)) throw new Error("WhatsApp must contain 10 to 15 digits");
  if (output.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(output.email)) throw new Error("Enter a valid contact email");
  for (const field of listFields) {
    if (!Array.isArray(input[field])) throw new Error(`${field} must be a list`);
    output[field] = input[field].map(item => String(item).trim().slice(0, 60)).filter(Boolean).slice(0, 40);
  }
  return output;
}

function clientKey(request) {
  return String(request.headers["x-forwarded-for"] || request.socket.remoteAddress || "unknown").split(",")[0].trim();
}

function loginAllowed(request) {
  const key = clientKey(request);
  const state = loginAttempts.get(key);
  if (!state || state.resetAt < Date.now()) {
    loginAttempts.set(key, { count: 0, resetAt: Date.now() + 15 * 60 * 1000 });
    return true;
  }
  return state.count < 5;
}

function recordFailedLogin(request) {
  const key = clientKey(request);
  const state = loginAttempts.get(key) || { count: 0, resetAt: Date.now() + 15 * 60 * 1000 };
  state.count += 1;
  loginAttempts.set(key, state);
}

async function handleApi(request, response, url) {
  if (url.pathname === "/api/content" && request.method === "GET") {
    return json(response, 200, JSON.parse(await readFile(siteFile, "utf8")));
  }

  if (url.pathname === "/api/admin/session" && request.method === "GET") {
    const session = activeSession(request);
    return json(response, session ? 200 : 401, { authenticated: Boolean(session), email: session?.email || null });
  }

  if (url.pathname === "/api/admin/login" && request.method === "POST") {
    if (!verifyOrigin(request)) return json(response, 403, { error: "Invalid request origin" });
    if (!loginAllowed(request)) return json(response, 429, { error: "Too many login attempts. Try again later." });
    const { email = "", password = "" } = await readJson(request);
    const account = JSON.parse(await readFile(adminFile, "utf8"));
    const valid = email.trim().toLowerCase() === account.email.toLowerCase() && await verifyPassword(String(password), account);
    if (!valid) {
      recordFailedLogin(request);
      return json(response, 401, { error: "Incorrect email or password" });
    }
    loginAttempts.delete(clientKey(request));
    const token = randomBytes(32).toString("hex");
    sessions.set(token, { email: account.email, expiresAt: Date.now() + sessionLifetime });
    return json(response, 200, { authenticated: true, email: account.email }, { "Set-Cookie": sessionCookie(token, request) });
  }

  if (url.pathname === "/api/admin/logout" && request.method === "POST") {
    const session = activeSession(request);
    if (session) sessions.delete(session.token);
    return json(response, 200, { ok: true }, { "Set-Cookie": "bb_admin=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0" });
  }

  const session = activeSession(request);
  if (!session) return json(response, 401, { error: "Sign in required" });
  if (!verifyOrigin(request)) return json(response, 403, { error: "Invalid request origin" });

  if (url.pathname === "/api/admin/content" && request.method === "GET") {
    return json(response, 200, JSON.parse(await readFile(siteFile, "utf8")));
  }

  if (url.pathname === "/api/admin/content" && request.method === "PUT") {
    try {
      const input = await readJson(request);
      const previous = JSON.parse(await readFile(siteFile, "utf8"));
      for (const key of ["aboutImage", "sizes", "technologies"]) {
        if (!(key in input)) input[key] = previous[key] ?? defaultSite[key];
      }
      const content = validateContent(input);
      await atomicWrite(siteFile, content);
      return json(response, 200, { ok: true, content });
    } catch (error) {
      return json(response, 400, { error: error.message });
    }
  }

  if (url.pathname === "/api/admin/password" && request.method === "PUT") {
    const { currentPassword = "", newPassword = "" } = await readJson(request);
    const account = JSON.parse(await readFile(adminFile, "utf8"));
    if (!await verifyPassword(String(currentPassword), account)) return json(response, 400, { error: "Current password is incorrect" });
    if (String(newPassword).length < 5 || String(newPassword).length > 128) return json(response, 400, { error: "New password must contain at least 5 characters" });
    const credentials = await hashPassword(String(newPassword));
    await atomicWrite(adminFile, { email: account.email, ...credentials, updatedAt: new Date().toISOString() });
    sessions.clear();
    return json(response, 200, { ok: true }, { "Set-Cookie": "bb_admin=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0" });
  }

  return json(response, 404, { error: "Not found" });
}

async function serveStatic(request, response, url) {
  const requested = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
  const normalized = normalize(requested).replace(/^(\.\.(\/|\\|$))+/, "");
  const file = resolve(publicDir, normalized);
  if (!file.startsWith(resolve(publicDir))) return json(response, 403, { error: "Forbidden" });
  try {
    const details = await stat(file);
    if (!details.isFile()) throw new Error("Not a file");
    response.writeHead(200, {
      "Content-Type": mime[extname(file).toLowerCase()] || "application/octet-stream",
      "Content-Length": details.size,
      "Cache-Control": requested.startsWith("admin") ? "no-store" : "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
    });
    createReadStream(file).pipe(response);
  } catch {
    json(response, 404, { error: "Not found" });
  }
}

await ensureData();
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
    if (url.pathname.startsWith("/api/")) await handleApi(request, response, url);
    else if (request.method === "GET" || request.method === "HEAD") await serveStatic(request, response, url);
    else json(response, 405, { error: "Method not allowed" });
  } catch (error) {
    json(response, error.message === "Request is too large" ? 413 : 500, { error: error.message || "Server error" });
  }
});

server.listen(port, () => {
  console.log(`Unitech TV Repair Services is running at http://localhost:${port}`);
});
