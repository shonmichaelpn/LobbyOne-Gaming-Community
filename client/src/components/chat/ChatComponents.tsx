import type { ReactNode } from "react";
import { ArrowDown, Send, X } from "lucide-react";
import "@/styles/chat.css";

const CHAT_ACCENT_COUNT = 5;

/**
 * Allocates palette positions by first appearance in a conversation. This keeps
 * the first five speakers visually distinct and prevents adjacent new speakers
 * from receiving the same color.
 */
export function getChatAccentIndex(senderIds: string[], messageIndex: number) {
  const assigned = new Map<string, number>();
  let previousAccent = -1;

  for (let index = 0; index <= messageIndex; index += 1) {
    const senderId = senderIds[index];
    let accent = assigned.get(senderId);

    if (accent === undefined) {
      const used = new Set(assigned.values());
      accent = Array.from({ length: CHAT_ACCENT_COUNT }, (_, candidate) => candidate)
        .find((candidate) => !used.has(candidate) && candidate !== previousAccent);

      if (accent === undefined) {
        accent = (previousAccent + 1) % CHAT_ACCENT_COUNT;
      }
      assigned.set(senderId, accent);
    }

    previousAccent = accent;
  }

  return previousAccent < 0 ? 0 : previousAccent;
}

export function ChatReplyBar({
  className,
  contentClass,
  titleClass,
  cancelClass,
  title,
  content,
  onCancel,
}: {
  className: string;
  contentClass?: string;
  titleClass?: string;
  cancelClass?: string;
  title: string;
  content: string;
  onCancel: () => void;
}) {
  return (
    <div className={className}>
      <div className={contentClass}>
        <strong className={titleClass}>{title}</strong>
        <span>{content}</span>
      </div>
      <button type="button" className={cancelClass} aria-label="Cancel" onClick={onCancel}>
        <X aria-hidden="true" />
      </button>
    </div>
  );
}

export function ChatComposer({
  context,
  error,
  value,
  placeholder,
  ariaLabel,
  sendLabel,
  disabled,
  hint,
  sendIcon,
  inputRef,
  onChange,
  onSend,
  onEscape,
}: {
  context?: ReactNode;
  error?: ReactNode;
  value: string;
  placeholder: string;
  ariaLabel: string;
  sendLabel: string;
  disabled: boolean;
  hint?: ReactNode;
  sendIcon?: ReactNode;
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;
  onChange: (value: string) => void;
  onSend: () => void;
  onEscape?: () => void;
}) {
  return (
    <div className="chat-composer">
      {context}
      {error && <p className="chat-composer-error" role="alert">{error}</p>}
      <div className="chat-composer-input-wrapper">
        <textarea
          ref={inputRef}
          rows={1}
          className="chat-composer-input"
          value={value}
          placeholder={placeholder}
          aria-label={ariaLabel}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              onSend();
            }
            if (event.key === "Escape") onEscape?.();
          }}
        />
        <button
          type="button"
          className="chat-composer-send"
          aria-label={sendLabel}
          disabled={disabled}
          onClick={onSend}
        >
          {sendIcon ?? <Send aria-hidden="true" />}
        </button>
      </div>
      {hint && <p className="chat-composer-hint">{hint}</p>}
    </div>
  );
}

