// Union of the messages already on screen and a freshly fetched page, oldest first, by id.
type Timed = { id: string; createdAt: string };

export function mergeMessages<T extends Timed>(current: readonly T[], incoming: readonly T[]): T[] {
  const byId = new Map<string, T>();
  for (const message of current) byId.set(message.id, message);
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort(
    (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
  );
}
