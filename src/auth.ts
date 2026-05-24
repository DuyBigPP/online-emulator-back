import type { RequestHandler, Response } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma.js";
import { config } from "./config.js";
import { unauthorized } from "./http-error.js";

type SessionPayload = jwt.JwtPayload & {
  sub: string;
};

const cookieOptions = {
  httpOnly: true,
  sameSite: (config.isProduction ? "none" : "lax") as "none" | "lax",
  secure: config.isProduction,
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export const setSessionCookie = (res: Response, userId: number) => {
  const token = jwt.sign({}, config.jwtSecret, {
    subject: String(userId),
    expiresIn: "7d",
  });

  res.cookie(config.sessionCookie, token, cookieOptions);
};

export const clearSessionCookie = (res: Response) => {
  res.clearCookie(config.sessionCookie, cookieOptions);
};

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token = req.cookies?.[config.sessionCookie];
  if (!token) {
    next(unauthorized());
    return;
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret) as SessionPayload;
    const userId = Number(payload.sub);

    if (!Number.isInteger(userId)) {
      next(unauthorized());
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, displayName: true },
    });

    if (!user) {
      next(unauthorized());
      return;
    }

    req.user = user;
    next();
  } catch {
    next(unauthorized());
  }
};
