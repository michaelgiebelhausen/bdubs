// POST /functions/v1/validate-signup — pre-signup .edu gate (FR-001).
// No auth (runs before the account exists). Client regex is UX only; this is the law.
import { domainFromEmail, isEduDomain, schoolForDomain } from "../_shared/schools.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const { email } = await req.json();
    if (typeof email !== "string" || email.length > 254) {
      return json({ error: "That email doesn't look right.", code: "BAD_EMAIL" }, 422);
    }
    const domain = domainFromEmail(email);
    if (!domain || !isEduDomain(domain)) {
      return json(
        { error: "Gotta have a .edu email — this club is students only.", code: "NOT_EDU" },
        422,
      );
    }
    return json({ ok: true, school: schoolForDomain(domain) }, 200);
  } catch {
    return json({ error: "That email doesn't look right.", code: "BAD_EMAIL" }, 422);
  }
});

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}
