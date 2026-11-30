import express from "express";
import MongoStore from "connect-mongo";
import session from "express-session";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "./config/env.js";
import authRoutes from "./routes/authRoutes.js";
import conversationRoutes from "./routes/conversationRoutes.js";
import errorHandler from "./middleware/errorHandler.js";

const app = express();
const distDirectory = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "dist",
);

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(express.json({ limit: "64kb" }));
app.use(
  session({
    name: "kindred.sid",
    secret: config.sessionSecret,
    store: MongoStore.create({
      mongoUrl: config.mongoUri,
      collectionName: "sessions",
      ttl: config.sessionMaxAgeMs / 1000,
    }),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: "auto",
      sameSite: "lax",
      maxAge: config.sessionMaxAgeMs,
    },
  }),
);

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});
app.use("/api/auth", authRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API endpoint not found." });
});

app.use(express.static(distDirectory));
app.get("*", (req, res, next) => {
  if (req.path.includes(".")) return res.sendStatus(404);
  res.sendFile(path.join(distDirectory, "index.html"), (error) => {
    if (error) next(error);
  });
});

app.use(errorHandler);

export default app;
