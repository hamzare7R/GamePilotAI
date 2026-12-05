export class SettingsStorageNotReadyError extends Error {
  readonly code = "SETTINGS_STORAGE_NOT_READY";

  constructor() {
    super("Settings storage is not initialized or protected on this deployment.");
    this.name = "SettingsStorageNotReadyError";
  }
}
