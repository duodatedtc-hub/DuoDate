import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { inArray } from "drizzle-orm";
import { accounts, audienceRestrictions, db } from "@workspace/db";
import {
  accountInteractionForbidden,
  isAudienceRestricted,
  restrictedOwnersForViewer,
} from "./safety";

test("audience restrictions hide all selected scopes from one viewer only", async () => {
  const ownerId = randomUUID();
  const viewerId = randomUUID();

  try {
    await db.insert(accounts).values([
      { id: ownerId, clerkUserId: `test-owner-${ownerId}` },
      { id: viewerId, clerkUserId: `test-viewer-${viewerId}` },
    ]);
    await db.insert(audienceRestrictions).values(
      (["post", "story", "profile"] as const).map((scope) => ({
        ownerId,
        restrictedAccountId: viewerId,
        scope,
      })),
    );

    for (const scope of ["post", "story", "profile"] as const) {
      assert.equal(
        await isAudienceRestricted(ownerId, viewerId, scope),
        true,
        `${scope} should be hidden from the selected viewer`,
      );
      assert.equal(
        (await restrictedOwnersForViewer(viewerId, scope)).has(ownerId),
        true,
        `${scope} list queries should exclude the owner`,
      );
      assert.equal(
        await isAudienceRestricted(viewerId, ownerId, scope),
        false,
        `${scope} restriction must not run in the opposite direction`,
      );
    }
    assert.equal(
      await accountInteractionForbidden(viewerId, ownerId),
      true,
      "a profile-restricted viewer must not like, pass, follow, or vibe the owner",
    );
    assert.equal(
      await accountInteractionForbidden(ownerId, viewerId),
      false,
      "the restriction remains directional for discovery interactions",
    );
  } finally {
    await db.delete(accounts).where(inArray(accounts.id, [ownerId, viewerId]));
  }
});