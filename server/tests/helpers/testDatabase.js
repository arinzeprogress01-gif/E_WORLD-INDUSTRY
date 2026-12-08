
import mongoose from "mongoose";
import { config } from "../../src/config/app.config.js";

const EXPECTED_TEST_DATABASE = "GreenGigAfrica";

function getDatabaseName(uri) {
    const parsed = new URL(uri);
    return decodeURIComponent(
        parsed.pathname.replace(/^\/+/, "").split("/")[0] || ""
    );
}

export async function connectTestDatabase() {
    if (!config.mongoTestUri) {
        throw new Error("MONGODB_TEST_URI is not configured.");
    }

    const testDatabaseName = getDatabaseName(config.mongoTestUri);
    const mainDatabaseName = getDatabaseName(config.mongoUri);

    if (testDatabaseName !== EXPECTED_TEST_DATABASE) {
        throw new Error(
            `Safety check failed. Expected ${EXPECTED_TEST_DATABASE}, received ${testDatabaseName || "no database name"}.`
        );
    }

    if (mainDatabaseName === EXPECTED_TEST_DATABASE) {
        throw new Error(
            "Safety check failed. The main database points to the test database."
        );
    }

    await mongoose.connect(config.mongoTestUri, {
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 5,
        autoIndex: true,
    });

    const connectedDatabaseName = mongoose.connection.db.databaseName;

    if (connectedDatabaseName !== EXPECTED_TEST_DATABASE) {
        await mongoose.disconnect();

        throw new Error(
            "Connected database does not match the expected test database."
        );
    }

    console.log(`Test database connected: ${connectedDatabaseName}`);
}

export async function disconnectTestDatabase() {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
        console.log("Test database disconnected.");
    }
}