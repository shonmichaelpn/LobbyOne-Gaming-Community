export const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const formatMessageTime = (date: string) =>
  new Date(date).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export const formatDayLabel = (date: string) => {
  const day = new Date(date);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (isSameDay(day, today)) return "Today";
  if (isSameDay(day, yesterday)) return "Yesterday";

  return day.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: day.getFullYear() !== today.getFullYear() ? "numeric" : undefined,
  });
};
