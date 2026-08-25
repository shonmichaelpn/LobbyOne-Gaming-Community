import { useEffect, useState, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../socket/SocketProvider";

type ReactionUser = {
  _id: string;
  username: string;
  displayName: string;
  avatar?: string;
};

type Reaction = {
  user: ReactionUser;
  emoji: string;
};

type ReplyMessage = {
  _id: string;
  content: string;
  isDeleted: boolean;
  sender: {
    _id: string;
    username: string;
    displayName: string;
    avatar?: string;
  };
};

type ClanMessage = {
  _id: string;
  clan: string;
  content: string;

  sender: {
    _id: string;
    username: string;
    displayName: string;
    avatar?: string;
  };

  createdAt: string;
  isEdited: boolean;
  isDeleted: boolean;

  reactions?: Reaction[];

  replyTo?: ReplyMessage | null;
};

const CLAN_ID = "6a6c3cc5aa13f2aee6bea395";

const formatMessageTime = (date: string) => {
  return new Date(date).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
};

function ClanChat() {
  const socket = useSocket();
  const { user } = useAuth();

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ClanMessage[]>([]);

  const [editingMessageId, setEditingMessageId] =
    useState<string | null>(null);

  const [editingContent, setEditingContent] =
    useState("");

  const [replyingToMessage, setReplyingToMessage] =
    useState<ClanMessage | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const messagesContainerRef =
  useRef<HTMLDivElement | null>(null);

const [currentPage, setCurrentPage] =
  useState(1);

const [hasNextPage, setHasNextPage] =
  useState(false);

const [isLoadingOlder, setIsLoadingOlder] =
  useState(false);

const previousMessageCount = useRef(messages.length);

const hasInitiallyScrolled = useRef(false);

  useEffect(() => {
    if (
      messages.length >
      previousMessageCount.current
    ) {
      const addedMessages =
        messages.length -
        previousMessageCount.current;

      /*
      * If a large batch was added, it is probably
      * pagination rather than a new real-time message.
      */
      if (addedMessages === 1) {
        messagesEndRef.current?.scrollIntoView({
          behavior: "smooth",
        });
      }
    }

    previousMessageCount.current =
      messages.length;
  }, [messages]);

  useEffect(() => {
  // Initial message load
  if (
    messages.length > 0 &&
    !hasInitiallyScrolled.current
  ) {
    messagesEndRef.current?.scrollIntoView({
      behavior: "auto",
    });

    hasInitiallyScrolled.current = true;
    return;
  }

  // Real-time new message
  if (messages.length > 0) {
    const container =
      messagesContainerRef.current;

    if (!container) {
      return;
    }

    const distanceFromBottom =
      container.scrollHeight -
      container.scrollTop -
      container.clientHeight;

    // Only auto-scroll if the user is already
    // near the bottom.
    if (distanceFromBottom < 150) {
      messagesEndRef.current?.scrollIntoView({
        behavior: "smooth",
      });
    }
  }
}, [messages]);

  /*
   * --------------------------------------------------
   * REACTION HELPERS
   * --------------------------------------------------
   */

  const getReactionCount = (
    message: ClanMessage,
    emoji: string
  ) => {
    return (
      message.reactions?.filter(
        (reaction) =>
          reaction.emoji === emoji
      ).length ?? 0
    );
  };

  const hasUserReacted = (
    message: ClanMessage,
    emoji: string
  ) => {
    if (!user) {
      return false;
    }

    return (
      message.reactions?.some(
        (reaction) =>
          reaction.user._id === user.id &&
          reaction.emoji === emoji
      ) ?? false
    );
  };

  /*
   * --------------------------------------------------
   * LOAD MESSAGE HISTORY
   * --------------------------------------------------
   */

  useEffect(() => {
    if (!user) {
      return;
    }

    const loadMessages = async () => {
      try {
        const response = await fetch(
          `http://localhost:5000/api/clan-messages/${CLAN_ID}?page=1&limit=50`,
          {
            credentials: "include",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message);
        }

        setMessages(data.messages);
        setCurrentPage(1);
        setHasNextPage(data.pagination.hasNextPage);
      } catch (error) {
        console.error(
          "❌ Failed to load clan messages:",
          error
        );
      }
    };

    loadMessages();
  }, [user]);

  /*
   * --------------------------------------------------
   * SOCKET LISTENERS
   * --------------------------------------------------
   */

  useEffect(() => {
    /*
     * NEW MESSAGE
     */

    const handleClanMessage = (
      newMessage: ClanMessage
    ) => {
      console.log(
        "📨 New clan message:",
        newMessage
      );

      setMessages((currentMessages) => {
        const alreadyExists =
          currentMessages.some(
            (message) =>
              message._id === newMessage._id
          );

        if (alreadyExists) {
          return currentMessages;
        }

        return [
          ...currentMessages,
          newMessage,
        ];
      });
    };

    /*
     * MESSAGE UPDATED
     */

    const handleClanMessageUpdated = (
      updatedMessage: ClanMessage
    ) => {
      console.log(
        "✏️ Clan message updated:",
        updatedMessage
      );

      setMessages((currentMessages) =>
        currentMessages.map((message) =>
          message._id ===
          updatedMessage._id
            ? updatedMessage
            : message
        )
      );
    };

    /*
     * MESSAGE DELETED
     */

    const handleClanMessageDeleted = (
      deletedMessage: ClanMessage
    ) => {
      console.log(
        "🗑️ Clan message deleted:",
        deletedMessage
      );

      setMessages((currentMessages) =>
        currentMessages.map((message) =>
          message._id ===
          deletedMessage._id
            ? deletedMessage
            : message
        )
      );
    };

    /*
     * REACTION UPDATED
     */

    const handleClanMessageReaction = (
      updatedMessage: ClanMessage
    ) => {
      console.log(
        "❤️ Clan message reaction updated:",
        updatedMessage
      );

      setMessages((currentMessages) =>
        currentMessages.map((message) =>
          message._id ===
          updatedMessage._id
            ? updatedMessage
            : message
        )
      );
    };

    /*
     * REGISTER LISTENERS
     */

    socket.on(
      "clan:message",
      handleClanMessage
    );

    socket.on(
      "clan:message:updated",
      handleClanMessageUpdated
    );

    socket.on(
      "clan:message:deleted",
      handleClanMessageDeleted
    );

    socket.on(
      "clan:message:reaction",
      handleClanMessageReaction
    );

    /*
     * CLEANUP
     */

    return () => {
      socket.off(
        "clan:message",
        handleClanMessage
      );

      socket.off(
        "clan:message:updated",
        handleClanMessageUpdated
      );

      socket.off(
        "clan:message:deleted",
        handleClanMessageDeleted
      );

      socket.off(
        "clan:message:reaction",
        handleClanMessageReaction
      );
    };
  }, [socket]);

  /*
   * --------------------------------------------------
   * SEND MESSAGE
   * --------------------------------------------------
   */

  const handleSendMessage = () => {
    const trimmedMessage =
      message.trim();

    if (!trimmedMessage) {
      return;
    }

    if (!socket.connected) {
      console.error(
        "❌ Socket is not connected"
      );

      return;
    }

    console.log(
      "📤 Attempting to send message"
    );

    console.log(
      "Socket connected:",
      socket.connected
    );

    console.log(
      "Socket ID:",
      socket.id
    );

    socket.emit("clan:message", {
      clanId: CLAN_ID,
      content: trimmedMessage,

      /*
       * If we are replying to a message,
       * send that message's ID.
       *
       * Otherwise send null.
       */
      replyTo:
        replyingToMessage?._id ?? null,
    });

    console.log(
      "📤 Message emitted"
    );

    setMessage("");

    /*
     * Clear reply mode after sending.
     */
    setReplyingToMessage(null);
  };

  /*
   * --------------------------------------------------
   * START REPLY
   * --------------------------------------------------
   */

  const handleReplyMessage = (
    msg: ClanMessage
  ) => {
    if (msg.isDeleted) {
      return;
    }

    setReplyingToMessage(msg);

    /*
     * Focus the message input after
     * selecting Reply.
     */
    setTimeout(() => {
      document
        .getElementById(
          "clan-message-input"
        )
        ?.focus();
    }, 0);
  };

  /*
   * --------------------------------------------------
   * CANCEL REPLY
   * --------------------------------------------------
   */

  const handleCancelReply = () => {
    setReplyingToMessage(null);
  };

  /*
   * --------------------------------------------------
   * EDIT MESSAGE
   * --------------------------------------------------
   */

  const handleEditMessage = async (
    messageId: string
  ) => {
    const trimmedContent =
      editingContent.trim();

    if (!trimmedContent) {
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/clan-messages/${messageId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            content: trimmedContent,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      console.log(
        "✏️ Message edited:",
        data.clanMessage
      );

      setEditingMessageId(null);
      setEditingContent("");
    } catch (error) {
      console.error(
        "❌ Failed to edit message:",
        error
      );
    }
  };

  /*
   * --------------------------------------------------
   * DELETE MESSAGE
   * --------------------------------------------------
   */

  const handleDeleteMessage = async (
    messageId: string
  ) => {
    try {
      const response = await fetch(
        `http://localhost:5000/api/clan-messages/${messageId}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      console.log(
        "🗑️ Message deleted:",
        data.clanMessage
      );
    } catch (error) {
      console.error(
        "❌ Failed to delete message:",
        error
      );
    }
  };

  /*
   * --------------------------------------------------
   * REACTION
   * --------------------------------------------------
   */

  const handleReaction = async (
    messageId: string,
    emoji: string
  ) => {
    try {
      const response = await fetch(
        `http://localhost:5000/api/clan-messages/${messageId}/reaction`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            emoji,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      console.log(
        "❤️ Reaction updated:",
        data.clanMessage
      );
    } catch (error) {
      console.error(
        "❌ Failed to update reaction:",
        error
      );
    }
  };

  const loadOlderMessages = async () => {
    if (isLoadingOlder || !hasNextPage) {
      return;
    }

    const container = messagesContainerRef.current;

    if (!container) {
      return;
    }

    setIsLoadingOlder(true);

    // Remember current scroll position
    const previousScrollHeight =
      container.scrollHeight;

    const previousScrollTop =
      container.scrollTop;

    try {
      const nextPage = currentPage + 1;

      const response = await fetch(
        `http://localhost:5000/api/clan-messages/${CLAN_ID}?page=${nextPage}&limit=50`,
        {
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      setMessages((currentMessages) => [
        ...data.messages,
        ...currentMessages,
      ]);

      setCurrentPage(nextPage);
      setHasNextPage(
        data.pagination.hasNextPage
      );

      // Restore user's position after React renders
      requestAnimationFrame(() => {
        const newScrollHeight =
          container.scrollHeight;

        container.scrollTop =
          previousScrollTop +
          (newScrollHeight -
            previousScrollHeight);
      });
    } catch (error) {
      console.error(
        "❌ Failed to load older messages:",
        error
      );
    } finally {
      setIsLoadingOlder(false);
    }
  };

  /*
   * --------------------------------------------------
   * RENDER
   * --------------------------------------------------
   */

  return (
    <div>
      <h1>Clan Chat</h1>

      {/* ------------------------------------------
          MESSAGES
      ------------------------------------------- */}

      <div>
        {messages.map((msg, index) => {
          const previousMessage =
            messages[index - 1];

          const showSender =
            !previousMessage ||
            previousMessage.sender._id !==
              msg.sender._id;

          const isOwner =
            user?.id === msg.sender._id;

          return (
            <div key={msg._id}>
              {/* Sender */}

              {showSender && (
                <strong>
                  {msg.sender.displayName}
                </strong>
              )}

              {/* --------------------------------
                  EDITING
              --------------------------------- */}

              {editingMessageId ===
              msg._id ? (
                <div>
                  <input
                    type="text"
                    value={editingContent}
                    onChange={(event) =>
                      setEditingContent(
                        event.target.value
                      )
                    }
                    onKeyDown={(event) => {
                      if (
                        event.key ===
                        "Enter"
                      ) {
                        handleEditMessage(
                          msg._id
                        );
                      }

                      if (
                        event.key ===
                        "Escape"
                      ) {
                        setEditingMessageId(
                          null
                        );

                        setEditingContent(
                          ""
                        );
                      }
                    }}
                  />

                  <button
                    onClick={() =>
                      handleEditMessage(
                        msg._id
                      )
                    }
                  >
                    Save
                  </button>

                  <button
                    onClick={() => {
                      setEditingMessageId(
                        null
                      );

                      setEditingContent("");
                    }}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  {/* --------------------------------
                      DELETED MESSAGE
                  --------------------------------- */}

                  {msg.isDeleted ? (
                    <p>
                      This message was
                      deleted.
                    </p>
                  ) : (
                    <>
                      {/* --------------------------------
                          REPLY PREVIEW
                      --------------------------------- */}

                      {msg.replyTo && (
                        <div>
                          <small>
                            Replying to{" "}
                            <strong>
                              {
                                msg
                                  .replyTo
                                  .sender
                                  .displayName
                              }
                            </strong>
                          </small>

                          <p>
                            {msg.replyTo
                              .isDeleted
                              ? "This message was deleted."
                              : msg.replyTo
                                  .content}
                          </p>
                        </div>
                      )}

                      {/* Message content */}

                      <p>
                        {msg.content}
                      </p>

                      {/* Edited indicator */}

                      {msg.isEdited && (
                        <small>
                          {" "}
                          (edited)
                        </small>
                      )}

                      {/* Time */}

                      <small>
                        {" "}
                        {formatMessageTime(
                          msg.createdAt
                        )}
                      </small>

                      {/* --------------------------------
                          REACTIONS
                      --------------------------------- */}

                      <div>
                        <button
                          onClick={() =>
                            handleReaction(
                              msg._id,
                              "👍"
                            )
                          }
                        >
                          👍{" "}
                          {getReactionCount(
                            msg,
                            "👍"
                          )}
                          {hasUserReacted(
                            msg,
                            "👍"
                          ) && " ✓"}
                        </button>

                        <button
                          onClick={() =>
                            handleReaction(
                              msg._id,
                              "❤️"
                            )
                          }
                        >
                          ❤️{" "}
                          {getReactionCount(
                            msg,
                            "❤️"
                          )}
                          {hasUserReacted(
                            msg,
                            "❤️"
                          ) && " ✓"}
                        </button>

                        <button
                          onClick={() =>
                            handleReaction(
                              msg._id,
                              "😂"
                            )
                          }
                        >
                          😂{" "}
                          {getReactionCount(
                            msg,
                            "😂"
                          )}
                          {hasUserReacted(
                            msg,
                            "😂"
                          ) && " ✓"}
                        </button>
                      </div>

                      {/* --------------------------------
                          REPLY
                      --------------------------------- */}

                      <button
                        onClick={() =>
                          handleReplyMessage(
                            msg
                          )
                        }
                      >
                        Reply
                      </button>

                      {/* --------------------------------
                          OWNER CONTROLS
                      --------------------------------- */}

                      {isOwner && (
                        <>
                          <button
                            onClick={() => {
                              setEditingMessageId(
                                msg._id
                              );

                              setEditingContent(
                                msg.content
                              );
                            }}
                          >
                            Edit
                          </button>

                          <button
                            onClick={() =>
                              handleDeleteMessage(
                                msg._id
                              )
                            }
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          );
        })}

        <div ref={messagesEndRef} />
      </div>

      {/* ------------------------------------------
          REPLYING INDICATOR
      ------------------------------------------- */}

      {replyingToMessage && (
        <div>
          <div>
            <strong>
              Replying to{" "}
              {
                replyingToMessage.sender
                  .displayName
              }
            </strong>

            <p>
              {replyingToMessage.content}
            </p>
          </div>

          <button
            onClick={handleCancelReply}
          >
            Cancel
          </button>
        </div>
      )}

      {/* ------------------------------------------
          SEND MESSAGE
      ------------------------------------------- */}

      <div>
        <input
          id="clan-message-input"
          type="text"
          value={message}
          onChange={(event) =>
            setMessage(event.target.value)
          }
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              handleSendMessage();
            }
          }}
          placeholder={
            replyingToMessage
              ? "Type your reply..."
              : "Type a message..."
          }
        />

        <button
          onClick={handleSendMessage}
        >
          Send
        </button>
      </div>
    </div>
  );
}

export default ClanChat;