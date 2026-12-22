import webpush from 'web-push';
import { config } from '../config.js';
import { Notification, User } from '../models.js';
import type { Types } from 'mongoose';

const hasVapid = !!config.vapid.publicKey && !!config.vapid.privateKey;
if (hasVapid) {
  webpush.setVapidDetails(config.vapid.subject, config.vapid.publicKey, config.vapid.privateKey);
}

export function pushConfigured() {
  return hasVapid;
}

export function pushPublicKey() {
  return config.vapid.publicKey;
}

export interface PushPayload {
  title: string;
  body: string;
  link?: string;
  tag?: string;
}

/** Send a web push to every stored subscription of one user; removes dead subscriptions. */
export async function pushToUser(userId: Types.ObjectId | string, payload: PushPayload): Promise<number> {
  if (!hasVapid) return 0;
  const user = await User.findById(userId);
  if (!user || !user.pushSubs?.length) return 0;
  let sent = 0;
  const dead: string[] = [];
  for (const sub of user.pushSubs) {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint!, keys: { p256dh: sub.keys?.p256dh ?? '', auth: sub.keys?.auth ?? '' } },
        JSON.stringify(payload),
        { TTL: 3600 },
      );
      sent++;
    } catch (e: unknown) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) dead.push(sub.endpoint!);
    }
  }
  if (dead.length) {
    await User.updateOne({ _id: user._id }, { $pull: { pushSubs: { endpoint: { $in: dead } } } });
  }
  return sent;
}

/** Create an in-app notification row and try a web push (fire and forget). */
export async function notifyUser(
  userId: Types.ObjectId | string,
  title: string,
  body: string,
  type = 'general',
  link = '',
) {
  const n = await Notification.create({ userId, type, title, body, link });
  void pushToUser(userId, { title, body, link, tag: type }).catch(() => undefined);
  return n;
}

export async function notifyRole(role: string, title: string, body: string, type = 'general', link = '') {
  const users = await User.find({ role, status: { $ne: 'inactive' } }).select('_id').lean();
  await Promise.all(users.map((u) => notifyUser(u._id as Types.ObjectId, title, body, type, link)));
}
