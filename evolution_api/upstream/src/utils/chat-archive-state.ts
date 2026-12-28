// Archive is optional in Baileys partial updates. Never coerce missing values.
export function archiveObservation(input: { archived?: unknown }, source: 'history' | 'app-state' | 'initial') {
  return typeof input.archived === 'boolean'
    ? { archived: input.archived, archiveSource: source, archiveObservedAt: new Date() } : {};
}
