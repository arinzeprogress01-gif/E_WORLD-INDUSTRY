import fs from "node:fs";
import path from "node:path";

const root = "src/i18n/locales";
const bundle = {};

if (!fs.existsSync(root)) {
    console.error("ERROR: Translation folder not found:", root);
    process.exit(1);
}

for (const language of fs.readdirSync(root)) {
    const file = path.join(root, language, "translation.json");

    if (!fs.existsSync(file)) continue;

    try {
        bundle[language] = JSON.parse(
            fs.readFileSync(file, "utf8")
        );

        console.log(`Loaded: ${language}`);
    } catch (error) {
        console.error(`Invalid JSON in ${language}:`, error.message);
        process.exit(1);
    }
}

const output = "all-translations.json";

fs.writeFileSync(
    output,
    JSON.stringify(bundle, null, 2),
    "utf8"
);

const stats = fs.statSync(output);

console.log("\nExport completed.");
console.log(`Languages: ${Object.keys(bundle).length}`);
console.log(`File size: ${stats.size} bytes`);
console.log(`Output: ${path.resolve(output)}`);