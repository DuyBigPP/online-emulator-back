export class HttpError extends Error {
    status;
    code;
    constructor(status, code, message) {
        super(message);
        this.status = status;
        this.code = code;
    }
}
export const badRequest = (message) => new HttpError(400, "BAD_REQUEST", message);
export const unauthorized = () => new HttpError(401, "UNAUTHORIZED", "Authentication required");
export const forbidden = () => new HttpError(403, "FORBIDDEN", "Access denied");
export const notFound = (message = "Not found") => new HttpError(404, "NOT_FOUND", message);
export const conflict = (message) => new HttpError(409, "CONFLICT", message);
export const payloadTooLarge = (message) => new HttpError(413, "PAYLOAD_TOO_LARGE", message);
export const errorHandler = (error, _req, res, _next) => {
    if (error instanceof HttpError) {
        res.status(error.status).json({
            error: {
                code: error.code,
                message: error.message,
            },
        });
        return;
    }
    if (error instanceof SyntaxError) {
        res.status(400).json({
            error: {
                code: "BAD_JSON",
                message: "Invalid JSON body",
            },
        });
        return;
    }
    console.error(error);
    res.status(500).json({
        error: {
            code: "INTERNAL_SERVER_ERROR",
            message: "Unexpected server error",
        },
    });
};
