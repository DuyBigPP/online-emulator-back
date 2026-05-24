import { ZodError } from "zod";
import { badRequest } from "./http-error.js";
export const parseBody = (schema, body) => {
    try {
        return schema.parse(body);
    }
    catch (error) {
        if (error instanceof ZodError) {
            throw badRequest(error.issues[0]?.message ?? "Invalid request body");
        }
        throw error;
    }
};
export const parseId = (value, name = "id") => {
    if (typeof value !== "string") {
        throw badRequest(`Invalid ${name}`);
    }
    const id = Number(value);
    if (!Number.isInteger(id) || id <= 0) {
        throw badRequest(`Invalid ${name}`);
    }
    return id;
};
