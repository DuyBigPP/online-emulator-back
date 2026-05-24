import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { asyncHandler } from "../async-handler.js";
import { requireAuth } from "../auth.js";
import { notFound } from "../http-error.js";
import { parseBody, parseId } from "../validation.js";
const router = Router();
const consoleSchema = z.enum(["DS", "GBA", "GBC", "GB", "N64", "SNES", "NES"]);
const createGameSchema = z.object({
    console: consoleSchema,
    displayName: z.string().trim().min(1).max(160),
    fileName: z.string().trim().min(1).max(255),
    fileSize: z.number().int().positive().max(1024 * 1024 * 1024),
    sha256: z.string().regex(/^[a-f0-9]{64}$/i),
    lastPlayedAt: z.iso.datetime().optional(),
});
const updateGameSchema = z.object({
    displayName: z.string().trim().min(1).max(160).optional(),
    lastPlayedAt: z.iso.datetime().nullable().optional(),
});
router.use(requireAuth);
router.get("/", asyncHandler(async (req, res) => {
    const games = await prisma.gameProfile.findMany({
        where: { userId: req.user.id },
        orderBy: [{ lastPlayedAt: "desc" }, { createdAt: "desc" }],
    });
    res.json({ games });
}));
router.post("/", asyncHandler(async (req, res) => {
    const body = parseBody(createGameSchema, req.body);
    const game = await prisma.gameProfile.upsert({
        where: {
            userId_console_sha256: {
                userId: req.user.id,
                console: body.console,
                sha256: body.sha256.toLowerCase(),
            },
        },
        create: {
            userId: req.user.id,
            console: body.console,
            displayName: body.displayName,
            fileName: body.fileName,
            fileSize: body.fileSize,
            sha256: body.sha256.toLowerCase(),
            lastPlayedAt: body.lastPlayedAt ? new Date(body.lastPlayedAt) : undefined,
        },
        update: {
            displayName: body.displayName,
            fileName: body.fileName,
            fileSize: body.fileSize,
            lastPlayedAt: body.lastPlayedAt ? new Date(body.lastPlayedAt) : undefined,
        },
    });
    res.status(201).json({ game });
}));
router.patch("/:id", asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const body = parseBody(updateGameSchema, req.body);
    const existing = await prisma.gameProfile.findFirst({
        where: { id, userId: req.user.id },
        select: { id: true },
    });
    if (!existing) {
        throw notFound("Game profile not found");
    }
    const game = await prisma.gameProfile.update({
        where: { id },
        data: {
            displayName: body.displayName,
            lastPlayedAt: body.lastPlayedAt === undefined
                ? undefined
                : body.lastPlayedAt === null
                    ? null
                    : new Date(body.lastPlayedAt),
        },
    });
    res.json({ game });
}));
router.delete("/:id", asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    await prisma.gameProfile.deleteMany({
        where: { id, userId: req.user.id },
    });
    res.status(204).send();
}));
export { router as gamesRouter };
