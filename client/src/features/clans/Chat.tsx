import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useClan } from "@/context/ClanContext";
import { useSocket } from "@/socket/SocketProvider";
import { formatDayLabel, formatMessageTime } from "@/lib/date";
import { renderMessageContent } from "@/lib/text";
import { getMessageGrouping, useChatScroll } from "@/lib/chat";
import { ChatComposer, ChatJumpButton, ChatMessageRow, ChatReactionPicker, ChatReactionList, ChatReplyBar, ChatReplyPreview, ChatSendFailure, getChatAccentIndex } from "@/components/chat/ChatComponents";
import { Hash, Menu, MoreVertical, Pencil, Reply as ReplyIcon, Search, Trash2, X } from "lucide-react";
import type { ClanMessage } from "./types";

const REACTION_EMOJIS = ["👍", "❤️", "😂"];
const SEND_TIMEOUT_MS = 15000;

const isTempMessage = (message: ClanMessage) => message._id.startsWith("temp-");

// One entry per emoji, with how many people used it and who they are.
const getReactionSummary = (message: ClanMessage) => {
  const summary = new Map<string, { count: number; names: string[] }>();

  (message.reactions ?? []).forEach(({ emoji, user: reactor }) => {
    const entry = summary.get(emoji) ?? { count: 0, names: [] };
    entry.count += 1;
    entry.names.push(reactor.displayName || reactor.username);
    summary.set(emoji, entry);
  });

  return Array.from(summary, ([emoji, value]) => ({ emoji, ...value }));
};


// ---------------------------------------------------------------------------

