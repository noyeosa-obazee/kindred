import bcrypt from "bcryptjs";
import express from "express";
import User from "../models/User.js";
import { limitAuthRequests } from "../middleware/rateLimit.js";
import asyncHandler from "../utils/asyncHandler.js";
import HttpError from "../utils/HttpError.js";

const router = express.Router();

function isValidPassword(password) {
  return (
    typeof password === "string" &&
    password.length >= 8 &&
    Buffer.byteLength(password, "utf8") <= 72
  );
}

function publicUser(user) {
  return {
    id: user._id.toString(),
    username: user.username,
    displayName: user.displayName,
  };
}

function startUserSession(req, userId) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error);

      req.session.userId = userId;
      req.session.save((saveError) => {
        if (saveError) return reject(saveError);
        resolve();
      });
    });
  });
}

router.post(
  "/register",
  limitAuthRequests,
  asyncHandler(async (req, res) => {
    const { username, displayName, password } = req.body || {};
    const normalizedUsername =
      typeof username === "string" ? username.trim().toLowerCase() : "";
    const normalizedDisplayName =
      typeof displayName === "string" ? displayName.trim() : "";

    if (
      !/^[a-z0-9_]{3,30}$/.test(normalizedUsername) ||
      !normalizedDisplayName ||
      normalizedDisplayName.length > 80
    ) {
      throw new HttpError(
        400,
        "Use a 3-30 character username and a display name up to 80 characters.",
      );
    }
    if (!isValidPassword(password)) {
      throw new HttpError(
        400,
        "Password must be at least 8 characters and no more than 72 UTF-8 bytes.",
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      username: normalizedUsername,
      displayName: normalizedDisplayName,
      passwordHash,
    });
    await startUserSession(req, user._id.toString());

    res.status(201).json({ user: publicUser(user) });
  }),
);

router.post(
  "/login",
  limitAuthRequests,
  asyncHandler(async (req, res) => {
    const { username, password } = req.body || {};
    const normalizedUsername =
      typeof username === "string" ? username.trim().toLowerCase() : "";

    if (
      !/^[a-z0-9_]{3,30}$/.test(normalizedUsername) ||
      !isValidPassword(password)
    ) {
      throw new HttpError(400, "Enter your username and password.");
    }

    const user = await User.findOne({ username: normalizedUsername }).select(
      "+passwordHash",
    );
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new HttpError(401, "Invalid username or password.");
    }

    user.lastLoginAt = new Date();
    await user.save();
    await startUserSession(req, user._id.toString());

    res.json({ user: publicUser(user) });
  }),
);

router.get(
  "/me",
  asyncHandler(async (req, res) => {
    if (!req.session.userId) {
      throw new HttpError(401, "Please sign in.");
    }

    const user = await User.findById(req.session.userId);
    if (!user) {
      await new Promise((resolve, reject) => {
        req.session.destroy((error) => (error ? reject(error) : resolve()));
      });
      throw new HttpError(401, "Please sign in.");
    }

    res.json({ user: publicUser(user) });
  }),
);

router.post(
  "/logout",
  asyncHandler(async (req, res) => {
    if (req.session) {
      await new Promise((resolve, reject) => {
        req.session.destroy((error) => (error ? reject(error) : resolve()));
      });
    }

    res.clearCookie("kindred.sid", {
      httpOnly: true,
      sameSite: "lax",
    });
    res.sendStatus(204);
  }),
);

export default router;
