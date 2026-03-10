<script lang="ts" setup>
import type { LogEntry } from '@/utils/memoryLogger'
import { ElButton, ElDialog } from 'element-plus'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { memoryLogger } from '@/utils/memoryLogger'

const dialogVisible = ref(false)
const logs = ref<LogEntry[]>([])
const filterLevel = ref<LogEntry['level'] | 'all'>('all')

const filteredLogs = computed(() => {
  if (filterLevel.value === 'all') {
    return logs.value
  }
  return logs.value.filter(log => log.level === filterLevel.value)
})

const levelCounts = computed(() => {
  const counts = {
    debug: 0,
    info: 0,
    warn: 0,
    error: 0,
  }
  logs.value.forEach((log) => {
    counts[log.level]++
  })
  return counts
})

let unsubscribe: (() => void) | null = null

onMounted(() => {
  // 订阅新日志
  unsubscribe = memoryLogger.onLog((entry) => {
    logs.value.push(entry)
    // 限制显示的日志数量
    if (logs.value.length > 500) {
      logs.value.shift()
    }
  })

  // 加载现有日志
  logs.value = memoryLogger.getLogs()
})

onUnmounted(() => {
  if (unsubscribe) {
    unsubscribe()
  }
})

function handleOpen() {
  dialogVisible.value = true
}

function handleClear() {
  if (confirm('确定要清空所有日志吗？')) {
    memoryLogger.clearLogs()
    logs.value = []
  }
}

function handleExport() {
  const text = memoryLogger.exportLogs()
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `BossHelper日志_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.txt`
  link.click()
  URL.revokeObjectURL(url)
}

function handleCopy() {
  const text = memoryLogger.exportLogs()
  navigator.clipboard.writeText(text).then(() => {
    alert('日志已复制到剪贴板')
  }).catch((err) => {
    console.error('复制失败:', err)
    alert('复制失败，请手动选择文本复制')
  })
}

function formatTime(timestamp: number): string {
  const date = new Date(timestamp)
  return date.toLocaleTimeString('zh-CN', { hour12: false })
}

function getLevelColor(level: LogEntry['level']): string {
  const colors = {
    debug: '#42CA8C',
    info: '#37C5D6',
    warn: '#EFC441',
    error: '#FF6257',
  }
  return colors[level]
}

function getLevelIcon(level: LogEntry['level']): string {
  const icons = {
    debug: '🐞',
    info: 'ℹ️',
    warn: '⚠️',
    error: '❌',
  }
  return icons[level]
}

defineExpose({
  open: handleOpen,
})
</script>

<template>
  <div class="log-viewer">
    <ElButton size="small" text @click="handleOpen">
      查看日志 ({{ logs.length }})
    </ElButton>

    <ElDialog
      v-model="dialogVisible"
      title="运行日志"
      width="800px"
      :close-on-click-modal="false"
    >
      <div class="log-viewer-container">
        <div class="log-toolbar">
          <div class="log-filters">
            <ElButton
              :type="filterLevel === 'all' ? 'primary' : ''"
              size="small"
              @click="filterLevel = 'all'"
            >
              全部 ({{ logs.length }})
            </ElButton>
            <ElButton
              :type="filterLevel === 'debug' ? 'primary' : ''"
              size="small"
              @click="filterLevel = 'debug'"
            >
              🐞 调试 ({{ levelCounts.debug }})
            </ElButton>
            <ElButton
              :type="filterLevel === 'info' ? 'primary' : ''"
              size="small"
              @click="filterLevel = 'info'"
            >
              ℹ️ 信息 ({{ levelCounts.info }})
            </ElButton>
            <ElButton
              :type="filterLevel === 'warn' ? 'primary' : ''"
              size="small"
              @click="filterLevel = 'warn'"
            >
              ⚠️ 警告 ({{ levelCounts.warn }})
            </ElButton>
            <ElButton
              :type="filterLevel === 'error' ? 'primary' : ''"
              size="small"
              @click="filterLevel = 'error'"
            >
              ❌ 错误 ({{ levelCounts.error }})
            </ElButton>
          </div>
          <div class="log-actions">
            <ElButton size="small" @click="handleCopy">
              复制
            </ElButton>
            <ElButton size="small" @click="handleClear">
              清空
            </ElButton>
            <ElButton size="small" @click="handleExport">
              导出
            </ElButton>
          </div>
        </div>

        <div class="log-content">
          <div
            v-for="(log, index) in filteredLogs"
            :key="index"
            class="log-entry"
            :class="`log-${log.level}`"
          >
            <span class="log-time">{{ formatTime(log.timestamp) }}</span>
            <span class="log-level" :style="{ color: getLevelColor(log.level) }">
              {{ getLevelIcon(log.level) }} {{ log.level.toUpperCase() }}
            </span>
            <span class="log-message">{{ log.message }}</span>
            <pre v-if="log.data" class="log-data">{{ JSON.stringify(log.data, null, 2) }}</pre>
          </div>
          <div v-if="filteredLogs.length === 0" class="log-empty">
            暂无日志
          </div>
        </div>
      </div>

      <template #footer>
        <ElButton type="primary" @click="dialogVisible = false">
          关闭
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<style lang="scss" scoped>
.log-viewer-container {
  display: flex;
  flex-direction: column;
  height: 600px;
}

.log-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  border-bottom: 1px solid #e0e0e0;
  background-color: #f5f5f5;
}

.log-filters {
  display: flex;
  gap: 8px;
}

.log-actions {
  display: flex;
  gap: 8px;
}

.log-content {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
  background-color: #1e1e1e;
  font-family: 'Courier New', Courier, monospace;
  font-size: 12px;
  user-select: text;
  cursor: text;
}

.log-entry {
  padding: 6px 8px;
  margin-bottom: 4px;
  border-radius: 4px;
  background-color: #2d2d2d;
  line-height: 1.6;
  user-select: text;
  cursor: text;

  &.log-debug {
    border-left: 3px solid #42CA8C;
  }

  &.log-info {
    border-left: 3px solid #37C5D6;
  }

  &.log-warn {
    border-left: 3px solid #EFC441;
  }

  &.log-error {
    border-left: 3px solid #FF6257;
    background-color: #3d2626;
  }
}

.log-time {
  color: #888;
  margin-right: 8px;
}

.log-level {
  font-weight: bold;
  margin-right: 8px;
}

.log-message {
  color: #e0e0e0;
}

.log-data {
  margin: 8px 0 0 0;
  padding: 8px;
  background-color: #1a1a1a;
  border-radius: 4px;
  color: #a0a0a0;
  font-size: 11px;
  overflow-x: auto;
}

.log-empty {
  text-align: center;
  padding: 40px;
  color: #888;
}
</style>
