import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const supabaseUrl = process.env.MARGINALIA_SUPABASE_URL?.trim();
const supabaseAnonKey = process.env.MARGINALIA_SUPABASE_ANON_KEY?.trim();

if (Boolean(supabaseUrl) !== Boolean(supabaseAnonKey)) throw new Error("Set both Supabase deployment variables, or neither.");

const outputDirectory = resolve("dist");
await mkdir(outputDirectory, { recursive: true });
await mkdir(resolve(outputDirectory, "fonts"), { recursive: true });
await copyFile(
  "node_modules/@fontsource/henny-penny/files/henny-penny-latin-400-normal.woff2",
  resolve(outputDirectory, "fonts/henny-penny-latin-400-normal.woff2")
);

for (const file of [
  "index.html",
  "styles.css",
  "app.js",
  "calendar.js",
  "book-icon.svg",
  "node_modules/@supabase/supabase-js/dist/umd/supabase.js",
]) {
  if (file.includes("node_modules")) {
    await copyFile(file, resolve(outputDirectory, "supabase.js"));
    continue;
  }
  await copyFile(file, resolve(outputDirectory, file));
}

if (supabaseUrl && supabaseAnonKey) {
  const parsedUrl = new URL(supabaseUrl);
  if (parsedUrl.protocol !== "https:" || !parsedUrl.hostname.endsWith(".supabase.co")) {
    throw new Error("MARGINALIA_SUPABASE_URL must be an HTTPS Supabase project URL.");
  }
  await writeFile(
    resolve(outputDirectory, "auth-config.js"),
    `window.MARGINALIA_SUPABASE_CONFIG = ${JSON.stringify({ url: supabaseUrl, anonKey: supabaseAnonKey })};\n`
  );
} else {
  const existing = await readFile("auth-config.js", "utf8");
  if (!/url:\s*["']https:\/\/[^"']+\.supabase\.co\/?["']/.test(existing) || !/anonKey:\s*["'][^"']+["']/.test(existing)) {
    throw new Error("Configure auth-config.js or set both Supabase deployment variables before building.");
  }
  await writeFile(resolve(outputDirectory, "auth-config.js"), existing);
}
