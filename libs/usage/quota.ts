/**
 * 配额计算模块 —— 根据用户订阅计划 + 当日已用次数返回剩余配额。
 *
 * 修订：不再是空实现，按 PLANS 配置读取 plan.dailyQuota；
 * 扣减逻辑留到后续迭代（目前只做"读"不做"写"）。
 */

import { PLANS, type PlanId } from '@/libs/payment/types';

export interface QuotaState {
  plan: PlanId;
  used: number;       // 当日已用次数
  limit: number;      // 计划每日配额
  remaining: number;  // 剩余配额
  resetAt: string;    // 下次重置时间（ISO 字符串，明日 00:00 本地时间）
}

/**
 * 当前用户的计划解析。
 * Demo 阶段：未接入真实用户表，简单 mock ——
 *   带本地存储标记为 basic/pro 的用户返回对应计划；否则 free。
 * 生产接入：从 Supabase profiles 表读 subscription_plan 字段。
 */
function resolvePlan(userId: string | undefined): PlanId {
  if (!userId) return 'free';
  // Mock：根据 userId 哈希决定计划，保证同一 userId 稳定
  const hash = Array.from(userId).reduce((a, c) => a + c.charCodeAt(0), 0);
  if (hash % 7 === 0) return 'pro';
  if (hash % 3 === 0) return 'basic';
  return 'free';
}

/**
 * 当日已用次数。
 * Demo 阶段：mock 返回 0 或少量，保证配额查询可工作。
 * 生产接入：从 user_usage_log 表 COUNT(*) WHERE user_id = ? AND DATE(created_at) = today。
 */
function resolveUsed(userId: string | undefined): number {
  if (!userId) return 0;
  const hash = Array.from(userId).reduce((a, c) => a + c.charCodeAt(0), 0);
  return hash % 11; // 0-10 次
}

function nextResetAt(): string {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  return tomorrow.toISOString();
}

export function getQuota(userId: string | undefined): QuotaState {
  const plan = resolvePlan(userId);
  const limit = PLANS[plan].dailyQuota;
  const used = Math.min(resolveUsed(userId), limit);
  return {
    plan,
    used,
    limit,
    remaining: limit - used,
    resetAt: nextResetAt(),
  };
}

/** 便捷函数：是否还有剩余配额 */
export function hasQuota(userId: string | undefined): boolean {
  return getQuota(userId).remaining > 0;
}
