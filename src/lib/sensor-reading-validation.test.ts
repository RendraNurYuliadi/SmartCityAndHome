import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isSensorReadingPayload } from "./sensor-reading-validation";

const currentFirmwarePayload = {
  deviceId: "esp32-smart-city",
  temperatureC: 27,
  humidityPercent: 84.4,
  distanceCm: null,
  parking: {
    slotAOccupied: false,
    slotBOccupied: false,
    slotCOccupied: false,
    occupied: 0,
    available: 3,
  },
  pirDetected: false,
  ldrRaw: 900,
  streetLightOn: false,
  waterLevelRaw: 46,
  waterLevelCm: 0.12,
  floodDetected: false,
  pumpOn: false,
  lowWaterAlert: false,
  wateringStatus: "idle",
  vibrationDetected: false,
  rgbLedOn: false,
  entryGateOpen: false,
  exitGateOpen: false,
  temperatureServoOpen: false,
};

describe("sensor reading payload validation", () => {
  it("accepts current firmware payloads without the legacy traffic light field", () => {
    assert.equal(isSensorReadingPayload(currentFirmwarePayload), true);
  });

  it("continues accepting valid legacy traffic light readings", () => {
    assert.equal(
      isSensorReadingPayload({
        ...currentFirmwarePayload,
        trafficLight: "green",
      }),
      true,
    );
  });

  it("rejects an invalid traffic light value when provided", () => {
    assert.equal(
      isSensorReadingPayload({
        ...currentFirmwarePayload,
        trafficLight: "blue",
      }),
      false,
    );
  });
});
