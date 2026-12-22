import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_PUMP_SETTINGS,
  isPumpSettings,
  MAX_PUMP_DURATION_SECONDS,
  MAX_WATER_LEVEL_CM,
  normalizePumpSettings,
} from "./pump-control";

describe("pump settings validation", () => {
  it("accepts the existing schedule defaults and configured boundaries", () => {
    assert.equal(isPumpSettings(DEFAULT_PUMP_SETTINGS), true);
    assert.equal(
      isPumpSettings({
        ...DEFAULT_PUMP_SETTINGS,
        durationSeconds: MAX_PUMP_DURATION_SECONDS,
        minWaterLevelCm: MAX_WATER_LEVEL_CM,
      }),
      true,
    );
    assert.equal(
      isPumpSettings({ ...DEFAULT_PUMP_SETTINGS, minWaterLevelCm: 0 }),
      true,
    );
    assert.equal(
      isPumpSettings({
        ...DEFAULT_PUMP_SETTINGS,
        scheduleTime: "00:00",
      }),
      true,
    );
  });

  it("rejects invalid time, duration, water level, and extra settings", () => {
    assert.equal(
      isPumpSettings({ ...DEFAULT_PUMP_SETTINGS, scheduleTime: "24:00" }),
      false,
    );
    assert.equal(
      isPumpSettings({ ...DEFAULT_PUMP_SETTINGS, durationSeconds: 0 }),
      false,
    );
    assert.equal(
      isPumpSettings({
        ...DEFAULT_PUMP_SETTINGS,
        durationSeconds: MAX_PUMP_DURATION_SECONDS + 1,
      }),
      false,
    );
    assert.equal(
      isPumpSettings({ ...DEFAULT_PUMP_SETTINGS, minWaterLevelCm: -0.1 }),
      false,
    );
    assert.equal(
      isPumpSettings({ ...DEFAULT_PUMP_SETTINGS, minWaterLevelCm: MAX_WATER_LEVEL_CM + 0.1 }),
      false,
    );
    assert.equal(
      isPumpSettings({ ...DEFAULT_PUMP_SETTINGS, unexpected: true }),
      false,
    );
    assert.equal(isPumpSettings({ ...DEFAULT_PUMP_SETTINGS, manualOn: true }), false);
    assert.equal(isPumpSettings({ ...DEFAULT_PUMP_SETTINGS, mode: "manual" }), false);
  });

  it("normalizes legacy manual fields while preserving valid schedule settings", () => {
    assert.deepEqual(
      normalizePumpSettings({
        ...DEFAULT_PUMP_SETTINGS,
        mode: "manual",
        manualOn: true,
      }),
      DEFAULT_PUMP_SETTINGS,
    );
    assert.equal(
      normalizePumpSettings({ ...DEFAULT_PUMP_SETTINGS, scheduleTime: "24:00" }),
      null,
    );
  });
});
