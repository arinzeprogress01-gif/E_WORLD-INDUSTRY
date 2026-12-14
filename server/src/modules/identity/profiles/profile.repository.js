
import Profile from "./profile.model.js";

export function createProfile(userId) {
    return Profile.create({
        userId,
    });
}

export function findProfileByUserId(userId) {
    return Profile.findOne({
        userId,
    });
}

export function findOrCreateProfile(userId) {
    return Profile.findOneAndUpdate(
        { userId },
        {
            $setOnInsert: {
                userId,
            },
        },
        {
            new: true,
            upsert: true,
            setDefaultsOnInsert: true,
            runValidators: true,
        }
    );
}

export function updateProfileByUserId(userId, updates) {
    return Profile.findOneAndUpdate(
        { userId },
        {
            $set: updates,
        },
        {
            new: true,
            runValidators: true,
        }
    );
}

export function deleteProfileByUserId(userId) {
    return Profile.findOneAndDelete({
        userId,
    });
}
