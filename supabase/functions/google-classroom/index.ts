import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const admin = createClient(supabaseUrl, serviceRoleKey);
const scopes = [
  "https://www.googleapis.com/auth/classroom.courses.readonly",
  "https://www.googleapis.com/auth/classroom.coursework.me.readonly",
];

type StoredTokens = {
  access_token: string;
  refresh_token: string;
};

function requiredEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing Edge Function secret: ${name}`);
  return value;
}

function appUrl(status?: string): string {
  const url = new URL(requiredEnv("APP_URL"));
  if (status) url.searchParams.set("classroom", status);
  return url.toString();
}

function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("Origin");
  const allowedOrigin = new URL(requiredEnv("APP_URL")).origin;
  return {
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Origin": origin === allowedOrigin
      ? allowedOrigin
      : "null",
    "Vary": "Origin",
  };
}

function jsonResponse(request: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(request), "Content-Type": "application/json" },
  });
}

function base64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll(
    "/",
    "_",
  ).replaceAll("=", "");
}

function encryptionKeyBytes(): Uint8Array {
  const value = requiredEnv("TOKEN_ENCRYPTION_KEY");
  const bytes = Uint8Array.from(
    atob(value),
    (character) => character.charCodeAt(0),
  );
  if (bytes.length !== 32) {
    throw new Error(
      "TOKEN_ENCRYPTION_KEY must be a base64-encoded 32-byte key",
    );
  }
  return bytes;
}

async function encryptTokens(tokens: StoredTokens): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encryptionKeyBytes(),
    "AES-GCM",
    false,
    ["encrypt"],
  );
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(JSON.stringify(tokens)),
  );
  return `${base64Url(iv)}.${base64Url(new Uint8Array(ciphertext))}`;
}

async function decryptTokens(value: string): Promise<StoredTokens> {
  const [encodedIv, encodedCiphertext] = value.split(".");
  if (!encodedIv || !encodedCiphertext) {
    throw new Error("Stored Google Classroom credentials are invalid");
  }
  const decode = (part: string) =>
    Uint8Array.from(
      atob(
        part.replaceAll("-", "+").replaceAll("_", "/") +
          "=".repeat((4 - part.length % 4) % 4),
      ),
      (character) => character.charCodeAt(0),
    );
  const key = await crypto.subtle.importKey(
    "raw",
    encryptionKeyBytes(),
    "AES-GCM",
    false,
    ["decrypt"],
  );
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: decode(encodedIv) },
    key,
    decode(encodedCiphertext),
  );
  return JSON.parse(new TextDecoder().decode(plaintext)) as StoredTokens;
}

async function authorizedUser(request: Request) {
  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return null;
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });
  const { data, error } = await userClient.auth.getUser();
  return error ? null : data.user;
}

async function startOAuth(userId: string): Promise<string> {
  const state = base64Url(crypto.getRandomValues(new Uint8Array(32)));
  const { error: cleanupError } = await admin
    .from("google_classroom_oauth_states")
    .delete()
    .lt("expires_at", new Date().toISOString());
  if (cleanupError) {
    throw new Error("Could not prepare Google Classroom authorization");
  }
  const { error } = await admin.from("google_classroom_oauth_states").insert({
    state,
    user_id: userId,
    expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
  });
  if (error) throw new Error("Could not start Google Classroom authorization");

  const callback = `${supabaseUrl}/functions/v1/google-classroom`;
  const authorizationUrl = new URL(
    "https://accounts.google.com/o/oauth2/v2/auth",
  );
  authorizationUrl.search = new URLSearchParams({
    client_id: requiredEnv("GOOGLE_CLIENT_ID"),
    redirect_uri: callback,
    response_type: "code",
    scope: scopes.join(" "),
    access_type: "offline",
    prompt: "consent",
    state,
  }).toString();
  return authorizationUrl.toString();
}

async function consumeOAuthState(state: string) {
  const { data, error } = await admin
    .from("google_classroom_oauth_states")
    .delete()
    .eq("state", state)
    .gt("expires_at", new Date().toISOString())
    .select("user_id")
    .maybeSingle();
  if (error) throw new Error("Could not verify Google Classroom authorization");
  return data?.user_id as string | undefined;
}

async function exchangeCode(
  code: string,
): Promise<{ tokens: StoredTokens; expiresAt: string }> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: requiredEnv("GOOGLE_CLIENT_ID"),
      client_secret: requiredEnv("GOOGLE_CLIENT_SECRET"),
      redirect_uri: `${supabaseUrl}/functions/v1/google-classroom`,
      grant_type: "authorization_code",
    }),
  });
  if (!response.ok) throw new Error("Google rejected the authorization code");
  const result = await response.json();
  if (!result.access_token || !result.refresh_token) {
    throw new Error("Google did not return an offline refresh token");
  }
  return {
    tokens: {
      access_token: result.access_token,
      refresh_token: result.refresh_token,
    },
    expiresAt: new Date(Date.now() + Number(result.expires_in || 3600) * 1000)
      .toISOString(),
  };
}

async function handleOAuthCallback(url: URL): Promise<Response> {
  const state = url.searchParams.get("state") || "";
  let userId: string | undefined;
  try {
    userId = await consumeOAuthState(state);
    if (!userId) return Response.redirect(appUrl("error"), 302);
    if (url.searchParams.has("error")) {
      return Response.redirect(appUrl("denied"), 302);
    }

    const code = url.searchParams.get("code");
    if (!code) return Response.redirect(appUrl("error"), 302);
    const { tokens, expiresAt } = await exchangeCode(code);
    const tokenCiphertext = await encryptTokens(tokens);
    const { error } = await admin.from("google_classroom_connections").upsert({
      user_id: userId,
      token_ciphertext: tokenCiphertext,
      token_expires_at: expiresAt,
      connected_at: new Date().toISOString(),
    });
    if (error) {
      throw new Error("Could not save the Google Classroom connection");
    }
    return Response.redirect(appUrl("connected"), 302);
  } catch (error) {
    console.error("Google Classroom OAuth callback failed.", error);
    return Response.redirect(appUrl("error"), 302);
  }
}

async function getValidTokens(userId: string): Promise<StoredTokens> {
  const { data, error } = await admin
    .from("google_classroom_connections")
    .select("token_ciphertext, token_expires_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error("Could not load Google Classroom credentials");
  if (!data) {
    throw new Error("Connect Google Classroom before syncing assignments");
  }
  const tokens = await decryptTokens(data.token_ciphertext);
  if (new Date(data.token_expires_at).getTime() > Date.now() + 60_000) {
    return tokens;
  }

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: requiredEnv("GOOGLE_CLIENT_ID"),
      client_secret: requiredEnv("GOOGLE_CLIENT_SECRET"),
      refresh_token: tokens.refresh_token,
      grant_type: "refresh_token",
    }),
  });
  if (!response.ok) {
    throw new Error(
      "Google could not refresh the Classroom connection. Reconnect your account.",
    );
  }
  const refreshed = await response.json();
  if (typeof refreshed.access_token !== "string" || !refreshed.access_token) {
    throw new Error(
      "Google did not return a refreshed access token. Reconnect your account.",
    );
  }
  const updatedTokens = {
    access_token: refreshed.access_token,
    refresh_token: tokens.refresh_token,
  };
  const tokenCiphertext = await encryptTokens(updatedTokens);
  const tokenExpiresAt = new Date(
    Date.now() + Number(refreshed.expires_in || 3600) * 1000,
  ).toISOString();
  const { error: updateError } = await admin.from(
    "google_classroom_connections",
  ).update({
    token_ciphertext: tokenCiphertext,
    token_expires_at: tokenExpiresAt,
  }).eq("user_id", userId);
  if (updateError) {
    throw new Error("Could not update Google Classroom credentials");
  }
  return updatedTokens;
}

async function googleGet(url: URL, accessToken: string) {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) {
    throw new Error(
      "Google Classroom could not return coursework. Check account access and API permissions.",
    );
  }
  return await response.json();
}

async function syncAssignments(userId: string) {
  const tokens = await getValidTokens(userId);
  const courses: Array<{ id: string; name: string }> = [];
  let coursePageToken: string | undefined;
  do {
    const url = new URL("https://classroom.googleapis.com/v1/courses");
    url.searchParams.set("courseStates", "ACTIVE");
    url.searchParams.set("pageSize", "100");
    if (coursePageToken) url.searchParams.set("pageToken", coursePageToken);
    const page = await googleGet(url, tokens.access_token);
    courses.push(
      ...(page.courses || []).map((course: { id: string; name: string }) => ({
        id: course.id,
        name: course.name,
      })),
    );
    coursePageToken = page.nextPageToken;
  } while (coursePageToken);

  const assignments = [];
  for (const course of courses) {
    let pageToken: string | undefined;
    do {
      const url = new URL(
        `https://classroom.googleapis.com/v1/courses/${
          encodeURIComponent(course.id)
        }/courseWork`,
      );
      url.searchParams.set("pageSize", "100");
      if (pageToken) url.searchParams.set("pageToken", pageToken);
      const page = await googleGet(url, tokens.access_token);
      for (const work of page.courseWork || []) {
        if (work.workType !== "ASSIGNMENT" || work.state !== "PUBLISHED") {
          continue;
        }
        const dueDate = work.dueDate
          ? `${work.dueDate.year}-${
            String(work.dueDate.month).padStart(2, "0")
          }-${String(work.dueDate.day).padStart(2, "0")}`
          : "";
        assignments.push({
          id: work.id,
          courseId: course.id,
          title: work.title || "Untitled assignment",
          subject: course.name || "Google Classroom",
          dueDate,
          description: work.description || "",
          url: work.alternateLink || "",
        });
      }
      pageToken = page.nextPageToken;
    } while (pageToken);
  }
  return assignments;
}

Deno.serve(async (request) => {
  const url = new URL(request.url);
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders(request) });
  }
  if (
    request.method === "GET" &&
    (url.searchParams.has("state") || url.searchParams.has("code") ||
      url.searchParams.has("error"))
  ) {
    return await handleOAuthCallback(url);
  }

  try {
    if (request.method !== "POST") {
      return jsonResponse(request, { error: "Method not allowed" }, 405);
    }
    const user = await authorizedUser(request);
    if (!user) {
      return jsonResponse(
        request,
        { error: "Sign in to Marginalia first." },
        401,
      );
    }
    const { action } = await request.json();

    if (action === "connect") {
      return jsonResponse(request, {
        authorizationUrl: await startOAuth(user.id),
      });
    }
    if (action === "status") {
      const { data, error } = await admin
        .from("google_classroom_connections")
        .select("connected_at")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) {
        throw new Error("Could not check the Google Classroom connection");
      }
      return jsonResponse(request, {
        connected: Boolean(data),
        connectedAt: data?.connected_at || null,
      });
    }
    if (action === "sync") {
      return jsonResponse(request, {
        assignments: await syncAssignments(user.id),
      });
    }
    if (action === "disconnect") {
      const { error } = await admin.from("google_classroom_connections")
        .delete().eq("user_id", user.id);
      if (error) throw new Error("Could not disconnect Google Classroom");
      return jsonResponse(request, { disconnected: true });
    }
    return jsonResponse(request, { error: "Unknown action" }, 400);
  } catch (error) {
    console.error("Google Classroom request failed.", error);
    const message = error instanceof Error
      ? error.message
      : "Google Classroom request failed";
    return jsonResponse(request, { error: message }, 400);
  }
});
