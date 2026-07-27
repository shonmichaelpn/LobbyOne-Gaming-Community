import FriendRequest from "./friend.model.js";
import User from "../user/user.model.js";

export const sendFriendRequest = async (req, res) => {
  try {
    const senderId = req.user._id;
    const receiverId = req.params.userId;

    // Prevent sending request to yourself
    if (senderId.toString() === receiverId) {
        console.log("Sender:", senderId.toString());
        console.log("Receiver:", receiverId);
        return res.status(400).json({
        message: "You cannot send a friend request to yourself",
      });
    }

    // Check if receiver exists
    const receiver = await User.findById(receiverId);

    if (!receiver) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Check if already friends
    if (receiver.friends.includes(senderId)) {
      return res.status(400).json({
        message: "You are already friends",
      });
    }

    // Check for existing pending request
    const existingRequest = await FriendRequest.findOne({
        $or: [
            { sender: senderId, receiver: receiverId },
            { sender: receiverId, receiver: senderId },
        ],
        status: "pending",
    });

    if (existingRequest) {
      return res.status(400).json({
        message: "Friend request already sent",
      });
    }

    const friendRequest = await FriendRequest.create({
      sender: senderId,
      receiver: receiverId,
    });

    res.status(201).json({
      message: "Friend request sent successfully",
      friendRequest,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Fetch Friend Requests //
export const getFriendRequests = async (req, res) => {
  try {
    const requests = await FriendRequest.find({
      receiver: req.user._id,
      status: "pending",
    })
      .populate("sender", "username displayName avatar")
      .sort({ createdAt: -1 });

    res.status(200).json(requests);

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Accept or Reject Request //
export const acceptFriendRequest = async (req, res) => {
  try {
    const { requestId } = req.params;

    const request = await FriendRequest.findById(requestId);

    if (!request) {
      return res.status(404).json({
        message: "Friend request not found",
      });
    }

    if (request.receiver.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Not authorized",
      });
    }

    if (request.status !== "pending") {
      return res.status(400).json({
        message: "Friend request already processed",
      });
    }

    request.status = "accepted";

    await request.save();

    const sender = await User.findById(request.sender);
    const receiver = await User.findById(request.receiver);

    if (!sender.friends.includes(receiver._id)) {
        sender.friends.push(receiver._id);
    }

        if (!receiver.friends.includes(sender._id)) {
        receiver.friends.push(sender._id);
    }

    await sender.save();
    await receiver.save();

    res.status(200).json({
      message: "Friend request accepted",
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Reject Friend Requests //
export const rejectFriendRequest = async (req, res) => {
  try {
    const { requestId } = req.params;

    const request = await FriendRequest.findById(requestId);

    if (!request) {
      return res.status(404).json({
        message: "Friend request not found",
      });
    }

    if (request.receiver.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Not authorized",
      });
    }

    if (request.status !== "pending") {
      return res.status(400).json({
        message: "Friend request already processed",
      });
    }

    request.status = "rejected";

    await request.save();

    res.status(200).json({
      message: "Friend request rejected",
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Fetch All Friends //
export const getFriends = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate(
        "friends",
        "username displayName avatar status customStatus"
      );

    res.status(200).json(user.friends);

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};