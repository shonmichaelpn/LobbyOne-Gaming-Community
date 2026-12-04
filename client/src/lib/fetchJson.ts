export async function fetchJson<T>(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<{ response: Response; data: T | null }> {
  const response = await fetch(input, init);
  let data: T | null = null;

  try {
    data = (await response.json()) as T;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }

  return { response, data };
}
