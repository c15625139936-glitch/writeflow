/**
 * 埋点事件的类型定义。
 * 单独一个文件的原因：客户端也要 import 这个类型，
 * 而 store.ts 里有 service role 客户端，绝不能被打进前端包。
 */

export type TrackEventName =
  | 'pricing_view'
  | 'plan_click'
  | 'checkout_start'
  | 'purchase'
  | 'note_generate'
  | 'signup_submit';

export interface TrackEvent {
  sessionId: string;
  event: TrackEventName;
  userId?: string;
  metadata?: Record<string, unknown>;
  occurredAt?: string;
}
