import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { canRoleUpdateDeviceCommands } from "@/lib/auth-policy";
import { getCommandsCollection } from "@/lib/mongodb";
import {
  DEFAULT_PUMP_SETTINGS,
  isPumpSettings,
  normalizePumpSettings,
} from "@/lib/pump-control";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const deviceId = "esp32-smart-city";

export async function GET() {
  try {
    const command = await getCommandsCollection().then((collection) =>
      collection.findOne({ _id: deviceId }),
    );
    const pump =
      command?.pump === undefined
        ? DEFAULT_PUMP_SETTINGS
        : normalizePumpSettings(command.pump);
    if (!pump) {
      throw new Error("Konfigurasi pompa tersimpan tidak valid.");
    }

    return NextResponse.json(
      {
        deviceId,
        rgbLedOn: command?.rgbLedOn ?? false,
        streetLightOverride: command?.streetLightOverride ?? null,
        temperatureServoOverride: command?.temperatureServoOverride ?? null,
        pump,
        updatedAt: command?.updatedAt ?? null,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Gagal membaca perintah perangkat:", error);
    return NextResponse.json({ error: "Gagal membaca perintah perangkat." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
    }

    const body: unknown = await request.json();
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json({ error: "Format perintah perangkat tidak valid." }, { status: 400 });
    }

    const payload = body as Record<string, unknown>;
    if (
      Object.prototype.hasOwnProperty.call(payload, "pump") &&
      !isPumpSettings(payload.pump)
    ) {
      return NextResponse.json(
        { error: "Konfigurasi pompa tidak valid." },
        { status: 400 },
      );
    }

    if (!canRoleUpdateDeviceCommands(user.role, payload)) {
      return NextResponse.json(
        {
          error:
            user.role === "admin"
              ? "Akun admin hanya boleh mengontrol lampu jalan dan pompa."
              : "Akun public hanya boleh mengontrol lampu RGB dan servo suhu secara manual.",
        },
        { status: 403 },
      );
    }

    const updates: {
      rgbLedOn?: boolean;
      streetLightOverride?: boolean | null;
      temperatureServoOverride?: boolean | null;
      pump?: typeof DEFAULT_PUMP_SETTINGS;
      updatedAt: Date;
    } = { updatedAt: new Date() };
    let hasCommand = false;

    if (Object.prototype.hasOwnProperty.call(payload, "rgbLedOn")) {
      if (typeof payload.rgbLedOn !== "boolean") {
        return NextResponse.json({ error: "rgbLedOn harus bernilai true atau false." }, { status: 400 });
      }
      updates.rgbLedOn = payload.rgbLedOn;
      hasCommand = true;
    }

    if (Object.prototype.hasOwnProperty.call(payload, "streetLightOverride")) {
      if (payload.streetLightOverride !== null && typeof payload.streetLightOverride !== "boolean") {
        return NextResponse.json({ error: "streetLightOverride harus bernilai true, false, atau null untuk mode otomatis." }, { status: 400 });
      }
      updates.streetLightOverride = payload.streetLightOverride;
      hasCommand = true;
    }

    if (Object.prototype.hasOwnProperty.call(payload, "temperatureServoOverride")) {
      if (payload.temperatureServoOverride !== null && typeof payload.temperatureServoOverride !== "boolean") {
        return NextResponse.json({ error: "temperatureServoOverride harus bernilai true, false, atau null untuk mode otomatis." }, { status: 400 });
      }
      updates.temperatureServoOverride = payload.temperatureServoOverride;
      hasCommand = true;
    }

    if (Object.prototype.hasOwnProperty.call(payload, "pump")) {
      if (!isPumpSettings(payload.pump)) {
        return NextResponse.json(
          { error: "Konfigurasi pompa tidak valid." },
          { status: 400 },
        );
      }
      updates.pump = payload.pump;
      hasCommand = true;
    }

    if (!hasCommand) {
      return NextResponse.json({ error: "Minimal satu perintah perangkat harus dikirim." }, { status: 400 });
    }

    const collection = await getCommandsCollection();
    await collection.updateOne(
      { _id: deviceId },
      {
        $set: updates,
        ...(updates.rgbLedOn === undefined
          ? { $setOnInsert: { rgbLedOn: false } }
          : {}),
      },
      { upsert: true },
    );
    const command = await collection.findOne({ _id: deviceId });
    if (!command) {
      throw new Error("Perintah perangkat tidak ditemukan setelah diperbarui.");
    }
    const pump =
      command.pump === undefined
        ? DEFAULT_PUMP_SETTINGS
        : normalizePumpSettings(command.pump);
    if (!pump) {
      throw new Error("Konfigurasi pompa tersimpan tidak valid.");
    }

    return NextResponse.json(
      {
        ok: true,
        deviceId,
        rgbLedOn: command.rgbLedOn,
        streetLightOverride: command?.streetLightOverride ?? null,
        temperatureServoOverride: command?.temperatureServoOverride ?? null,
        pump,
        updatedAt: updates.updatedAt,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Gagal mengirim perintah ke perangkat:", error);
    return NextResponse.json({ error: "Gagal mengirim perintah ke perangkat." }, { status: 500 });
  }
}
