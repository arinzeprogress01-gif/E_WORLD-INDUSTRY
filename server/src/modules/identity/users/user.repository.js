
import User from "./user.model.js";

export function createUser(userData) {
    return User.create(userData);
}

export function findUserByEmail(email, options = {}) {
    const query = User.findOne({ email });

    if (options.includePassword) {
        query.select("+passwordHash");
    }

    return query;
}

export function findUserByUsername(username) {
    return User.findOne({ username });
}

export function findUserById(userId) {
    return User.findById(userId);
}

export function updateUserLastLogin(userId) {
    return User.findByIdAndUpdate(
        userId,
        { lastLoginAt: new Date() },
        { returnDocument: "after" }
    );
}

export function activateUserEmail(userId, verifiedAt = new Date()) {
    return User.findOneAndUpdate(
        {
            _id: userId,
            status: "pending",
            emailVerifiedAt: null,
        },
        {
            $set: {
                status: "active",
                emailVerifiedAt: verifiedAt,
            },
        },
        {
            returnDocument: "after",
            runValidators: true,
        }
    );
}