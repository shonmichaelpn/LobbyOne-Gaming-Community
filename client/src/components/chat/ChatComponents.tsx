import type { ReactNode } from "react";
import { ArrowDown, Send, X } from "lucide-react";
import "@/styles/chat.css";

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
}) {
  return (
    <div id={id} className={className}>
      {showAvatar ? (
        <div className={avatarClassName} aria-hidden="true">{avatar}</div>
      ) : showAvatarSpacer ? (
        <div className={avatarSpacerClassName} aria-hidden="true" />
      ) : null}
      {contentClassName ? (
        <div className={contentClassName}>
          {!toolbarInsideBubble && toolbar}
          {header}
          <div className={bubbleClassName} tabIndex={0}>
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
