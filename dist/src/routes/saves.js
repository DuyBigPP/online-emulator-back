import express, { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { asyncHandler } from "../async-handler.js";
import { requireAuth } from "../auth.js";
import { config } from "../config.js";
import { badRequest, notFound, payloadTooLarge } from "../http-error.js";
import { parseId } from "../validation.js";
const router = Router();
const saveLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 60,
    standardHeaders: true,
    legacyHeaders: false,
});
const saveKindSchema = z.enum(["SRAM", "STATE"]).default("SRAM");
const checksumSchema = z.string().trim().min(1).max(128).optional();
router.use(requireAuth);
router.get("/", asyncHandler(async (req, res) => {
    const gameProfileId = typeof req.query.gameProfileId === "string"
        ? parseId(req.query.gameProfileId, "gameProfileId")
        : undefined;
    const saves = await prisma.saveFile.findMany({
        where: {
            userId: req.user.id,
            gameProfileId,
        },
        select: {
            id: true,
            gameProfileId: true,
            slot: true,
            kind: true,
            sizeBytes: true,
            checksum: true,
            createdAt: true,
            updatedAt: true,
        },
        orderBy: [{ updatedAt: "desc" }],
    });
    res.json({ saves });
}));
router.put("/:gameProfileId/:slot", saveLimiter, express.raw({ type: "*/*", limit: config.maxSaveBytes }), asyncHandler(async (req, res) => {
    const gameProfileId = parseId(req.params.gameProfileId, "gameProfileId");
    const slot = parseId(req.params.slot, "slot");
    const kind = saveKindSchema.parse(req.query.kind ?? "SRAM");
    const checksum = checksumSchema.parse(req.query.checksum);
    if (!Buffer.isBuffer(req.body) || req.body.byteLength === 0) {
        throw badRequest("Save file body must be binary");
    }
    if (req.body.byteLength > config.maxSaveBytes) {
        throw payloadTooLarge("Save file exceeds 10MB limit");
    }
    const blob = Uint8Array.from(req.body);
    const game = await prisma.gameProfile.findFirst({
        where: { id: gameProfileId, userId: req.user.id },
        select: { id: true },
    });
    if (!game) {
        throw notFound("Game profile not found");
    }
    const existing = await prisma.saveFile.findUnique({
        where: {
            gameProfileId_slot_kind: { gameProfileId, slot, kind },
        },
        select: { sizeBytes: true },
    });
    const total = await prisma.saveFile.aggregate({
        where: { userId: req.user.id },
        _sum: { sizeBytes: true },
    });
    const nextTotal = (total._sum.sizeBytes ?? 0) - (existing?.sizeBytes ?? 0) + blob.byteLength;
    if (nextTotal > config.maxUserSaveBytes) {
        throw payloadTooLarge("User save storage exceeds 50MB limit");
    }
    const save = await prisma.saveFile.upsert({
        where: {
            gameProfileId_slot_kind: { gameProfileId, slot, kind },
        },
        create: {
            userId: req.user.id,
            gameProfileId,
            slot,
            kind,
            blob,
            sizeBytes: blob.byteLength,
            checksum,
        },
        update: {
            blob,
            sizeBytes: blob.byteLength,
            checksum,
        },
        select: {
            id: true,
            gameProfileId: true,
            slot: true,
            kind: true,
            sizeBytes: true,
            checksum: true,
            createdAt: true,
            updatedAt: true,
        },
    });
    res.json({ save });
}));
router.get("/:id/download", asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const save = await prisma.saveFile.findFirst({
        where: { id, userId: req.user.id },
    });
    if (!save) {
        throw notFound("Save file not found");
    }
    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader("Content-Disposition", `attachment; filename="save-${save.id}-${save.kind}.bin"`);
    res.send(Buffer.from(save.blob));
}));
router.delete("/:id", asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    await prisma.saveFile.deleteMany({
        where: { id, userId: req.user.id },
    });
    res.status(204).send();
}));
export { router as savesRouter };
