import express from "express";
import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import { generateReply } from "../services/geminiService.js";
import requireAuth from "../middleware/requireAuth.js";
import { limitApiRequests } from "../middleware/rateLimit.js";
import asyncHandler from "../utils/asyncHandler.js";
import HttpError from "../utils/HttpError.js";

const router = express.Router();

router.use(requireAuth);

function validateId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new HttpError(400, "Invalid conversation ID.");
  }
}

function conversationSummary(conversation) {
  return {
    id: conversation._id.toString(),
    title: conversation.title,
    pinned: conversation.pinned,
    createdAt: conversation.createdAt,
    lastUpdated: conversation.lastUpdated,
  };
}

function conversationDetails(conversation) {
  return {
    ...conversationSummary(conversation),
    messages: conversation.messages.map((message) => ({
      sender: message.sender,
      content: message.content,
      timestamp: message.timestamp,
    })),
  };
}

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const conversations = await Conversation.find({
      userId: req.session.userId,
    })
      .sort({ pinned: -1, lastUpdated: -1 })
      .select("title pinned createdAt lastUpdated");

    res.json({
      conversations: conversations.map(conversationSummary),
    });
  }),
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const conversation = await Conversation.create({
      userId: req.session.userId,
    });
    res.status(201).json({ conversation: conversationSummary(conversation) });
  }),
);

router.get(
  "/:conversationId",
  asyncHandler(async (req, res) => {
    validateId(req.params.conversationId);
    const conversation = await Conversation.findOne({
      _id: req.params.conversationId,
      userId: req.session.userId,
    });
    if (!conversation) throw new HttpError(404, "Conversation not found.");

    res.json({ conversation: conversationDetails(conversation) });
  }),
);

router.patch(
  "/:conversationId",
  asyncHandler(async (req, res) => {
    validateId(req.params.conversationId);
    const updates = {};
    const body = req.body || {};

    if (typeof body.pinned === "boolean") updates.pinned = body.pinned;
    if (typeof body.title === "string") {
      const title = body.title.trim();
      if (!title || title.length > 100) {
        throw new HttpError(400, "Title must be between 1 and 100 characters.");
      }
      updates.title = title;
    }
    if (Object.keys(updates).length === 0) {
      throw new HttpError(400, "No valid conversation changes were provided.");
    }

    updates.lastUpdated = new Date();
    const conversation = await Conversation.findOneAndUpdate(
      { _id: req.params.conversationId, userId: req.session.userId },
      { $set: updates },
      { new: true, runValidators: true },
    );
    if (!conversation) throw new HttpError(404, "Conversation not found.");

    res.json({ conversation: conversationSummary(conversation) });
  }),
);

router.delete(
  "/:conversationId",
  asyncHandler(async (req, res) => {
    validateId(req.params.conversationId);
    const result = await Conversation.deleteOne({
      _id: req.params.conversationId,
      userId: req.session.userId,
    });
    if (!result.deletedCount) {
      throw new HttpError(404, "Conversation not found.");
    }

    res.sendStatus(204);
  }),
);

router.post(
  "/:conversationId/messages",
  limitApiRequests,
  asyncHandler(async (req, res) => {
    validateId(req.params.conversationId);
    const content =
      typeof req.body?.content === "string" ? req.body.content.trim() : "";
    if (!content || content.length > 4000) {
      throw new HttpError(400, "Message must be between 1 and 4000 characters.");
    }

    const conversation = await Conversation.findOne({
      _id: req.params.conversationId,
      userId: req.session.userId,
    });
    if (!conversation) throw new HttpError(404, "Conversation not found.");

    const reply = await generateReply(content, conversation.messages);
    const userMessage = {
      sender: "user",
      content,
      timestamp: new Date(),
    };
    const assistantMessage = {
      sender: "bot",
      content: reply,
      timestamp: new Date(),
    };
    const updates = { lastUpdated: new Date() };
    if (conversation.messages.length === 0) {
      updates.title = content.slice(0, 30) + (content.length > 30 ? "..." : "");
    }

    const savedConversation = await Conversation.findOneAndUpdate(
      { _id: conversation._id, userId: req.session.userId },
      {
        $push: {
          messages: { $each: [userMessage, assistantMessage] },
        },
        $set: updates,
      },
      { new: true, runValidators: true },
    );
    if (!savedConversation) {
      throw new HttpError(404, "Conversation not found.");
    }

    res.status(201).json({
      assistantMessage: {
        sender: assistantMessage.sender,
        content: assistantMessage.content,
        timestamp: assistantMessage.timestamp,
      },
      conversation: conversationSummary(savedConversation),
    });
  }),
);

export default router;
