import "dotenv/config";
const isProduction = process.env.NODE_ENV === "production";
const jwtSecret = process.env.JWT_SECRET ?? (isProduction ? "" : "dev-secret-change-me");
if (!jwtSecret) {
    throw new Error("JWT_SECRET is required in production");
}
export const config = {
    port: Number(process.env.PORT ?? 4000),
    frontendOrigin: process.env.FRONTEND_ORIGIN ?? "http://localhost:5173",
    isProduction,
    jwtSecret,
    sessionCookie: "session",
    maxSaveBytes: 10 * 1024 * 1024,
    maxUserSaveBytes: 50 * 1024 * 1024,
};
