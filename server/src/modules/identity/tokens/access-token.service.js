
import { SignJWT, jwtVerify } from "jose";
import { config } from "../../../config/app.config.js";

const TOKEN_ISSUER = "e-world-api";
const TOKEN_AUDIENCE = "e-world-client";

export async function createAccessToken({
    userId,
    accountType,
    sessionId,
}) {
    if (!userId || !accountType || !sessionId) {
        throw new Error(
            "User ID, account type and session ID are required."
        );
    }

    return new SignJWT({
        accountType,
        sid: String(sessionId),
    })
        .setProtectedHeader({ alg: "HS256", typ: "JWT" })
        .setSubject(String(userId))
        .setIssuer(TOKEN_ISSUER)
        .setAudience(TOKEN_AUDIENCE)
        .setIssuedAt()
        .setExpirationTime(config.accessTokenTtl)
        .sign(config.accessTokenSecret);
}

export async function verifyAccessToken(token) {
    const { payload } = await jwtVerify(
        token,
        config.accessTokenSecret,
        {
            algorithms: ["HS256"],
            issuer: TOKEN_ISSUER,
            audience: TOKEN_AUDIENCE,
        }
    );

    if (!payload.sub || !payload.sid || !payload.accountType) {
        throw new Error("Access token claims are incomplete.");
    }

    return payload;
}
