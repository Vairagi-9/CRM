const fs = require("fs");
const path = require("path");

function parseExportEnvFile(filePath) {
  // Supports lines like:
  // export KEY=value
  // export KEY="value"
  // export KEY='value'
  // # comment
  const content = fs.readFileSync(filePath, "utf8");
  const env = {};

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const normalized = line.startsWith("export ") ? line.slice("export ".length).trim() : line;
    const eqIdx = normalized.indexOf("=");
    if (eqIdx === -1) continue;

    const key = normalized.slice(0, eqIdx).trim();
    let value = normalized.slice(eqIdx + 1).trim();

    // strip surrounding quotes
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    env[key] = value;
  }

  return env;
}

const envFile = path.join(__dirname, "example.env");
const envFromFile = fs.existsSync(envFile) ? parseExportEnvFile(envFile) : {};

module.exports = {
  apps: [
    {
      name: "intellisolar-platform",
      cwd: __dirname,
      script: "dist/index.js",
      exec_mode: "fork",
      instances: 1,
      autorestart: true,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
        ...envFromFile,
      },
    },
  ],
};