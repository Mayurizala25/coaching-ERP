import assert from "node:assert/strict";
import test from "node:test";
import {
  getVerifiedPortalUser,
  PortalAuthorizationError,
} from "./supabase-auth.ts";

function createAuthClient({
  session = { access_token: "test-session" },
  user = { id: "11111111-1111-4111-8111-111111111111", email: "student@example.test" },
  accountState = "active",
  role = "Student",
  queryError = null,
} = {}) {
  return {
    auth: {
      getSession: async () => ({ data: { session }, error: null }),
      getUser: async () => ({ data: { user }, error: null }),
    },
    from(table) {
      const query = {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        maybeSingle: async () => ({
          data:
            table === "profiles"
              ? { account_state: accountState }
              : { role },
          error: queryError,
        }),
      };
      return query;
    },
  };
}

test("verified portal identity requires an active profile and supported role", async () => {
  const user = await getVerifiedPortalUser(createAuthClient());

  assert.deepEqual(user, {
    id: "11111111-1111-4111-8111-111111111111",
    email: "student@example.test",
    role: "student",
  });
});

test("uninvited or suspended accounts are rejected", async () => {
  await assert.rejects(
    getVerifiedPortalUser(createAuthClient({ accountState: "suspended" })),
    PortalAuthorizationError,
  );
});

test("unsupported roles are rejected", async () => {
  await assert.rejects(
    getVerifiedPortalUser(createAuthClient({ role: "Parent" })),
    PortalAuthorizationError,
  );
});
