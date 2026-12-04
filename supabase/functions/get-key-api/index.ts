import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return Response.json(
      { error: "Método no permitido" },
      { status: 405, headers: corsHeaders }
    );
  }

  const apiSecret = Deno.env.get("GET_KEY_API_SECRET");
  const authorization = req.headers.get("Authorization");

  if (!apiSecret || authorization !== `Bearer ${apiSecret}`) {
    return Response.json(
      { error: "No autorizado" },
      { status: 401, headers: corsHeaders }
    );
  }

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const raw = Deno.env.get("SUPABASE_SECRET_KEYS");

    if (!url || !raw) throw new Error("Falta configuración");

    const keys = JSON.parse(raw);
    const serviceKey = keys.default || Object.values(keys)[0];

    if (typeof serviceKey !== "string") {
      throw new Error("Clave del servidor no encontrada");
    }

    const supabase = createClient(url, serviceKey);
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    const randomPart = (length: number) =>
      Array.from(
        crypto.getRandomValues(new Uint8Array(length)),
        n => alphabet[n % alphabet.length]
      ).join("");

    const license = `ISAID-${randomPart(4)}-${randomPart(3)}`;

    const hashBuffer = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(license)
    );

    const keyHash = Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, "0"))
      .join("");

    const now = new Date();
    const expires = new Date(now.getTime() + 86400000);

    const { error } = await supabase.from("licenses").insert({
      key_hash: keyHash,
      key_preview: license,
      duration_seconds: 86400,
      created_at: now.toISOString(),
      expires_at: expires.toISOString(),
    });

    if (error) throw error;

    return Response.json(
      { success: true, key: license, expires_at: expires.toISOString() },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error(error);
    return Response.json(
      { error: "No se pudo generar la key" },
      { status: 500, headers: corsHeaders }
    );
  }
});
