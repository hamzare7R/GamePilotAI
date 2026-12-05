export type SettingsSavePhase = "idle" | "saving" | "saved" | "error";

/**
 * Editing is locked for the whole duration of a save. This removes the window
 * where a newer draft could be overwritten by an older response, and it keeps
 * Cancel and Save unavailable until the request settles.
 */
export function isEditingLocked(phase: SettingsSavePhase) {
  return phase === "saving";
}

export type SaveSequence = {
  begin: () => number;
  isLatest: (token: number) => boolean;
};

/**
 * Guards save callbacks so a response from an older submission cannot apply
 * its snapshot over a newer one.
 */
export function createSaveSequence(): SaveSequence {
  let latest = 0;
  return {
    begin: () => {
      latest += 1;
      return latest;
    },
    isLatest: (token) => token === latest,
  };
}
