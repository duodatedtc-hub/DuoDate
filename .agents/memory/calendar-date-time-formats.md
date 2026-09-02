---
name: Calendar date and time formats
description: Canonical storage and user-facing input rules for DuoDate calendar dates and times.
---

Calendar dates are shown and entered as UK `DD/MM/YYYY`, and times use 24-hour `HH:mm`. Persist dates canonically as `YYYY-MM-DD` and times as `HH:mm`; blank optional times remain valid.

**Why:** Separating UK-facing input from sortable canonical storage avoids ambiguous JavaScript date parsing while preserving correct event ordering.

**How to apply:** Parse date components explicitly, reject impossible or partial values, and convert only at the UI/persistence boundary. Reuse the shared calendar date/time helpers in every calendar entry path.