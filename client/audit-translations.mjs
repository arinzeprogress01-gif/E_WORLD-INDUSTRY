
import fs from "node:fs";
import path from "node:path";

const root = "src/i18n/locales";

function readLanguage(language) {
  const file = path.join(root, language, "translation.json");
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function getKeys(object, prefix = "") {
  return Object.entries(object).flatMap(([key, value]) => {
    const current = prefix ? `${prefix}.${key}` : key;

    if (value && typeof value === "object" && !Array.isArray(value)) {
      return getKeys(value, current);
    }

    return [current];
  });
}

const englishKeys = getKeys(readLanguage("en"));

for (const language of fs.readdirSync(root)) {
  try {
    const keys = new Set(getKeys(readLanguage(language)));
    const missing = englishKeys.filter((key) => !keys.has(key));

    console.log(
      `${language}: ${missing.length ? `${missing.length} missing` : "COMPLETE"}`
    );

    if (missing.length) {
      fs.writeFileSync(
        `audit-${language}.txt`,
        missing.join("\n"),
        "utf8"
      );
    }
  } catch (error) {
    console.log(`${language}: INVALID JSON - ${error.message}`);
  }
}
