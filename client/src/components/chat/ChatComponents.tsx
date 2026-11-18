import type { ReactNode } from "react";
import { ArrowDown, Send, X } from "lucide-react";

type ChatHeaderProps = {
  className: string;
  icon?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  leading?: ReactNode;
};

export function ChatHeader({ className, icon, title, subtitle, actions, leading }: ChatHeaderProps) {
  return (
    <header className={className}>
      {leading}
      {icon}
      <div className={`${className}-identity`}>
        {typeof title === "string" ? <h2>{title}</h2> : title}
        {subtitle && <span>{subtitle}</span>}
      </div>
      {actions && <div className={`${className}-actions`}>{actions}</div>}
    </header>
  );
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
  className,
  containerClass,
  wrapperClass,
  inputClass,
  sendClass,
  errorClass,
  hintClass,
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
  className: string;
  containerClass?: string;
  wrapperClass?: string;
  inputClass?: string;
  sendClass?: string;
  errorClass?: string;
  hintClass?: string;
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
  const resolvedContainerClass = containerClass ?? `${className}-container`;
  const resolvedWrapperClass = wrapperClass ?? `${className}-input-wrapper`;
  const resolvedInputClass = inputClass ?? `${className}-input`;
  const resolvedSendClass = sendClass ?? `${className}-send`;
  const resolvedErrorClass = errorClass ?? `${className}-error`;
  const resolvedHintClass = hintClass ?? `${className}-hint`;

  return (
    <div className={resolvedContainerClass}>
      {context}
      {error && <p className={resolvedErrorClass} role="alert">{error}</p>}
      <div className={resolvedWrapperClass}>
        <textarea
          ref={inputRef}
          rows={1}
          className={resolvedInputClass}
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
          className={resolvedSendClass}
          aria-label={sendLabel}
          disabled={disabled}
          onClick={onSend}
        >
          {sendIcon ?? <Send aria-hidden="true" />}
        </button>
      </div>
      {hint && <p className={resolvedHintClass}>{hint}</p>}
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