export default function ChatArea({ onOpenPanel }: { onOpenPanel: () => void }) {
  const socket = useSocket();
  const { user } = useAuth();
  const { clan } = useClan();

  const [messageInput, setMessageInput] = useState("");
  const [messages, setMessages] = useState<ClanMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [sendError, setSendError] = useState<string | null>(null);
  const [failedIds, setFailedIds] = useState<Set<string>>(new Set());
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [replyingToMessage, setReplyingToMessage] = useState<ClanMessage | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const sendLockRef = useRef(false);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesRef = useRef<ClanMessage[]>(messages);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const isOwnMessage = useCallback((message: ClanMessage) => message.sender._id === user?.id, [user?.id]);
  const { isAtBottom, unseenCount, handleScroll, scrollToLatest } = useChatScroll({
    containerRef: messagesContainerRef,
    conversationId: clan?._id ?? null,
    isLoaded: !isLoading,
    messages,
    isOwnMessage,
  });

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Grow the composer with the text (up to a limit) instead of scrolling sideways.
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 140)}px`;
  }, [messageInput]);

  // A delete needs a second click; if nobody confirms, it quietly goes away.
  useEffect(() => {
    if (!pendingDeleteId) return;
    const timer = window.setTimeout(() => setPendingDeleteId(null), 4000);
    return () => window.clearTimeout(timer);
  }, [pendingDeleteId]);

  // ---- Loading + live updates --------------------------------------------

  useEffect(() => {
    if (!user || !clan) return;

    const controller = new AbortController();
    const loadMessages = async () => {
      setIsLoading(true);
      setLoadError(null);

      try {
        const response = await fetch(`/api/clan-messages/${clan._id}?page=1&limit=50`, {
          credentials: "include",
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);

        setMessages(data.messages);
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Failed to load clan messages:", error);
          setLoadError("Couldn't load messages.");
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };

    void loadMessages();
    return () => controller.abort();
  }, [user, clan, reloadKey]);

  useEffect(() => {
    const handleClanMessage = (newMessage: ClanMessage) => {
      setMessages((currentMessages) => {
        const matchingTempIndex = currentMessages.findIndex((message) => {
          const tempMessage = message as ClanMessage & { clientTempId?: string };
          if (!tempMessage.clientTempId) return false;
          return (
            tempMessage.sender._id === newMessage.sender._id &&
            tempMessage.content === newMessage.content &&
            Math.abs(new Date(tempMessage.createdAt).getTime() - new Date(newMessage.createdAt).getTime()) < 15000
          );
        });

        if (matchingTempIndex >= 0) {
          const nextMessages = [...currentMessages];
          nextMessages[matchingTempIndex] = newMessage;
          return nextMessages;
        }

        const alreadyExists = currentMessages.some((message) => message._id === newMessage._id);
        if (alreadyExists) return currentMessages;
        return [...currentMessages, newMessage];
      });
    };

    const replaceMessage = (updatedMessage: ClanMessage) => {
      setMessages((currentMessages) =>
        currentMessages.map((message) => (message._id === updatedMessage._id ? updatedMessage : message))
      );
    };

    socket.on("clan:message", handleClanMessage);
    socket.on("clan:message:updated", replaceMessage);
    socket.on("clan:message:deleted", replaceMessage);
    socket.on("clan:message:reaction", replaceMessage);

    return () => {
      socket.off("clan:message", handleClanMessage);
      socket.off("clan:message:updated", replaceMessage);
      socket.off("clan:message:deleted", replaceMessage);
      socket.off("clan:message:reaction", replaceMessage);
    };
  }, [socket]);

  // ---- Sending ------------------------------------------------------------

  // If the server never confirms a message, mark it as failed so it can be retried.
  const watchForDelivery = (tempId: string) => {
    window.setTimeout(() => {
      if (messagesRef.current.some((message) => message._id === tempId)) {
        setFailedIds((current) => new Set(current).add(tempId));
      }
    }, SEND_TIMEOUT_MS);
  };

  const offlineMessage = "You're offline, so that message wasn't sent. Check your connection and try again.";

  const handleSendMessage = () => {
    const trimmedMessage = messageInput.trim();
    if (!trimmedMessage || !clan || !user || sendLockRef.current) return;

    // Keep the text in the box if we can't send, instead of losing it.
    if (!socket.connected) {
      setSendError(offlineMessage);
      return;
    }

    sendLockRef.current = true;
    window.setTimeout(() => {
      sendLockRef.current = false;
    }, 500);

    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const optimisticMessage = {
      _id: tempId,
      clientTempId: tempId,
      clan: clan._id,
      content: trimmedMessage,
      sender: {
        _id: user.id,
        username: user.username,
        displayName: user.displayName,
        avatar: undefined,
      },
      createdAt: new Date().toISOString(),
      isEdited: false,
      isDeleted: false,
      reactions: [],
      replyTo: replyingToMessage ?? null,
    } as ClanMessage & { clientTempId: string };

    setMessages((currentMessages) => [...currentMessages, optimisticMessage]);
    setMessageInput("");
    setReplyingToMessage(null);
    setSendError(null);

    socket.emit("clan:message", {
      clanId: clan._id,
      content: trimmedMessage,
      replyTo: replyingToMessage?._id ?? null,
    });

    watchForDelivery(tempId);
  };

  const handleRetryMessage = (message: ClanMessage) => {
    if (!clan) return;
    if (!socket.connected) {
      setSendError(offlineMessage);
      return;
    }

    setSendError(null);
    setFailedIds((current) => {
      const next = new Set(current);
      next.delete(message._id);
      return next;
    });
    // Refresh the timestamp so the server's copy can still be matched to this one.
    setMessages((currentMessages) =>
      currentMessages.map((item) =>
        item._id === message._id ? { ...item, createdAt: new Date().toISOString() } : item
      )
    );

    socket.emit("clan:message", {
      clanId: clan._id,
      content: message.content,
      replyTo: message.replyTo?._id ?? null,
    });

    watchForDelivery(message._id);
  };

  const handleDiscardMessage = (messageId: string) => {
    setMessages((currentMessages) => currentMessages.filter((message) => message._id !== messageId));
    setFailedIds((current) => {
      const next = new Set(current);
      next.delete(messageId);
      return next;
    });
  };

  // ---- Reply / edit / delete / react -------------------------------------

  const handleReplyMessage = (msg: ClanMessage) => {
    if (msg.isDeleted) return;
    setReplyingToMessage(msg);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  };

  const handleJumpToMessage = (messageId: string) => {
    const element = document.getElementById(`clan-msg-${messageId}`);
    if (!element) return;

    element.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightedId(messageId);
    window.setTimeout(() => setHighlightedId(null), 1600);
  };

  const cancelEditing = () => {
    setEditingMessageId(null);
    setEditingContent("");
  };

  const handleEditMessage = async (messageId: string) => {
    const trimmedContent = editingContent.trim();
    if (!trimmedContent) return;

    try {
      const response = await fetch(`/api/clan-messages/${messageId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ content: trimmedContent }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      cancelEditing();
    } catch (error) {
      console.error("❌ Failed to edit message:", error);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    setPendingDeleteId(null);

    try {
      const response = await fetch(`/api/clan-messages/${messageId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
    } catch (error) {
      console.error("❌ Failed to delete message:", error);
    }
  };

  const hasUserReacted = (message: ClanMessage, emoji: string) => {
    if (!user) return false;
    return message.reactions?.some((reaction) => reaction.user._id === user.id && reaction.emoji === emoji) ?? false;
  };

  const handleReaction = async (messageId: string, emoji: string) => {
    if (!user) return;

    const previousMessages = messages;
    const originalMessage = previousMessages.find((message) => message._id === messageId);
    const hasReacted = originalMessage?.reactions?.some(
      (reaction) => reaction.user._id === user.id && reaction.emoji === emoji
    );

    setMessages((currentMessages) =>
      currentMessages.map((message) => {
        if (message._id !== messageId) return message;

        const existingReactions = message.reactions ?? [];
        const nextReactions = hasReacted
          ? existingReactions.filter((reaction) => !(reaction.user._id === user.id && reaction.emoji === emoji))
          : [
              ...existingReactions,
              {
                user: {
                  _id: user.id,
                  username: user.username,
                  displayName: user.displayName,
                },
                emoji,
              },
            ];

        return { ...message, reactions: nextReactions };
      })
    );

    try {
      const response = await fetch(`/api/clan-messages/${messageId}/reaction`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ emoji }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);

      setMessages((currentMessages) =>
        currentMessages.map((message) => (message._id === messageId ? data.clanMessage : message))
      );
    } catch (error) {
      setMessages(previousMessages);
      console.error("❌ Failed to update reaction:", error);
    }
  };

  // ---- Render -------------------------------------------------------------

  const showSkeleton = isLoading && !!clan && messages.length === 0;
  const showEmptyState = !showSkeleton && !loadError && messages.length === 0;

  return (
    <main className="clans-chat-area">
      <header className="clans-chat-header">
        <button
          type="button"
          className="clans-panel-toggle"
          aria-label="Open clan menu"
          aria-controls="clans-left-sidebar"
          onClick={onOpenPanel}
        >
          <Menu aria-hidden="true" />
        </button>
        <div className="clans-channel-info">
          <Hash aria-hidden="true" />
          <div>
            <h2>general</h2>
            <span>Main chat for the clan</span>
          </div>
        </div>
        <div className="clans-chat-actions">
          <button type="button" aria-label="Search">
            <Search aria-hidden="true" />
          </button>
          <button type="button" aria-label="More options">
            <MoreVertical aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="clans-messages-wrap">
        <div
          className="clans-messages-container"
          ref={messagesContainerRef}
          onScroll={handleScroll}
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          aria-label="Clan chat messages"
        >
          <div className="clans-messages">
            {showSkeleton && (
              <div className="clans-skeleton-list" aria-hidden="true">
                {[62, 38, 74, 48, 56].map((width, index) => (
                  <div key={index} className={`clans-skeleton-row${index % 2 ? " own" : ""}`}>
                    <span className="clans-skeleton-avatar" />
                    <span className="clans-skeleton-bubble" style={{ width: `${width}%` }} />
                  </div>
                ))}
              </div>
            )}

            {loadError && (
              <div className="clans-chat-state" role="alert">
                <p>{loadError}</p>
                <button type="button" onClick={() => setReloadKey((key) => key + 1)}>
                  Try again
                </button>
              </div>
            )}

            {showEmptyState && (
              <div className="clans-chat-state">
                <Hash aria-hidden="true" />
                <h3>Welcome to #general</h3>
                <p>No messages yet. Say hi to your clan.</p>
              </div>
            )}

            {messages.map((msg, index) => {
              const previousMessage = messages[index - 1];
              const { startsDay, startsGroup } = getMessageGrouping(
                { createdAt: msg.createdAt, senderId: msg.sender._id },
                previousMessage
                  ? { createdAt: previousMessage.createdAt, senderId: previousMessage.sender._id }
                  : undefined,
              );

              const isOwner = user?.id === msg.sender._id;
              const isPending = isTempMessage(msg);
              const isFailed = failedIds.has(msg._id);
              const isEditing = editingMessageId === msg._id;
              const isConfirmingDelete = pendingDeleteId === msg._id;
              const reactionSummary = getReactionSummary(msg);
              const canJumpToReply = !!msg.replyTo && messages.some((item) => item._id === msg.replyTo?._id);

              const rowClass = [
                "clans-message",
                isOwner ? "own" : "",
                startsGroup ? "starts-group" : "",
                isPending && !isFailed ? "pending" : "",
                isFailed ? "failed" : "",
                highlightedId === msg._id ? "highlighted" : "",
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <Fragment key={msg._id}>
                  {startsDay && (
                    <div className="clans-day-divider" role="separator">
                      <span>{formatDayLabel(msg.createdAt)}</span>
                    </div>
                  )}

                  <ChatMessageRow
                    id={`clan-msg-${msg._id}`}
                    accentIndex={getChatAccentIndex(messages.map((item) => item.sender._id), index)}
                    className={rowClass}
                    avatarClassName="clans-message-avatar"
                    avatarSpacerClassName="clans-message-avatar-spacer"
                    avatar={
                      msg.sender.avatar
                        ? <img src={msg.sender.avatar} alt="" />
                        : (msg.sender.displayName || msg.sender.username).charAt(0).toUpperCase()
                    }
                    showAvatar={!isOwner && startsGroup}
                    showAvatarSpacer={!isOwner && !startsGroup}
                    contentClassName="clans-message-content"
                    header={startsGroup && (
                        <div className="clans-message-header">
                          {!isOwner && <span className="clans-message-user">{msg.sender.displayName}</span>}
                          <time className="clans-message-time" dateTime={msg.createdAt}>
                            {formatMessageTime(msg.createdAt)}
                          </time>
                        </div>
                    )}
                    toolbarInsideBubble
                    toolbar={!isEditing && !msg.isDeleted && !isPending && (
                      <div className={`clans-message-toolbar${isConfirmingDelete ? " confirming" : ""}`}>
                        {isConfirmingDelete ? (
                          <>
                            <button
                              type="button"
                              className="clans-toolbar-confirm"
                              onClick={() => void handleDeleteMessage(msg._id)}
                            >
                              Delete message?
                            </button>
                            <button
                              type="button"
                              aria-label="Keep message"
                              title="Keep message"
                              onClick={() => setPendingDeleteId(null)}
                            >
                              <X aria-hidden="true" />
                            </button>
                          </>
                        ) : (
                          <>
                            <ChatReactionPicker
                              className="clans-toolbar-emoji"
                              emojis={REACTION_EMOJIS}
                              isActive={(emoji) => hasUserReacted(msg, emoji)}
                              getAriaLabel={(emoji) => `React with ${emoji}`}
                              onToggle={(emoji) => void handleReaction(msg._id, emoji)}
                            />
                            <span className="clans-toolbar-divider" aria-hidden="true" />
                            <button
                              type="button"
                              aria-label="Reply"
                              title="Reply"
                              onClick={() => handleReplyMessage(msg)}
                            >
                              <ReplyIcon aria-hidden="true" />
                            </button>
                            {isOwner && (
                              <>
                                <button
                                  type="button"
                                  aria-label="Edit message"
                                  title="Edit"
                                  onClick={() => {
                                    setEditingMessageId(msg._id);
                                    setEditingContent(msg.content);
                                  }}
                                >
                                  <Pencil aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  className="danger"
                                  aria-label="Delete message"
                                  title="Delete"
                                  onClick={() => setPendingDeleteId(msg._id)}
                                >
                                  <Trash2 aria-hidden="true" />
                                </button>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    )}
                    bubbleClassName="clans-message-bubble"
                    afterBubble={
                      <>
                        {!isEditing && !msg.isDeleted && reactionSummary.length > 0 && (
                          <ChatReactionList
                            className="clans-message-reactions"
                            buttonClassName="clans-reaction-button"
                            reactions={reactionSummary.map((reaction) => ({
                              ...reaction,
                              reacted: hasUserReacted(msg, reaction.emoji),
                            }))}
                            disabled={isPending}
                            onToggle={(emoji) => void handleReaction(msg._id, emoji)}
                          />
                        )}

                        {isFailed && (
                          <ChatSendFailure
                            className="clans-send-failed"
                            onRetry={() => handleRetryMessage(msg)}
                            onDiscard={() => handleDiscardMessage(msg._id)}
                          />
                        )}
                      </>
                    }
                  >
                        {isEditing ? (
                          <div className="clans-edit-container">
                            <input
                              type="text"
                              value={editingContent}
                              autoFocus
                              onChange={(e) => setEditingContent(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") void handleEditMessage(msg._id);
                                if (e.key === "Escape") cancelEditing();
                              }}
                              className="clans-edit-input"
                              aria-label="Edit message"
                            />
                            <div className="clans-edit-actions">
                              <span className="clans-edit-hint">Esc to cancel · Enter to save</span>
                              <button type="button" onClick={cancelEditing} className="clans-edit-button">
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleEditMessage(msg._id)}
                                className="clans-edit-button primary"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            {msg.replyTo && (
                              <ChatReplyPreview
                                className={`clans-reply-preview${canJumpToReply ? " jumpable" : ""}`}
                                title={<>Replying to <strong>{msg.replyTo.sender.displayName}</strong></>}
                                content={msg.replyTo.isDeleted ? "This message was deleted." : msg.replyTo.content}
                                onJump={canJumpToReply ? () => handleJumpToMessage(msg.replyTo!._id) : undefined}
                              />
                            )}

                            {msg.isDeleted ? (
                              <p className="clans-deleted-message">This message was deleted.</p>
                            ) : (
                              <p className="clans-message-text">
                                {renderMessageContent(msg.content)}
                                {msg.isEdited && <small className="clans-edited-indicator">(edited)</small>}
                              </p>
                            )}

                          </>
                        )}
                  </ChatMessageRow>
                </Fragment>
              );
            })}
          </div>
        </div>

        {!isAtBottom && (
          <ChatJumpButton
            className="clans-jump-latest"
            unseenCount={unseenCount}
            onClick={scrollToLatest}
          />
        )}
      </div>

      {replyingToMessage && (
        <ChatReplyBar
          className="clans-replying-indicator"
          contentClass="clans-replying-content"
          cancelClass="clans-cancel-reply"
          title={`Replying to ${replyingToMessage.sender.displayName}`}
          content={replyingToMessage.content}
          onCancel={() => setReplyingToMessage(null)}
        />
      )}

      <ChatComposer
        error={sendError}
        value={messageInput}
        placeholder={replyingToMessage ? "Type your reply..." : "Message #general"}
        ariaLabel="Message #general"
        sendLabel="Send message"
        disabled={!messageInput.trim()}
        hint={messageInput.length > 0 ? "Enter to send · Shift+Enter for a new line" : undefined}
        inputRef={inputRef}
        onChange={(value) => {
          setMessageInput(value);
          if (sendError) setSendError(null);
        }}
        onSend={handleSendMessage}
        onEscape={() => {
          if (replyingToMessage) setReplyingToMessage(null);
        }}
      />
    </main>
  );
}
