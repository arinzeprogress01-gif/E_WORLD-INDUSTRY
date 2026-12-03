import fs from "node:fs";
import path from "node:path";

const root = "src/i18n/locales";
const english = JSON.parse(
    fs.readFileSync(path.join(root, "en", "translation.json"), "utf8")
);

const reports = "translation-reports";
fs.mkdirSync(reports, { recursive: true });

function compare(source, target, prefix = "", results = []) {
    for (const [key, value] of Object.entries(source)) {
        const fullKey = prefix ? `${prefix}.${key}` : key;
        const translated = target?.[key];

        if (
            value &&
            typeof value === "object" &&
            !Array.isArray(value)
        ) {
            compare(value, translated || {}, fullKey, results);
        } else if (
            typeof value === "string" &&
            typeof translated === "string" &&
            value.trim() === translated.trim()
        ) {
            results.push({ key: fullKey, english: value });
        }
    }

    return results;
}

for (const language of fs.readdirSync(root)) {
    if (["en", "es"].includes(language)) continue;

    const file = path.join(root, language, "translation.json");
    if (!fs.existsSync(file)) continue;

    const dictionary = JSON.parse(fs.readFileSync(file, "utf8"));
    const matches = compare(english, dictionary);

    fs.writeFileSync(
        path.join(reports, `${language}.json`),
        JSON.stringify(matches, null, 2)
    );

    console.log(`${language}: ${matches.length} English fallback entries`);
}

console.log("Reports saved in:", reports);