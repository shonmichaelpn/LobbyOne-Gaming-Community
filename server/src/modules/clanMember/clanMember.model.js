import mongoose from "mongoose";

const clanMemberSchema = new mongoose.Schema(
  {
    clan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Clan",
      required: true,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    role: {
      type: String,
      enum: [
        "leader",
        "coLeader",
        "officer",
        "member",
      ],
      default: "member",
    },
  },
  {
    timestamps: true,
  }
);

clanMemberSchema.index(
  {
    clan: 1,
    user: 1,
  },
  {
    unique: true,
  }
);

// Used when resolving the signed-in user's clan before loading clan chat.
clanMemberSchema.index({ user: 1 });

export default mongoose.model("ClanMember", clanMemberSchema);
