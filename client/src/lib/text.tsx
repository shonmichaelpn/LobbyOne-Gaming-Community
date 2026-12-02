const URL_PATTERN = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]])/g;

// Turns plain http(s) links in a message into real links. Everything else stays
// as plain text, so nothing a user types is ever treated as HTML.
export const renderMessageContent = (text: string) =>
  text.split(URL_PATTERN).map((part, index) =>
    index % 2 === 1 ? (
      <a key={index} href={part} target="_blank" rel="noopener noreferrer nofollow">
        {part}
      </a>
    ) : (
      part
    )
  );
