# Repository instructions

Read the root [master plan](../Coaching_Institute_ERP_10_Day_Master_Plan.md) before making project changes. It is the single detailed source of truth; preserve its scope and requirements.

- Do not begin Day 1 until the user approves the Day 0 sign-off gate.
- Use Supabase as the shared backend; do not introduce another backend.
- Do not implement unapproved features or business rules.
- Keep web and mobile on the same Supabase project and shared business rules.
- Never expose a Supabase `service_role` key in client code. Enforce authorization with RLS and trusted server-side checks.
- Record unresolved requirements in `docs/DECISIONS_LOG.md`.
- Keep changes focused and validate relevant behavior.
