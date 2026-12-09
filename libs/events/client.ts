'use client';

import type { TrackEventName } from './types';

const SID_KEY = 'wf_sid';

/** 用 sessionStorage 保存访客 id，同一标签页内保持不变 */
function getSessionId(): string {
  let sid = window.sessionStorage.getItem(SID_KEY);
  if (!sid) {
    sid = 's_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    window.sessionStorage.setItem(SID_KEY, sid);
  }
  return sid;
}

/**
 * 上报一个埋点事件。永不抛错、永不阻塞 UI。
 * keepalive 很关键：checkout_start 这类事件发完就立刻跳页，
 * 没有 keepalive 请求会被中断，漏斗第三格会莫名丢数据。
 */
export function track(event: TrackEventName, metadata?: Record<string, unknown>) {
  try {
    const body = JSON.stringify({
      sessionId: getSessionId(),
      event,
      metadata,
    });
    void fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    });
  } catch {
    /* 埋点失败不影响业务 */
  }
}
