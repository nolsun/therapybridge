// Applications in Workers KV. Every key expires 72 hours after the application, so nothing
// outlives that window, replies included.
//
//   app:<id>          sealed record {email, answers, createdAt, replyBy, reply, repliedAt}
//                     metadata {createdAt, replyBy, state}: no personal data, for the admin list
//   code:<codeHash>   {id, emailHash}: how a visitor's code + e-mail find their record
import {seal, open} from './crypto.js';

export const KEEP_HOURS = 72;

const expiresAt = createdAt => Math.floor(createdAt / 1000) + KEEP_HOURS * 3600;

export async function saveApplication(env, {id, codeHash, emailHash, record}) {
  const expiration = expiresAt(record.createdAt);
  const meta = {createdAt: record.createdAt, replyBy: record.replyBy, state: 'waiting', variant: record.variant || 'main'};
  await env.APPS.put(`app:${id}`, await seal(env.ENC_KEY, record), {expiration, metadata: meta});
  await env.APPS.put(`code:${codeHash}`, JSON.stringify({id, emailHash}), {expiration});
}

export async function findByCode(env, codeHash) {
  const link = await env.APPS.get(`code:${codeHash}`, 'json');
  return link || null;
}

export async function loadApplication(env, id) {
  const sealed = await env.APPS.get(`app:${id}`);
  return sealed ? open(env.ENC_KEY, sealed) : null;
}

/** Erasure at the visitor's request (KVKK m. 7, m. 11): both keys go at once. */
export async function deleteApplication(env, id, codeHash) {
  await Promise.all([env.APPS.delete(`app:${id}`), env.APPS.delete(`code:${codeHash}`)]);
}

export async function saveReply(env, id, record, reply) {
  const updated = {...record, reply, repliedAt: Date.now()};
  const meta = {createdAt: record.createdAt, replyBy: record.replyBy, state: 'answered', variant: record.variant || 'main'};
  // keep the original expiry: the 72 hours count from the application, not the reply
  await env.APPS.put(`app:${id}`, await seal(env.ENC_KEY, updated), {expiration: expiresAt(record.createdAt), metadata: meta});
  return updated;
}

/** All live applications, newest first, from metadata only (nothing is decrypted). */
export async function listApplications(env) {
  const items = [];
  let cursor;
  do {
    const page = await env.APPS.list({prefix: 'app:', cursor});
    for (const key of page.keys) items.push({id: key.name.slice(4), ...key.metadata});
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return items.sort((a, b) => b.createdAt - a.createdAt);
}
