// deno-lint-ignore-file no-explicit-any
// Admin-only account management. Customers cannot sign themselves up: every
// account (customer, wholesale, distributor, staff) is created here.
//
// Actions:
//   bootstrap       — public, idempotent. Creates the first admin from the
//                     ADMIN_BOOTSTRAP_USERNAME / ADMIN_BOOTSTRAP_PASSWORD
//                     secrets if that user does not exist yet; never changes
//                     an existing password. Credentials never live in the repo.
//   list / create / reset_password / set_disabled / delete — admin only.
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { buildCors } from "../_shared/cors.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const USERNAME_EMAIL_DOMAIN = "users.alnakhlacoal.com";
const ADMIN_ROLES = ["admin", "super_admin"];
const ASSIGNABLE_ROLES = ["customer", "wholesale", "distributor", "sales", "warehouse", "accountant", "admin"] as const;

const LoginId = z.string().trim().min(3).max(80).refine(
  (v) => (v.includes("@") ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) : /^[A-Za-z0-9._-]{3,40}$/.test(v)),
  "invalid_login_id",
);
const Password = z.string().min(8).max(72);

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("bootstrap") }),
  z.object({ action: z.literal("list") }),
  z.object({
    action: z.literal("create"),
    login_id: LoginId,
    password: Password,
    full_name: z.string().trim().min(2).max(120),
    phone: z.string().trim().max(30).optional().default(""),
    company_name: z.string().trim().max(160).optional().default(""),
    role: z.enum(ASSIGNABLE_ROLES).default("customer"),
  }),
  z.object({ action: z.literal("reset_password"), user_id: z.string().uuid(), password: Password }),
  z.object({ action: z.literal("set_disabled"), user_id: z.string().uuid(), disabled: z.boolean() }),
  z.object({ action: z.literal("delete"), user_id: z.string().uuid() }),
]);

const toEmail = (id: string) => {
  const v = id.trim().toLowerCase();
  return v.includes("@") ? v : `${v}@${USERNAME_EMAIL_DOMAIN}`;
};

