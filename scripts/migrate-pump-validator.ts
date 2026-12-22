import { loadEnvConfig } from "@next/env";
import {
  closeMongoConnection,
  migrateDeviceCommandsValidator,
} from "../src/lib/mongodb";

loadEnvConfig(process.cwd());

async function main() {
  await migrateDeviceCommandsValidator();
  console.log("Validator konfigurasi pompa berhasil diperbarui.");
  await closeMongoConnection();
}

main().catch((error: unknown) => {
  console.error("Gagal memperbarui validator konfigurasi pompa:", error);
  process.exit(1);
});
