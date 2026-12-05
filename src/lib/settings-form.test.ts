import { describe, expect, it } from "vitest";

import { createSaveSequence, isEditingLocked } from "./settings-form";

describe("settings save phases", () => {
  it("locks editing, save and cancel only while a request is in flight", () => {
    expect(isEditingLocked("saving")).toBe(true);
    expect(isEditingLocked("idle")).toBe(false);
    expect(isEditingLocked("saved")).toBe(false);
    // After an error the user must be able to edit and retry.
    expect(isEditingLocked("error")).toBe(false);
  });
});

describe("settings save sequence", () => {
  it("treats a response from an older submission as stale", () => {
    const sequence = createSaveSequence();
    const first = sequence.begin();
    const second = sequence.begin();

    expect(sequence.isLatest(first)).toBe(false);
    expect(sequence.isLatest(second)).toBe(true);
  });

  it("keeps the only submission current", () => {
    const sequence = createSaveSequence();
    const token = sequence.begin();
    expect(sequence.isLatest(token)).toBe(true);
  });

  it("does not share state between forms", () => {
    const profile = createSaveSequence();
    const notifications = createSaveSequence();

    const profileToken = profile.begin();
    notifications.begin();

    expect(profile.isLatest(profileToken)).toBe(true);
  });
});
