import mongoose from "mongoose";

const clanInviteSchema = new mongoose.Schema(
  {
    clan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Clan",
      required: true,
    },

    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: [
        "pending",
        "accepted",
        "rejected",
        "expired",
      ],
      default: "pending",
    },

    expiresAt: {
      type: Date,
      default: () =>
        new Date(
          Date.now() + 7 * 24 * 60 * 60 * 1000
        ),
    },
  },
  {
    timestamps: true,
  }
);

// Only one pending invite from the same clan
clanInviteSchema.index(
  {
    clan: 1,
    receiver: 1,
    status: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      status: "pending",
    },
  }
);

export default mongoose.model(
  "ClanInvite",
  clanInviteSchema
);