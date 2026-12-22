import { loadEnvConfig } from "@next/env";
import {
  closeMongoConnection,
  migrateSensorReadingsValidator,
} from "../src/lib/mongodb";

loadEnvConfig(process.cwd());

async function main() {
  await migrateSensorReadingsValidator();
  console.log("Validator pembacaan sensor berhasil diperbarui.");
  await closeMongoConnection();
}

main().catch((error: unknown) => {
  console.error("Gagal memperbarui validator pembacaan sensor:", error);
  process.exit(1);
});
