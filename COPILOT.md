# Copilot project rules

Read the [master plan](Coaching_Institute_ERP_10_Day_Master_Plan.md) before project work; it is the single detailed source of truth.

- Do not begin Day 1 before explicit Day 0 sign-off.
- Implement only approved scope; preserve all portal destinations and do not invent business rules.
- Use Supabase as the shared backend and same project for web/mobile; do not add another backend.
- Never expose `service_role` credentials in client apps. Enforce access with RLS and trusted server-side checks.
- Record unresolved decisions in `docs/DECISIONS_LOG.md`.
- Make focused changes and validate approved behavior; do not install unneeded dependencies.
