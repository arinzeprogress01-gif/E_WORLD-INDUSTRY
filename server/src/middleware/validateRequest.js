import AppError from "../utils/AppError.js";

export function validateRequest(schema) {
    return function (req, res, next) {
        const result = schema.safeParse(req.body);

        if (!result.success) {
            return next(
                new AppError(
                    "The registration details are invalid.",
                    400,
                    "VALIDATION_ERROR"
                )
            );
        }

        req.validatedBody = result.data;
        next();
    };
}