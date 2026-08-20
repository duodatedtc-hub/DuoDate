---
name: DOB and profile ages
description: The durable date-format and persistence rules behind age verification and visible profile ages
---

DuoDate date-of-birth values are entered and locally retained as `DD/MM/YYYY`. Any age calculation must parse day, month, and year explicitly, validate that the reconstructed calendar date has the same components, and calculate whether the birthday has occurred this year. Do not pass the stored value to `new Date(string)`.

**Why:** JavaScript does not reliably parse `DD/MM/YYYY`; valid DuoDate DOBs can become invalid or ambiguous. If age persistence uses that parser, the API receives no numeric ages and profiles silently lose age visibility on new devices.

**How to apply:** Use the shared DOB/age utility for onboarding validation, local profile rendering, self-preview rendering, and profile API payloads. Persist numeric ages server-side while keeping DOBs private and local.