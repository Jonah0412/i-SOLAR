// Makes and removes accounts. It holds the secret key, so it checks who is
// asking before it does anything. No browser ever sees that key.
//
// Customers sign in with a username. Supabase wants an email, so the username
// becomes an address under .invalid, which can never receive mail.

const URL_ = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const DOMAIN = "login.i-solar.invalid";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

class Refused extends Error {
  constructor(public status: number, code: string) {
    super(code);
  }
}

// deno-lint-ignore no-explicit-any
type Json = any;

async function call(key: string, bearer: string, method: string, path: string, body?: unknown) {
  const response = await fetch(URL_ + path, {
    method,
    headers: { apikey: key, Authorization: `Bearer ${bearer}`, "Content-Type": "application/json", Prefer: "return=representation" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data: Json = text;
  try {
    data = JSON.parse(text);
  } catch {
    // Not JSON: keep the text.
  }
  return { ok: response.ok, status: response.status, data };
}
const service = (method: string, path: string, body?: unknown) => call(SERVICE, SERVICE, method, path, body);

/** Ten characters, without the ones that look alike. */
function newPassword() {
  const letters = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from(crypto.getRandomValues(new Uint32Array(10)), (n) => letters[n % letters.length]).join("");
}

const words = (value: unknown, max: number) => {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text || text.length > max) throw new Refused(400, "input");
  return text;
};
const uuid = (value: unknown) => {
  const text = words(value, 36);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(text)) throw new Refused(400, "input");
  return text;
};
const oneOf = <T extends string>(value: unknown, list: readonly T[]) => {
  if (!list.includes(value as T)) throw new Refused(400, "input");
  return value as T;
};

const makeUser = (email: string, password: string) => service("POST", "/auth/v1/admin/users", { email, password, email_confirm: true });
const dropUser = (id: string) => service("DELETE", `/auth/v1/admin/users/${id}`);
const taken = (r: { data: Json }) => r.data?.error_code === "email_exists";

/** A customer sign-in under the first free username for this name. */
async function customerLogin(name: string) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 12) || "user";
  const password = newPassword();
  for (let n = 1; n <= 200; n++) {
    const user = n === 1 ? base : base + n;
    const made = await makeUser(`${user}@${DOMAIN}`, password);
    if (made.ok) return { id: made.data.id as string, user, password };
    if (!taken(made)) throw new Error("auth: " + JSON.stringify(made.data));
  }
  throw new Refused(409, "taken");
}

async function handle(request: Request) {
  const token = request.headers.get("Authorization")?.replace(/^Bearer /i, "") ?? "";
  const who = await call(ANON, token, "GET", "/auth/v1/user");
  if (!who.ok) throw new Refused(401, "signin");
  const me = (await service("GET", `/rest/v1/staff?id=eq.${who.data.id}&active=is.true&select=id,role`)).data?.[0];
  if (!me) throw new Refused(403, "role");
  const only = (...roles: string[]) => {
    if (!roles.includes(me.role)) throw new Refused(403, "role");
  };
  /** As the person asking, so the database rules apply and the change is noted under their name. */
  const asMe = (method: string, path: string, body?: unknown) => call(ANON, token, method, path, body);
  const input: Json = await request.json().catch(() => {
    throw new Refused(400, "input");
  });

  switch (input?.action) {
    case "createCustomer": {
      only("owner", "sales");
      const kwp = Number(input.kwp ?? 0);
      if (!(kwp >= 0 && kwp <= 100000)) throw new Refused(400, "input");
      const row = {
        name: words(input.name, 80),
        segment: oneOf(input.segment, ["Home", "Business", "Factory"]),
        area: words(input.area, 80),
        phone: words(input.phone, 20),
        kwp,
        status: "installing",
      };
      const login = await customerLogin(row.name);
      const made = await asMe("POST", "/rest/v1/customers", row);
      if (!made.ok) {
        await dropUser(login.id);
        throw new Refused(400, "input");
      }
      const linked = await service("PATCH", `/rest/v1/customers?id=eq.${made.data[0].id}`, { user_id: login.id });
      if (!linked.ok) {
        await service("DELETE", `/rest/v1/customers?id=eq.${made.data[0].id}`);
        await dropUser(login.id);
        throw new Error("link: " + JSON.stringify(linked.data));
      }
      return { customer: linked.data[0], login: { user: login.user, password: login.password } };
    }

    case "resetPassword": {
      only("owner", "sales");
      const id = uuid(input.customer);
      const customer = (await service("GET", `/rest/v1/customers?id=eq.${id}&select=id,name,user_id`)).data?.[0];
      if (!customer) throw new Refused(404, "missing");
      if (!customer.user_id) {
        const login = await customerLogin(customer.name);
        await service("PATCH", `/rest/v1/customers?id=eq.${id}`, { user_id: login.id });
        return { login: { user: login.user, password: login.password } };
      }
      // Never a way to take over a colleague's account.
      if ((await service("GET", `/rest/v1/staff?id=eq.${customer.user_id}&select=id`)).data?.length) throw new Refused(403, "role");
      const password = newPassword();
      const changed = await service("PUT", `/auth/v1/admin/users/${customer.user_id}`, { password });
      if (!changed.ok) throw new Error("auth: " + JSON.stringify(changed.data));
      return { login: { user: String(changed.data.email).split("@")[0], password } };
    }

    case "createStaff": {
      only("owner");
      const name = words(input.name, 80);
      const role = oneOf(input.role, ["owner", "sales", "installer", "support"]);
      const email = words(input.email, 120).toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.endsWith("@" + DOMAIN)) throw new Refused(400, "email");
      const password = newPassword();
      const made = await makeUser(email, password);
      if (!made.ok) {
        if (taken(made)) throw new Refused(409, "taken");
        throw new Error("auth: " + JSON.stringify(made.data));
      }
      const added = await service("POST", "/rest/v1/staff", { id: made.data.id, name, role, email });
      if (!added.ok) {
        await dropUser(made.data.id);
        throw new Error("staff: " + JSON.stringify(added.data));
      }
      await service("POST", "/rest/v1/activity", { who: me.id, area: "team", action: "sf.log.staffAdded", what: name });
      return { person: added.data[0], login: { user: email, password } };
    }

    case "removeStaff": {
      only("owner");
      const id = uuid(input.id);
      if (id === me.id) throw new Refused(400, "self");
      const gone = await asMe("DELETE", `/rest/v1/staff?id=eq.${id}`);
      if (!gone.ok || !gone.data.length) throw new Refused(404, "missing");
      // Keep the sign-in if the same person is also a customer.
      if (!(await service("GET", `/rest/v1/customers?user_id=eq.${id}&select=id`)).data?.length) await dropUser(id);
      return {};
    }

    default:
      throw new Refused(400, "input");
  }
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: cors });
  if (request.method !== "POST") return reply(405, { error: "method" });
  try {
    return reply(200, await handle(request));
  } catch (error) {
    if (error instanceof Refused) return reply(error.status, { error: error.message });
    console.error(error);
    return reply(500, { error: "failed" });
  }
});
