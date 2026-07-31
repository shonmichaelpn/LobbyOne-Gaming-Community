import mongoose from "mongoose";

const clanSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },

    tag: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 6,
    },

    description: {
      type: String,
      default: "",
      maxlength: 300,
    },

    icon: {
      type: String,
      default: "",
    },

    banner: {
      type: String,
      default: "",
    },

    leader: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    memberLimit: {
      type: Number,
      enum: [20, 50, 80],
      default: 20,
    },

    privacy: {
      type: String,
      enum: ["public", "private"],
      default: "public",
    },

    inviteCode: {
      type: String,
      unique: true,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },

    deletedAt: Date,
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Clan", clanSchema);