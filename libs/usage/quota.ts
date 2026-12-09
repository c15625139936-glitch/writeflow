/**
 * 配额模块 —— 读 Supabase profiles 表的真实套餐与当日用量。
 * 跨天重置在读取时判断（比较 quota_reset_at 与今天 0 点），不依赖定时任务。
 */

import { createClient } from '@/libs/supabase/server'
import { PLANS, type PlanId } from '@/libs/payment/types'

export interface QuotaState {
  plan: PlanId
  used: number
  limit: number
  remaining: number
  resetAt: string
}

function startOfToday(): Date {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

function nextResetAt(): string {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

/** 读取当前配额；跨天自动归零 */
export async function getQuota(userId: string): Promise<QuotaState | null> {
  const supabase = await createClient()

  let { data: profile, error } = await supabase
    .from('profiles')
    .select('plan, daily_used, quota_reset_at')
    .eq('id', userId)
    .single()

  if (error || !profile) return null

  const plan = (profile.plan as PlanId) ?? 'free'
  const limit = PLANS[plan]?.dailyQuota ?? 3

  const lastReset = new Date(profile.quota_reset_at as string)
  if (lastReset < startOfToday()) {
    const now = new Date().toISOString()
    const { data: updated } = await supabase
      .from('profiles')
      .update({ daily_used: 0, quota_reset_at: now })
      .eq('id', userId)
      .select('plan, daily_used, quota_reset_at')
      .single()
    if (updated) profile = updated
  }

  const used = (profile.daily_used as number) ?? 0

  return {
    plan,
    used,
    limit,
    remaining: Math.max(limit - used, 0),
    resetAt: nextResetAt(),
  }
}

/**
 * 原子扣减一次配额。
 * 返回扣减后的 used；配额已满返回 null。
 */
export async function consumeQuota(userId: string, limit: number): Promise<number | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('consume_quota', {
    p_user_id: userId,
    p_limit: limit,
  })
  if (error) {
    console.error('[consumeQuota]', error.message)
    return null
  }
  return typeof data === 'number' ? data : null
}
