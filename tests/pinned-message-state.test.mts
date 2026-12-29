import test from 'node:test';
import assert from 'node:assert/strict';
import pinState from '../evolution_api/upstream/src/utils/pinned-message-state.ts';
const { observedPin, validPinKey, pinIdentity } = pinState;

const key = { remoteJid:'123@g.us', id:'ABC123', fromMe:true, participant:'456@lid' };
const me = { id:'999@s.whatsapp.net', lid:'999@lid' };
function event(type=1, duration=86400) {
  return { key:{remoteJid:key.remoteJid,fromMe:true}, message:{
    pinInChatMessage:{key:{...key},type,senderTimestampMs:Date.now()},
    messageContextInfo:{messageAddOnDurationInSecs:duration},
  }};
}
test('validates identities without treating LIDs as phone numbers',()=>{
  assert.equal(validPinKey(key),true);
  assert.equal(validPinKey({...key,remoteJid:'123-456@g.us'}),true);
  assert.equal(validPinKey({...key,remoteJid:'invalid'}),false);
  assert.equal(pinIdentity('123@g.us','ABC123'),pinIdentity('123@g.us','ABC123'));
});
test('accepts supported durations and unpin, rejects malformed events',()=>{
  for (const duration of [86400,604800,2592000]) assert.equal(observedPin(event(1,duration),me)?.duration,duration);
  assert.equal(observedPin(event(2,0),me)?.pinned,false);
  assert.equal(observedPin(event(1,42),me),null);
  const bad=event(); bad.message.pinInChatMessage.senderTimestampMs=Date.now()+600000;
  assert.equal(observedPin(bad,me),null);
});
test('normalizes incoming target direction',()=>{
  const incoming=event();
  incoming.key.fromMe=false;
  incoming.message.pinInChatMessage.key={...key,fromMe:false,participant:'999@lid'};
  assert.equal(observedPin(incoming,me)?.key.fromMe,true);
});
test('recovers protobuf timestamps serialized through JSON',()=>{
  const e=event();
  const now=Date.now();
  e.message.pinInChatMessage.senderTimestampMs = {low:now|0,high:Math.floor(now/4294967296),unsigned:true} as any;
  assert.equal(observedPin(e,me)?.stamp,now);
});
test('inverts the sender perspective for an incoming direct-chat pin',()=>{
  const e=event();
  e.key={remoteJid:'123@lid',fromMe:false};
  e.message.pinInChatMessage.key={remoteJid:'123@lid',id:'ABC123',fromMe:false};
  assert.equal(observedPin(e,me)?.key.fromMe,true);
});
