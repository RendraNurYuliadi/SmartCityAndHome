import type { SensorReading } from "./mongodb";

function isFiniteNumberOrNull(value: unknown): value is number | null {
  return value === null || (typeof value === "number" && Number.isFinite(value));
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === "boolean";
}

export function isSensorReadingPayload(
  value: unknown,
): value is Omit<SensorReading, "recordedAt"> {
  if (typeof value !== "object" || value === null) return false;
  const reading = value as Record<string, unknown>;
  const parking = reading.parking;
  if (typeof parking !== "object" || parking === null) return false;
  const slots = parking as Record<string, unknown>;
  const validTrafficLight =
    reading.trafficLight === undefined ||
    ["green", "yellow", "red"].includes(String(reading.trafficLight));

  return (
    typeof reading.deviceId === "string" &&
    reading.deviceId.length > 0 &&
    reading.deviceId.length <= 64 &&
    isFiniteNumberOrNull(reading.temperatureC) &&
    isFiniteNumberOrNull(reading.humidityPercent) &&
    isFiniteNumberOrNull(reading.distanceCm) &&
    isBoolean(slots.slotAOccupied) &&
    isBoolean(slots.slotBOccupied) &&
    isBoolean(slots.slotCOccupied) &&
    Number.isInteger(slots.occupied) &&
    Number.isInteger(slots.available) &&
    isBoolean(reading.pirDetected) &&
    Number.isInteger(reading.ldrRaw) &&
    isBoolean(reading.streetLightOn) &&
    (reading.temperatureServoOpen === undefined ||
      isBoolean(reading.temperatureServoOpen)) &&
    (reading.pumpOn === undefined || isBoolean(reading.pumpOn)) &&
    (reading.lowWaterAlert === undefined ||
      isBoolean(reading.lowWaterAlert)) &&
    (reading.waterLevelCm === undefined ||
      (typeof reading.waterLevelCm === "number" &&
        Number.isFinite(reading.waterLevelCm))) &&
    (reading.wateringStatus === undefined ||
      (typeof reading.wateringStatus === "string" &&
        reading.wateringStatus.length <= 40)) &&
    Number.isInteger(reading.waterLevelRaw) &&
    isBoolean(reading.floodDetected) &&
    isBoolean(reading.vibrationDetected) &&
    isBoolean(reading.rgbLedOn) &&
    validTrafficLight &&
    isBoolean(reading.entryGateOpen) &&
    isBoolean(reading.exitGateOpen)
  );
}
