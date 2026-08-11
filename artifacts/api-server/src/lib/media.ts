import { ObjectNotFoundError, ObjectStorageService } from "./objectStorage";
import { getObjectAclPolicy, setObjectAclPolicy } from "./objectAcl";

const objectStorage = new ObjectStorageService();

export type MediaClaimResult =
  | { ok: true }
  | { ok: false; status: number; error: string };

/**
 * Validate and claim every referenced uploaded media object BEFORE persisting
 * any row that points at it. Upload paths are unguessable UUIDs minted for the
 * authenticated uploader; the first save referencing an object claims
 * ownership and makes it public. Objects owned by another account, missing
 * objects, and storage failures are all hard rejections so a foreign or dead
 * reference can never be stored.
 */
export async function validateAndClaimMedia(
  accountId: string,
  urls: string[],
): Promise<MediaClaimResult> {
  // Only objects uploaded through our presign flow are allowed as content
  // media — arbitrary external URLs are rejected so ACL checks can't be
  // bypassed by pointing at a foreign or unvetted location.
  const foreign = urls.find((u) => !u.includes("/storage/objects/"));
  if (foreign) {
    return { ok: false, status: 400, error: "Media must be uploaded through the app" };
  }
  for (const url of urls) {
    const objectPath = url.slice(url.indexOf("/objects/"));
    try {
      const file = await objectStorage.getObjectEntityFile(objectPath);
      const existing = await getObjectAclPolicy(file);
      if (existing && existing.owner !== accountId) {
        return { ok: false, status: 403, error: "Referenced media is not yours" };
      }
      await setObjectAclPolicy(file, { owner: accountId, visibility: "public" });
    } catch (err) {
      if (err instanceof ObjectNotFoundError) {
        return {
          ok: false,
          status: 400,
          error: "Referenced media upload not found — re-upload and try again",
        };
      }
      return { ok: false, status: 502, error: "Could not verify uploaded media — retry" };
    }
  }
  return { ok: true };
}