export function ChatMessageRow({
  id,
  className,
  avatarClassName,
  avatarSpacerClassName,
  avatar,
  showAvatar,
  showAvatarSpacer,
  contentClassName,
  header,
  toolbar,
  toolbarInsideBubble = false,
  bubbleClassName,
  afterBubble,
  children,
  accentSeed,
  accentIndex,
}: {
  id: string;
  className: string;
  avatarClassName: string;
  avatarSpacerClassName: string;
  avatar?: ReactNode;
  showAvatar: boolean;
  showAvatarSpacer: boolean;
  contentClassName?: string;
  header?: ReactNode;
  toolbar?: ReactNode;
  toolbarInsideBubble?: boolean;
  bubbleClassName?: string;
  afterBubble?: ReactNode;
  children: ReactNode;
  /** Stable sender identifier used to assign a consistent chat accent. */
  accentSeed?: string;
  /** Conversation-assigned accent position. Takes precedence over accentSeed. */
  accentIndex?: number;
}) {
  const seededAccentIndex = accentSeed
    ? Array.from(accentSeed).reduce((total, character) => total + character.charCodeAt(0), 0) % 6
    : 0;
  const resolvedAccentIndex = accentIndex ?? seededAccentIndex;

  return (
    <div id={id} className={`chat-message-row chat-accent-${resolvedAccentIndex} ${className}`}>
      {showAvatar ? (
        <div className={`chat-message-avatar ${avatarClassName}`} aria-hidden="true">{avatar}</div>
      ) : showAvatarSpacer ? (
        <div className={`chat-message-avatar-spacer ${avatarSpacerClassName}`} aria-hidden="true" />
      ) : null}
      {contentClassName ? (
        <div className={`chat-message-content ${contentClassName}`}>
          {!toolbarInsideBubble && toolbar}
          {header && <div className="chat-message-meta">{header}</div>}
          <div className={`chat-message-bubble${bubbleClassName ? ` ${bubbleClassName}` : ""}`} tabIndex={0}>
            {children}
            {toolbarInsideBubble && toolbar}
          </div>
          {afterBubble}
        </div>
      ) : children}
    </div>
  );
}

export function ChatJumpButton({
  className,
  unseenCount,
  onClick,
}: {
  className: string;
  unseenCount: number;
  onClick: () => void;
}) {
  return (
    <button type="button" className={className} onClick={onClick}>
      <ArrowDown aria-hidden="true" />
      {unseenCount > 0 ? `${unseenCount} new ${unseenCount === 1 ? "message" : "messages"}` : "Jump to latest"}
    </button>
  );
}

export function ChatReplyPreview({
  className,
  title,
  content,
  onJump,
}: {
  className: string;
  title: ReactNode;
  content: string;
  onJump?: () => void;
}) {
  const contentMarkup = (
    <>
      <small>{title}</small>
      <span>{content}</span>
    </>
  );

  return onJump ? (
    <button type="button" className={className} onClick={onJump}>
      {contentMarkup}
    </button>
  ) : (
    <div className={className}>{contentMarkup}</div>
  );
}

export function ChatReactionList({
  className,
  buttonClassName,
  reactions,
  disabled = false,
  onToggle,
}: {
  className: string;
  buttonClassName: string;
  reactions: { emoji: string; count: number; names: string[]; reacted: boolean }[];
  disabled?: boolean;
  onToggle: (emoji: string) => void;
}) {
  return (
    <div className={className}>
      {reactions.map(({ emoji, count, names, reacted }) => (
        <button
          key={emoji}
          type="button"
          className={`${buttonClassName}${reacted ? " active" : ""}`}
          title={names.join(", ")}
          aria-pressed={reacted}
          aria-label={`${emoji} ${count}`}
          disabled={disabled}
          onClick={() => onToggle(emoji)}
        >
          <span aria-hidden="true">{emoji}</span>
          <span>{count}</span>
        </button>
      ))}
    </div>
  );
}

export function ChatReactionPicker({
  className,
  activeClassName = "active",
  emojis,
  isActive,
  getAriaLabel,
  onToggle,
}: {
  className: string;
  activeClassName?: string;
  emojis: string[];
  isActive: (emoji: string) => boolean;
  getAriaLabel: (emoji: string, active: boolean) => string;
  onToggle: (emoji: string) => void;
}) {
  return (
    <>
      {emojis.map((emoji) => {
        const active = isActive(emoji);

        return (
          <button
            key={emoji}
            type="button"
            className={`${className}${active ? ` ${activeClassName}` : ""}`}
            aria-label={getAriaLabel(emoji, active)}
            aria-pressed={active}
            onClick={() => onToggle(emoji)}
          >
            {emoji}
          </button>
        );
      })}
    </>
  );
}

export function ChatSendFailure({
  className,
  onRetry,
  onDiscard,
}: {
  className: string;
  onRetry: () => void;
  onDiscard: () => void;
}) {
  return (
    <div className={className} role="alert">
      <span>Not sent.</span>
      <button type="button" onClick={onRetry}>Retry</button>
      <button type="button" onClick={onDiscard}>Remove</button>
    </div>
  );
}
