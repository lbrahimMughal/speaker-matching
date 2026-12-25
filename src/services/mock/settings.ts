import { DEFAULT_SETTINGS } from "@/config/demo";
import type { SettingsPatch, SettingsService } from "@/services/contracts";
import type { AppSettings } from "@/types";
import { loadState, mutateState } from "./store";

function clamp(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(0.999, Math.max(0.001, value));
}

export const mockSettingsService: SettingsService = {
  async getSettings(): Promise<AppSettings> {
    return loadState().settings;
  },

  async updateSettings(patch: SettingsPatch) {
    mutateState((draft) => {
      if (patch.thresholds) {
        if (patch.thresholds.verificationMatch !== undefined) {
          draft.settings.thresholds.verificationMatch = clamp(patch.thresholds.verificationMatch);
        }
        if (patch.thresholds.identificationAccept !== undefined) {
          draft.settings.thresholds.identificationAccept = clamp(
            patch.thresholds.identificationAccept,
          );
        }
      }
      if (patch.processing) {
        if (patch.processing.stageDelayMs !== undefined) {
          draft.settings.processing.stageDelayMs = Math.min(
            2000,
            Math.max(40, Math.round(patch.processing.stageDelayMs)),
          );
        }
        if (patch.processing.vadMinSpeechSec !== undefined) {
          draft.settings.processing.vadMinSpeechSec = Math.min(
            30,
            Math.max(0.1, patch.processing.vadMinSpeechSec),
          );
        }
      }
      draft.settings.demoMode = DEFAULT_SETTINGS.demoMode;
      draft.settings.updatedAt = new Date().toISOString();
    });
    return loadState().settings;
  },

  async resetSettings() {
    mutateState((draft) => {
      draft.settings = {
        ...DEFAULT_SETTINGS,
        updatedAt: new Date().toISOString(),
      };
    });
    return loadState().settings;
  },
};
