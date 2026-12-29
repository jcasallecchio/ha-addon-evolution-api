import { createHash } from 'crypto';
import { areJidsSameUser, normalizeMessageContent } from 'baileys';

export const pinDurations = [86400, 604800, 2592000] as const;
export function validPinKey(key: any): boolean {
  return !!key && typeof key.id === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(key.id) &&
    typeof key.remoteJid === 'string' && /^(?:[0-9]+(?::[0-9]+)?@(?:s\.whatsapp\.net|lid)|[0-9]+(?:-[0-9]+)?@g\.us)$/.test(key.remoteJid) &&
    typeof key.fromMe === 'boolean' &&
    (key.participant == null || (typeof key.participant === 'string' && /^[0-9]+(?::[0-9]+)?@(?:s\.whatsapp\.net|lid)$/.test(key.participant)));
}
export function pinIdentity(jid: string, id: string): string {
  return createHash('sha256').update(jid + ':' + id).digest('hex');
}
export function pinTimestamp(value: any): number {
  // Prisma JSON preserves protobuf Long values as plain {low, high, unsigned}.
  if (value && typeof value === 'object' && Number.isInteger(value.low) && Number.isInteger(value.high)) {
    const high = value.unsigned ? value.high >>> 0 : value.high | 0;
    return high * 4294967296 + (value.low >>> 0);
  }
  return Number(value);
}
export function observedPin(message: any, me: any) {
  const content = normalizeMessageContent(message?.message);
  const pin = content?.pinInChatMessage;
  if (!pin?.key || !message?.key?.remoteJid || !me?.id) return null;
  const key = { ...pin.key, remoteJid: message.key.remoteJid };
  if (!message.key.fromMe) {
    if (!key.remoteJid.endsWith('@g.us')) {
      // In a direct chat the embedded key is from the sender's perspective.
      key.fromMe = !key.fromMe;
    } else {
      key.fromMe = !key.fromMe && !!key.participant && (areJidsSameUser(key.participant, me.id) ||
        (!!me.lid && areJidsSameUser(key.participant, me.lid)));
    }
  }
  if (!validPinKey(key) || key.remoteJid !== message?.key?.remoteJid || ![1, 2].includes(pin.type)) return null;
  const stamp = pinTimestamp(pin.senderTimestampMs);
  if (!Number.isSafeInteger(stamp) || stamp <= 0 || stamp > Date.now() + 300000) return null;
  const duration = Number(content?.messageContextInfo?.messageAddOnDurationInSecs);
  if (pin.type === 1 && !pinDurations.includes(duration as any)) return null;
  return { key, stamp, pinned: pin.type === 1, duration: pin.type === 1 ? duration : 0,
    actor: message.key.participant || (message.key.fromMe ? 'self' : message.key.remoteJid) };
}
