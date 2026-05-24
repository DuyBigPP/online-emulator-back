import { Router } from "express";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { asyncHandler } from "../async-handler.js";
import { clearSessionCookie, requireAuth, setSessionCookie } from "../auth.js";
import { conflict, unauthorized } from "../http-error.js";
import { parseBody } from "../validation.js";
const router = Router();
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
});
const credentialsSchema = z.object({
    email: z.email().trim().toLowerCase(),
    password: z.string().min(8).max(200),
});
const registerSchema = credentialsSchema.extend({
    displayName: z.string().trim().min(1).max(80).optional(),
});
const publicUserSelect = {
    id: true,
    email: true,
    displayName: true,
    createdAt: true,
};
router.post("/register", authLimiter, asyncHandler(async (req, res) => {
    const body = parseBody(registerSchema, req.body);
    const existing = await prisma.user.findUnique({
        where: { email: body.email },
        select: { id: true },
    });
    if (existing) {
        throw conflict("Email already registered");
    }
    const passwordHash = await bcrypt.hash(body.password, 12);
    const user = await prisma.user.create({
        data: {
            email: body.email,
            passwordHash,
            displayName: body.displayName,
        },
        select: publicUserSelect,
    });
    setSessionCookie(res, user.id);
    res.status(201).json({ user });
}));
router.post("/login", authLimiter, asyncHandler(async (req, res) => {
    const body = parseBody(credentialsSchema, req.body);
    const user = await prisma.user.findUnique({
        where: { email: body.email },
    });
    if (!user || !user.passwordHash) {
        throw unauthorized();
    }
    const isValid = await bcrypt.compare(body.password, user.passwordHash);
    if (!isValid) {
        throw unauthorized();
    }
    setSessionCookie(res, user.id);
    res.json({
        user: {
            id: user.id,
            email: user.email,
            displayName: user.displayName,
            createdAt: user.createdAt,
        },
    });
}));
router.post("/logout", (_req, res) => {
    clearSessionCookie(res);
    res.status(204).send();
});
router.get("/me", requireAuth, asyncHandler(async (req, res) => {
    res.json({ user: req.user });
}));
export { router as authRouter };
