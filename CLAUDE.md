# Claude project guidance

Read the [master plan](Coaching_Institute_ERP_10_Day_Master_Plan.md) before project work. It is the single detailed source of truth for scope, architecture, requirements, routes, roadmap, and acceptance criteria.

- Do not begin Day 1 before explicit Day 0 sign-off.
- Preserve the confirmed decisions and portal inventory. Mark unresolved details OPEN; do not invent business rules.
- Use Supabase as the sole shared backend for web and mobile. Do not introduce NestJS or another backend.
- Review RLS, trusted server-side authorization, private Storage, and client-secret exposure in relevant work.
- Record unresolved decisions in `docs/DECISIONS_LOG.md`; keep reviews and changes focused on approved scope.
