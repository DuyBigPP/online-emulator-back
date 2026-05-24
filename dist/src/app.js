import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { authRouter } from "./routes/auth.js";
import { gamesRouter } from "./routes/games.js";
import { savesRouter } from "./routes/saves.js";
import { config } from "./config.js";
import { errorHandler, notFound } from "./http-error.js";
export const createApp = () => {
    const app = express();
    app.use(helmet());
    app.use(cors({
        origin: config.frontendOrigin,
        credentials: true,
    }));
    app.use(cookieParser());
    app.use(express.json({ limit: "1mb" }));
    app.get("/api/health", (_req, res) => {
        res.json({ ok: true });
    });
    app.use("/api/auth", authRouter);
    app.use("/api/games", gamesRouter);
    app.use("/api/saves", savesRouter);
    app.use((_req, _res, next) => {
        next(notFound("Route not found"));
    });
    app.use(errorHandler);
    return app;
};
