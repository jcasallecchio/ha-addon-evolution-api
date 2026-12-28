// Archive is optional in Baileys partial updates. Never coerce missing values.
export function archiveObservation(input: { archived?: unknown }, source: 'history' | 'app-state' | 'initial') {
  return typeof input.archived === 'boolean'
    ? { archived: input.archived, archiveSource: source, archiveObservedAt: new Date() } : {};
}

export function archiveShape(input: { archived?: unknown }) {
  if (!Object.prototype.hasOwnProperty.call(input, 'archived')) return 'absent';
  if (input.archived === null) return 'null';
  if (input.archived === true) return 'true';
  if (input.archived === false) return 'false';
  return 'other';
}

// Opt-in diagnostics contain aggregate field shapes only.
export function inspectArchiveBatch(event: string, chats: Array<{ archived?: unknown }>) {
  if (process.env.EVOLUTION_ARCHIVE_SHAPES !== '1') return;
  const counts: Record<string, number> = {};
  for (const chat of chats) {
    const shape = archiveShape(chat);
    counts[shape] = (counts[shape] || 0) + 1;
  }
  console.info('[archive-shapes]', JSON.stringify({ event, counts }));
}
