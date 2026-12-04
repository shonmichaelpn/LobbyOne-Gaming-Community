import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { GROUP_WINDOW_MS, NEAR_BOTTOM_PX } from "@/constants/chat";
import { isSameDay } from "@/lib/date";

export function getMessageGrouping(
  current: { createdAt: string; senderId: string },
  previous?: { createdAt: string; senderId: string },
) {
  const currentDate = new Date(current.createdAt);
  const previousDate = previous ? new Date(previous.createdAt) : null;
  const startsDay = !previousDate || !isSameDay(previousDate, currentDate);

  return {
    startsDay,
    startsGroup:
      startsDay ||
      !previous ||
      previous.senderId !== current.senderId ||
      (previousDate ? currentDate.getTime() - previousDate.getTime() : Infinity) > GROUP_WINDOW_MS,
  };
}

export function scrollToChatMessage(id: string, prefix: string) {
  document.getElementById(`${prefix}${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
}

export function useChatScroll<T>({
  containerRef,
  conversationId,
  isLoaded,
  messages,
  isOwnMessage,
}: {
  containerRef: RefObject<HTMLDivElement | null>;
  conversationId: string | null;
  isLoaded: boolean;
  messages: T[];
  isOwnMessage: (message: T) => boolean;
}) {
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [unseenCount, setUnseenCount] = useState(0);
  const isAtBottomRef = useRef(true);
  const previousCountRef = useRef(0);
  const initialConversationRef = useRef<string | null>(null);

  const handleScroll = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const nearBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight < NEAR_BOTTOM_PX;
    isAtBottomRef.current = nearBottom;
    setIsAtBottom(nearBottom);
    if (nearBottom) setUnseenCount(0);
  }, [containerRef]);

  const scrollToLatest = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
    isAtBottomRef.current = true;
    setIsAtBottom(true);
    setUnseenCount(0);
  }, [containerRef]);

  const resetUnseenCount = useCallback(() => setUnseenCount(0), []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !conversationId || !isLoaded) return;

    if (initialConversationRef.current !== conversationId) {
      initialConversationRef.current = conversationId;
      previousCountRef.current = messages.length;
      container.scrollTo({ top: container.scrollHeight, behavior: "auto" });
      isAtBottomRef.current = true;
      setIsAtBottom(true);
      setUnseenCount(0);
      return;
    }

    const added = messages.length - previousCountRef.current;
    previousCountRef.current = messages.length;
    if (added <= 0) return;

    const lastMessage = messages[messages.length - 1];
    if (isOwnMessage(lastMessage) || isAtBottomRef.current) {
      container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
      isAtBottomRef.current = true;
      setIsAtBottom(true);
      setUnseenCount(0);
    } else {
      setUnseenCount((count) => count + added);
    }
  }, [containerRef, conversationId, isLoaded, isOwnMessage, messages]);

  return { isAtBottom, unseenCount, handleScroll, scrollToLatest, resetUnseenCount };
}
