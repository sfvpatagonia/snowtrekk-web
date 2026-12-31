import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";
import { readFileSync, readdirSync } from "fs";
import tailwindcss from "@tailwindcss/vite";

// The privacy policy cannot go to production with data still to be filled in.
function checkPlaceholders() {
  const dir = resolve(__dirname, "src/i18n/locales");
  const pending = readdirSync(dir).flatMap((file) =>
    (readFileSync(resolve(dir, file), "utf8").match(/\[(RESPONSABLE|DOMICILIO|CONFIRMAR)[^\]]*\]/g) ?? [])
      .map((text) => `${file}: ${text}`),
  );
  if (pending.length) throw new Error(`Pending data in the texts:\n${pending.join("\n")}`);
}

export default defineConfig(({ command, mode }) => {
  if (command === "build" && mode === "production") checkPlaceholders();
  // Load env file based on mode in the current working directory.
  const env = loadEnv(mode, process.cwd());

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        "@": resolve(__dirname, "src"),
      },
    },
    // Define exposes the environment variables to the client-side code
    define: {
      "import.meta.env": {
        ...env,
        VITE_API_URL: env.VITE_API_URL,
      },
    },
  };
});
