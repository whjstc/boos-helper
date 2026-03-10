// Token 使用统计
import { defineStore } from 'pinia'
import { ref, toRaw } from 'vue'
import { counter } from '@/message'
import { memoryLogger } from '@/utils/memoryLogger'

export interface TokenUsageRecord {
  timestamp: number
  model: string
  promptTokens: number
  completionTokens: number
  totalTokens: number
  purpose: string // 用途：如 "AI招呼语"、"AI筛选" 等
}

export interface TokenStats {
  totalPromptTokens: number
  totalCompletionTokens: number
  totalTokens: number
  totalCalls: number
  records: TokenUsageRecord[]
}

const STORAGE_KEY = 'token-stats'
const MAX_RECORDS = 500 // 降低最大记录数，避免存储超限

export const useTokenStats = defineStore('tokenStats', () => {
  const stats = ref<TokenStats>({
    totalPromptTokens: 0,
    totalCompletionTokens: 0,
    totalTokens: 0,
    totalCalls: 0,
    records: [],
  })

  // 从存储加载统计数据
  async function loadStats() {
    try {
      const data = await counter.storageGet<TokenStats>(STORAGE_KEY, {
        totalPromptTokens: 0,
        totalCompletionTokens: 0,
        totalTokens: 0,
        totalCalls: 0,
        records: [],
      })
      stats.value = data
      memoryLogger.debug('Token统计数据加载成功', {
        totalCalls: data.totalCalls,
        recordsCount: data.records.length,
      })
    }
    catch (error) {
      memoryLogger.error('加载Token统计数据失败', error)
    }
  }

  // 保存统计数据到存储
  async function saveStats() {
    try {
      // 使用 toRaw 将响应式对象转换为纯对象，避免序列化错误
      const rawStats = toRaw(stats.value)

      // 检查数据大小，如果太大则只保留汇总数据
      const dataStr = JSON.stringify(rawStats)
      const sizeKB = new Blob([dataStr]).size / 1024

      if (sizeKB > 7) { // 接近 8KB 限制时
        memoryLogger.warn('Token统计数据过大，清理旧记录', { sizeKB })
        // 只保留最近的记录
        rawStats.records = rawStats.records.slice(-100)
      }

      await counter.storageSet(STORAGE_KEY, rawStats)
    }
    catch (error) {
      memoryLogger.error('保存Token统计数据失败', error)
      // 如果保存失败，尝试只保存汇总数据
      try {
        const summaryOnly = {
          totalPromptTokens: stats.value.totalPromptTokens,
          totalCompletionTokens: stats.value.totalCompletionTokens,
          totalTokens: stats.value.totalTokens,
          totalCalls: stats.value.totalCalls,
          records: [], // 清空详细记录
        }
        await counter.storageSet(STORAGE_KEY, summaryOnly)
        stats.value.records = []
        memoryLogger.warn('Token统计详细记录已清空，仅保留汇总数据')
      }
      catch (fallbackError) {
        memoryLogger.error('保存Token汇总数据也失败', fallbackError)
      }
    }
  }

  // 记录一次 token 使用
  async function recordUsage(record: Omit<TokenUsageRecord, 'timestamp'>) {
    const fullRecord: TokenUsageRecord = {
      ...record,
      timestamp: Date.now(),
    }

    stats.value.records.push(fullRecord)
    stats.value.totalPromptTokens += record.promptTokens
    stats.value.totalCompletionTokens += record.completionTokens
    stats.value.totalTokens += record.totalTokens
    stats.value.totalCalls += 1

    // 限制记录数量，避免存储超限
    if (stats.value.records.length > MAX_RECORDS) {
      stats.value.records = stats.value.records.slice(-MAX_RECORDS)
    }

    await saveStats()
  }

  // 清空统计数据
  async function clearStats() {
    stats.value = {
      totalPromptTokens: 0,
      totalCompletionTokens: 0,
      totalTokens: 0,
      totalCalls: 0,
      records: [],
    }
    await saveStats()
  }

  // 获取按模型分组的统计
  function getStatsByModel() {
    const modelStats: Record<string, {
      promptTokens: number
      completionTokens: number
      totalTokens: number
      calls: number
    }> = {}

    stats.value.records.forEach((record) => {
      if (!modelStats[record.model]) {
        modelStats[record.model] = {
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          calls: 0,
        }
      }
      modelStats[record.model].promptTokens += record.promptTokens
      modelStats[record.model].completionTokens += record.completionTokens
      modelStats[record.model].totalTokens += record.totalTokens
      modelStats[record.model].calls += 1
    })

    return modelStats
  }

  // 获取按用途分组的统计
  function getStatsByPurpose() {
    const purposeStats: Record<string, {
      promptTokens: number
      completionTokens: number
      totalTokens: number
      calls: number
    }> = {}

    stats.value.records.forEach((record) => {
      if (!purposeStats[record.purpose]) {
        purposeStats[record.purpose] = {
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          calls: 0,
        }
      }
      purposeStats[record.purpose].promptTokens += record.promptTokens
      purposeStats[record.purpose].completionTokens += record.completionTokens
      purposeStats[record.purpose].totalTokens += record.totalTokens
      purposeStats[record.purpose].calls += 1
    })

    return purposeStats
  }

  return {
    stats,
    loadStats,
    recordUsage,
    clearStats,
    getStatsByModel,
    getStatsByPurpose,
  }
})

