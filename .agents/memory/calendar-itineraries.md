---
name: Calendar date itineraries
description: Calendar-only scope and private device-storage boundaries for date plans.
---

Date itineraries are created only through Calendar. Do not add creation from Discover, Travel, Business Hub, Events, or other sections without a new request. Preserve normal Calendar events and the existing navigation/design.

**Why:** the user explicitly limited this version to Calendar.

**How to apply:** use a vertical timeline when no real map integration exists. Reordering changes the user's stop order, not an automatic time sort.

Plans follow the existing personal Calendar's device-local storage model, not server sync. Keep this visible to users; do not imply backup, invitations, or delivery to named attendees.

**Why:** this version did not request shared plans, invitations, or cross-device sync.

**How to apply:** isolate by authenticated account ID and preserve these already-scoped records when legacy device-wide data is cleared on account switching. Never silently overwrite unreadable storage or report a save successful before persistence finishes.