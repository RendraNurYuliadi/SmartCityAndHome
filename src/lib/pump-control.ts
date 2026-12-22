export type PumpSettings = {
  mode: "schedule" | "manual";
  manualOn: boolean;
  scheduleEnabled: boolean;
  scheduleTime: string;
  durationSeconds: number;
  minWaterLevelCm: number;
};

export const DEFAULT_PUMP_SETTINGS: PumpSettings = {
  mode: "schedule",
  manualOn: false,
  scheduleEnabled: true,
  scheduleTime: "15:55",
  durationSeconds: 10,
  minWaterLevelCm: 1,
};

export const MAX_PUMP_DURATION_SECONDS = 3600;
export const MAX_WATER_LEVEL_CM = 5;

export function isPumpSettings(value: unknown): value is PumpSettings {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const settings = value as Record<string, unknown>;
  const allowedKeys = [
    "mode",
    "manualOn",
    "scheduleEnabled",
    "scheduleTime",
    "durationSeconds",
    "minWaterLevelCm",
  ];

  return (
    Object.keys(settings).length === allowedKeys.length &&
    Object.keys(settings).every((key) => allowedKeys.includes(key)) &&
    (settings.mode === "schedule" || settings.mode === "manual") &&
    typeof settings.manualOn === "boolean" &&
    (settings.mode !== "schedule" || settings.manualOn === false) &&
    typeof settings.scheduleEnabled === "boolean" &&
    typeof settings.scheduleTime === "string" &&
    /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(settings.scheduleTime) &&
    typeof settings.durationSeconds === "number" &&
    Number.isInteger(settings.durationSeconds) &&
    settings.durationSeconds >= 1 &&
    settings.durationSeconds <= MAX_PUMP_DURATION_SECONDS &&
    typeof settings.minWaterLevelCm === "number" &&
    Number.isFinite(settings.minWaterLevelCm) &&
    settings.minWaterLevelCm >= 0 &&
    settings.minWaterLevelCm <= MAX_WATER_LEVEL_CM
  );
}
