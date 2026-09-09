import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const sender = {
  name: "Plan Buddy",
  email: "planbuddy@outlook.com",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function normalizeAppOrigin(value: string | undefined): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.hostname !== "localhost") return null;
    return url.origin;
  } catch {
    return null;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed." }, 405);
  }

  const authorization = req.headers.get("Authorization");
  if (!authorization) {
    return json({ error: "Authentication required." }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const brevoApiKey = Deno.env.get("PLAN_BUDDY_BREVO_API_KEY");
  const appOrigin = normalizeAppOrigin(Deno.env.get("PLAN_BUDDY_APP_URL"));

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return json(
      { error: "Supabase function environment is incomplete." },
      500,
    );
  }

  if (!brevoApiKey) {
    return json(
      { error: "Plan Buddy Brevo API key is not available to the Edge Function." },
      503,
    );
  }

  let payload: { inviteId?: string };

  try {
    payload = await req.json();
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }

  const inviteId = payload.inviteId?.trim();
  if (!inviteId) {
    return json({ error: "Invite ID is required." }, 400);
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });

  const {
    data: { user },
    error: userError,
  } = await userClient.auth.getUser();

  if (userError || !user) {
    return json({ error: "Authentication required." }, 401);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  const { data: invite, error: inviteError } = await admin
    .from("space_invites")
    .select(
      "id, space_id, email, token, expires_at, accepted_at, revoked_at, email_sent_at, email_send_count, spaces(name)",
    )
    .eq("id", inviteId)
    .maybeSingle();

  if (inviteError || !invite) {
    return json({ error: "Invite not found." }, 404);
  }

  if (!invite.email || invite.accepted_at || invite.revoked_at) {
    return json(
      { error: "This invite is no longer eligible for email delivery." },
      409,
    );
  }

  if (new Date(invite.expires_at).getTime() <= Date.now()) {
    return json({ error: "This invite has expired." }, 409);
  }

  const { data: membership } = await admin
    .from("space_members")
    .select("role")
    .eq("space_id", invite.space_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (membership?.role !== "owner") {
    return json({ error: "Only a space owner can send this invite." }, 403);
  }

  const sendCount = Number(invite.email_send_count ?? 0);
  if (sendCount >= 5) {
    return json(
      { error: "This invite has reached its email resend limit." },
      429,
    );
  }

  if (invite.email_sent_at) {
    const lastSent = new Date(invite.email_sent_at).getTime();
    if (Date.now() - lastSent < 60_000) {
      return json(
        { error: "Wait a minute before sending this invite again." },
        429,
      );
    }
  }

  const spaceRecord = Array.isArray(invite.spaces)
    ? invite.spaces[0]
    : invite.spaces;

  const spaceName =
    typeof spaceRecord?.name === "string"
      ? spaceRecord.name
      : "a Plan Buddy space";

  const safeSpaceName = escapeHtml(spaceName);
  const inviteUrl = appOrigin
    ? `${appOrigin}/invite/${invite.token}`
    : null;

  const expiresLabel = new Intl.DateTimeFormat("en-CA", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(invite.expires_at));

  const subject = `You're invited to ${spaceName} on Plan Buddy`;
  const textLines = [
    `You've been invited to join ${spaceName} on Plan Buddy.`,
    "",
  ];

  if (inviteUrl) {
    textLines.push(`Join space: ${inviteUrl}`, "");
  }

  textLines.push(
    `Invite code: ${invite.token}`,
    `This invitation expires ${expiresLabel}.`,
    "",
    "Use the same email address this invitation was sent to when you sign in or register.",
  );

  const joinButton = inviteUrl
    ? `<p style="margin:0 0 24px"><a href="${inviteUrl}" style="display:inline-block;padding:12px 18px;border-radius:999px;background:#2f6258;color:#ffffff;text-decoration:none;font-weight:700">Join space</a></p>`
    : "";

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#18211f;line-height:1.6">
      <div style="padding:28px;border:1px solid #dfe5e1;border-radius:16px;background:#ffffff">
        <p style="margin:0 0 8px;color:#2f6258;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase">Plan Buddy invitation</p>
        <h1 style="margin:0 0 14px;font-size:28px;line-height:1.15">Join ${safeSpaceName}</h1>
        <p style="margin:0 0 22px">You've been invited to join this shared Plan Buddy space.</p>
        ${joinButton}
        <p style="margin:0 0 6px;color:#68716e;font-size:13px">Invite code</p>
        <code style="display:block;padding:12px;border-radius:10px;background:#f3f5f2;word-break:break-all">${invite.token}</code>
        <p style="margin:18px 0 0;color:#68716e;font-size:13px">Expires ${expiresLabel}. Sign in or register using the same email address this invitation was sent to.</p>
      </div>
    </div>
  `;

  const brevoResponse = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": brevoApiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender,
      to: [{ email: invite.email }],
      subject,
      htmlContent: html,
      textContent: textLines.join("\n"),
    }),
  });

  const brevoBody = await brevoResponse.json().catch(() => ({}));

  if (!brevoResponse.ok) {
    console.error(
      "Brevo invite email failed",
      brevoResponse.status,
      brevoBody,
    );

    const providerMessage =
      typeof brevoBody?.message === "string"
        ? brevoBody.message
        : "Brevo rejected the email request.";
    const providerCode =
      typeof brevoBody?.code === "string" ? brevoBody.code : null;

    return json(
      {
        error: providerMessage,
        provider: "brevo",
        providerCode,
        providerStatus: brevoResponse.status,
      },
      502,
    );
  }

  await admin
    .from("space_invites")
    .update({
      email_sent_at: new Date().toISOString(),
      email_send_count: sendCount + 1,
    })
    .eq("id", invite.id);

  return json({
    sent: true,
    email: invite.email,
    inviteUrl,
    inviteCode: invite.token,
  });
});
