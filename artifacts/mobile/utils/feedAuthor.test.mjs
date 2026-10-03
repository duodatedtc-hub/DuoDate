import assert from "node:assert/strict";
import { test } from "node:test";
import { feedAuthorInitials, feedAuthorName } from "./feedAuthor.ts";

test("single-name and business authors render without a second person", () => {
  for (const names of [["Business"], ["Business", ""]]) {
    assert.equal(feedAuthorName(names), "Business");
    assert.equal(feedAuthorInitials(names), "B");
  }
});

test("two-person authors keep both names and initials", () => {
  assert.equal(feedAuthorName([" Alex ", "Jordan"]), "Alex & Jordan");
  assert.equal(feedAuthorInitials([" Alex ", "Jordan"]), "AJ");
});

test("missing or empty legacy names cannot crash rendering", () => {
  for (const names of [undefined, null, [], ["", " "], [undefined]]) {
    assert.equal(feedAuthorName(names), "DuoDate member");
    assert.equal(feedAuthorInitials(names), "D");
  }
});