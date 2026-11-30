import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    sender: { type: String, enum: ["user", "bot"], required: true },
    content: { type: String, required: true, maxlength: 20000 },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false },
);

const conversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: { type: String, default: "New Conversation", maxlength: 100 },
    messages: { type: [messageSchema], default: [] },
    pinned: { type: Boolean, default: false },
    lastUpdated: { type: Date, default: Date.now },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

conversationSchema.index({ userId: 1, pinned: -1, lastUpdated: -1 });

const Conversation = mongoose.model("Conversation", conversationSchema);

export default Conversation;