Deno.serve(async (req) => {
  const cors = buildCors(req);
  const json = (b: unknown, status = 200) =>
    new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return json({ error: "invalid_input", details: parsed.error.flatten() }, 400);
  const body = parsed.data;
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE, { auth: { persistSession: false } });

  const findUserByEmail = async (email: string) => {
    for (let page = 1; page <= 20; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      if (error) throw error;
      const hit = data.users.find((u: any) => (u.email ?? "").toLowerCase() === email);
      if (hit) return hit;
      if (data.users.length < 200) break;
    }
    return null;
  };

  try {
    // ---------- bootstrap (no caller auth; secrets decide everything) ----------
    if (body.action === "bootstrap") {
      const username = Deno.env.get("ADMIN_BOOTSTRAP_USERNAME");
      const password = Deno.env.get("ADMIN_BOOTSTRAP_PASSWORD");
      if (!username || !password) return json({ error: "bootstrap_not_configured" }, 400);
      const email = toEmail(username);
      let user = await findUserByEmail(email);
      let created = false;
      if (!user) {
        const { data, error } = await admin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          app_metadata: { created_by_admin: true },
          user_metadata: { full_name: username.toUpperCase(), username: username.toUpperCase() },
        });
        if (error) throw error;
        user = data.user;
        created = true;
      }
      const { error: rErr } = await admin.from("user_roles")
        .upsert([{ user_id: user!.id, role: "admin" }, { user_id: user!.id, role: "super_admin" }], { onConflict: "user_id,role", ignoreDuplicates: true });
      if (rErr) throw rErr;
      return json({ ok: true, created });
    }

    // ---------- everything else: caller must be an admin ----------
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: me } = await admin.auth.getUser(token);
    if (!me?.user) return json({ error: "unauthorized" }, 401);
    const { data: myRoles } = await admin.from("user_roles").select("role").eq("user_id", me.user.id);
    if (!(myRoles ?? []).some((r: any) => ADMIN_ROLES.includes(r.role))) return json({ error: "forbidden" }, 403);

    const audit = async (action: string, target: string, meta: Record<string, unknown> = {}) => {
      await admin.from("activity_log").insert({
        actor_id: me.user!.id,
        actor_email: me.user!.email ?? null,
        action: `admin_users.${action}`,
        entity_table: "auth.users",
        entity_id: target,
        new_data: meta,
        summary: `حسابات: ${action}`,
      }).then(() => null, () => null);
    };

    if (body.action === "list") {
      const users: any[] = [];
      for (let page = 1; page <= 20; page++) {
        const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
        if (error) throw error;
        users.push(...data.users);
        if (data.users.length < 200) break;
      }
      const ids = users.map((u) => u.id);
      const [{ data: roles }, { data: profiles }] = await Promise.all([
        admin.from("user_roles").select("user_id, role").in("user_id", ids),
        admin.from("profiles").select("id, full_name, phone").in("id", ids),
      ]);
      const suffix = `@${USERNAME_EMAIL_DOMAIN}`;
      return json({
        users: users.map((u) => {
          const email = (u.email ?? "").toLowerCase();
          const p = (profiles ?? []).find((x: any) => x.id === u.id);
          return {
            id: u.id,
            login_id: email.endsWith(suffix) ? email.slice(0, -suffix.length).toUpperCase() : email,
            full_name: p?.full_name ?? u.user_metadata?.full_name ?? "",
            phone: p?.phone ?? u.user_metadata?.phone ?? "",
            company_name: u.user_metadata?.company_name ?? "",
            roles: (roles ?? []).filter((r: any) => r.user_id === u.id).map((r: any) => r.role),
            disabled: !!u.banned_until && new Date(u.banned_until) > new Date(),
            created_at: u.created_at,
            last_sign_in_at: u.last_sign_in_at,
            is_self: u.id === me.user!.id,
          };
        }),
      });
    }

    if (body.action === "create") {
      const email = toEmail(body.login_id);
      if (await findUserByEmail(email)) return json({ error: "login_id_taken" }, 409);
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password: body.password,
        email_confirm: true,
        app_metadata: { created_by_admin: true },
        user_metadata: {
          full_name: body.full_name,
          phone: body.phone,
          company_name: body.company_name,
          username: body.login_id.includes("@") ? null : body.login_id.toUpperCase(),
        },
      });
      if (error) throw error;
      const uid = data.user.id;
      await admin.from("user_roles").upsert({ user_id: uid, role: body.role }, { onConflict: "user_id,role", ignoreDuplicates: true });
      if (["customer", "wholesale", "distributor"].includes(body.role)) {
        await admin.from("customers").insert({
          company_name: body.company_name || body.full_name,
          contact_name: body.full_name,
          phone: body.phone || null,
          email: body.login_id.includes("@") ? email : null,
          owner_user_id: uid,
        }).then(() => null, () => null);
      }
      await audit("create", uid, { login_id: body.login_id, role: body.role });
      return json({ ok: true, id: uid });
    }

    if (body.action === "reset_password") {
      const { error } = await admin.auth.admin.updateUserById(body.user_id, { password: body.password });
      if (error) throw error;
      await audit("reset_password", body.user_id);
      return json({ ok: true });
    }

    if (body.action === "set_disabled") {
      if (body.user_id === me.user.id) return json({ error: "cannot_disable_self" }, 400);
      const { error } = await admin.auth.admin.updateUserById(body.user_id, { ban_duration: body.disabled ? "876000h" : "none" });
      if (error) throw error;
      await audit(body.disabled ? "disable" : "enable", body.user_id);
      return json({ ok: true });
    }

    if (body.action === "delete") {
      if (body.user_id === me.user.id) return json({ error: "cannot_delete_self" }, 400);
      const { error } = await admin.auth.admin.deleteUser(body.user_id);
      if (error) throw error;
      await audit("delete", body.user_id);
      return json({ ok: true });
    }

    return json({ error: "unknown_action" }, 400);
  } catch (e) {
    console.error("admin-users", e);
    return json({ error: (e as Error)?.message ?? "server_error" }, 500);
  }
});
