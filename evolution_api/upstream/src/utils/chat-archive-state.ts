// Archive is optional in Baileys partial updates. Never coerce missing values.
export function archiveObservation(input: { archived?: unknown }, source: 'history' | 'app-state' | 'initial') {
  return typeof input.archived === 'boolean'
    ? { archived: input.archived, archiveSource: source, archiveObservedAt: new Date() } : {};
}

export function appStateArchiveObservation(input: unknown) {
  const event = input as { archiveSyncOrigin?: unknown; archiveSyncValue?: unknown };
  if ((event.archiveSyncOrigin !== 'app-state' && event.archiveSyncOrigin !== 'initial') ||
      typeof event.archiveSyncValue !== 'boolean') return {};
  return archiveObservation({ archived: event.archiveSyncValue }, event.archiveSyncOrigin);
}
