import fs from "node:fs";
import path from "node:path";

const LOCALES_DIR = "src/i18n/locales";
const ENGLISH_FILE = path.join(LOCALES_DIR, "en", "translation.json");

if (!fs.existsSync(ENGLISH_FILE)) {
    console.error("English reference dictionary not found.");
    process.exit(1);
}

const english = JSON.parse(fs.readFileSync(ENGLISH_FILE, "utf8"));

const languages = fs.readdirSync(LOCALES_DIR, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && entry.name !== "en")
    .map(entry => entry.name);

const backupRoot = path.join(
    LOCALES_DIR,
    `backup-before-repair-${Date.now()}`
);

fs.mkdirSync(backupRoot, { recursive: true });

function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

function merge(target, reference) {
    let added = 0;
    let replaced = 0;

    for (const [key, refValue] of Object.entries(reference)) {
        if (!(key in target)) {
            target[key] = clone(refValue);
            added++;
            continue;
        }

        const refObject = refValue !== null &&
            typeof refValue === "object" &&
            !Array.isArray(refValue);

        const targetObject = target[key] !== null &&
            typeof target[key] === "object" &&
            !Array.isArray(target[key]);

        if (refObject) {
            if (!targetObject) {
                target[key] = {};
                replaced++;
            }

            const result = merge(target[key], refValue);
            added += result.added;
            replaced += result.replaced;
            continue;
        }

        const sameType = Array.isArray(refValue)
            ? Array.isArray(target[key])
            : !Array.isArray(target[key]) &&
              (target[key] === null ||
               typeof target[key] === typeof refValue);

        if (!sameType) {
            target[key] = clone(refValue);
            replaced++;
        }
    }

    return { added, replaced };
}

let totalAdded = 0;
let totalReplaced = 0;

for (const language of languages) {
    const file = path.join(
        LOCALES_DIR,
        language,
        "translation.json"
    );

    if (!fs.existsSync(file)) continue;

    try {
        const original = fs.readFileSync(file, "utf8");
        const dictionary = JSON.parse(original);

        fs.writeFileSync(
            path.join(backupRoot, `${language}-translation.json`),
            original
        );

        const result = merge(dictionary, english);

        fs.writeFileSync(
            file,
            JSON.stringify(dictionary, null, 4) + "\n"
        );

        totalAdded += result.added;
        totalReplaced += result.replaced;

        console.log(
            `${language}: ${result.added} entries added, ` +
            `${result.replaced} incompatible values replaced`
        );
    } catch (error) {
        console.error(`${language} FAILED:`, error.message);
        process.exitCode = 1;
    }
}

console.log("\nREPAIR FINISHED");
console.log("Languages:", languages.length);
console.log("Entries added:", totalAdded);
console.log("Values replaced:", totalReplaced);
console.log("Backups:", backupRoot);