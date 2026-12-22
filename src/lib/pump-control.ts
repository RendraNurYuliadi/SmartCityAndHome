export type PumpSettings = {
  scheduleEnabled: boolean;
  scheduleTime: string;
  durationSeconds: number;
  minWaterLevelCm: number;
};

export const DEFAULT_PUMP_SETTINGS: PumpSettings = {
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
    "scheduleEnabled",
    "scheduleTime",
    "durationSeconds",
    "minWaterLevelCm",
  ];

  return (
    Object.keys(settings).length === allowedKeys.length &&
    Object.keys(settings).every((key) => allowedKeys.includes(key)) &&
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

export function normalizePumpSettings(value: unknown): PumpSettings | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }

  const settings = value as Record<string, unknown>;
  const normalized = {
    scheduleEnabled: settings.scheduleEnabled,
    scheduleTime: settings.scheduleTime,
    durationSeconds: settings.durationSeconds,
    minWaterLevelCm: settings.minWaterLevelCm,
  };

  return isPumpSettings(normalized) ? normalized : null;
}
