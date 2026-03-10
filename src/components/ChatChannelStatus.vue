<script lang="ts" setup>
import { ElButton, ElDialog, ElTag, ElTooltip } from 'element-plus'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { Message } from '@/composables/useWebSocket/protobuf'
import { logger } from '@/utils/logger'

const channelStatus = ref<'checking' | 'available' | 'unavailable'>('checking')
const channelDetails = ref({
  hasGeekChatCore: false,
  hasChatWebsocket: false,
  hasEventBus: false,
  url: '',
  pathname: '',
})

const debugDialogVisible = ref(false)
const debugInfo = ref<string[]>([])

function checkChannel() {
  channelDetails.value = {
    hasGeekChatCore: 'GeekChatCore' in window && window.GeekChatCore != null,
    hasChatWebsocket: 'ChatWebsocket' in window && window.ChatWebsocket != null,
    hasEventBus: 'EventBus' in window && window.EventBus != null,
    url: window.location.href,
    pathname: window.location.pathname,
  }

  const available = Message.hasAvailableChannel()
  channelStatus.value = available ? 'available' : 'unavailable'

  logger.info('聊天渠道状态检查', {
    status: channelStatus.value,
    details: channelDetails.value,
  })

  return available
}

const statusText = computed(() => {
  switch (channelStatus.value) {
    case 'checking':
      return '检查中...'
    case 'available':
      return '可用'
    case 'unavailable':
      return '不可用'
    default:
      return '未知'
  }
})

const statusType = computed(() => {
  switch (channelStatus.value) {
    case 'checking':
      return 'info'
    case 'available':
      return 'success'
    case 'unavailable':
      return 'danger'
    default:
      return 'info'
  }
})

const tooltipContent = computed(() => {
  return `
当前页面: ${channelDetails.value.pathname}
GeekChatCore: ${channelDetails.value.hasGeekChatCore ? '✅' : '❌'}
ChatWebsocket: ${channelDetails.value.hasChatWebsocket ? '✅' : '❌'}

${channelStatus.value === 'unavailable' ? '提示：聊天渠道只在聊天页面可用，职位列表页面无法使用招呼语功能。' : ''}
  `.trim()
})

let intervalId: number | null = null

onMounted(() => {
  checkChannel()
  // 每5秒检查一次
  intervalId = window.setInterval(checkChannel, 5000)
})

onUnmounted(() => {
  if (intervalId) {
    clearInterval(intervalId)
  }
})

function handleRefresh() {
  checkChannel()
}

function collectDebugInfo() {
  debugInfo.value = []

  // 基本信息
  debugInfo.value.push('=== 基本信息 ===')
  debugInfo.value.push(`时间: ${new Date().toLocaleString('zh-CN')}`)
  debugInfo.value.push(`URL: ${window.location.href}`)
  debugInfo.value.push(`路径: ${window.location.pathname}`)
  debugInfo.value.push('')

  // 聊天渠道状态
  debugInfo.value.push('=== 聊天渠道状态 ===')
  debugInfo.value.push(`状态: ${statusText.value}`)
  debugInfo.value.push(`GeekChatCore: ${channelDetails.value.hasGeekChatCore ? '✅ 存在' : '❌ 不存在'}`)
  debugInfo.value.push(`ChatWebsocket: ${channelDetails.value.hasChatWebsocket ? '✅ 存在' : '❌ 不存在'}`)
  debugInfo.value.push(`EventBus: ${channelDetails.value.hasEventBus ? '⚠️ 存在(已失效)' : '❌ 不存在'}`)
  debugInfo.value.push('')

  // 扩展状态
  debugInfo.value.push('=== 扩展状态 ===')
  const bossHelper = document.querySelector('#boss-helper')
  debugInfo.value.push(`BossHelper元素: ${bossHelper ? '✅ 已挂载' : '❌ 未挂载'}`)

  const wrap = document.querySelector('#wrap') as any
  debugInfo.value.push(`Vue根实例: ${wrap?.__vue__ ? '✅ 存在' : '❌ 不存在'}`)

  const jobHelper = document.querySelector('#boss-helper-job')
  debugInfo.value.push(`Job页面元素: ${jobHelper ? '✅ 已挂载' : '❌ 未挂载'}`)
  debugInfo.value.push('')

  // 页面信息
  debugInfo.value.push('=== 页面信息 ===')
  debugInfo.value.push(`标题: ${document.title}`)
  debugInfo.value.push(`可见性: ${document.visibilityState}`)
  debugInfo.value.push(`焦点: ${document.hasFocus() ? '是' : '否'}`)
  debugInfo.value.push('')

  // 全局对象检查
  debugInfo.value.push('=== 全局对象检查 ===')
  const globalObjects = [
    'GeekChatCore',
    'ChatWebsocket',
    'EventBus',
    '_PAGE',
    'Cookie',
  ]

  for (const obj of globalObjects) {
    const exists = obj in window
    debugInfo.value.push(`${obj}: ${exists ? '✅ 存在' : '❌ 不存在'}`)
  }
  debugInfo.value.push('')

  // 用户信息
  if ('_PAGE' in window && (window as any)._PAGE) {
    debugInfo.value.push('=== 用户信息 ===')
    const page = (window as any)._PAGE
    debugInfo.value.push(`用户ID: ${page.userId || '未知'}`)
    debugInfo.value.push(`用户名: ${page.name || '未知'}`)
    debugInfo.value.push(`身份: ${page.identity === 0 ? '求职者' : '招聘者'}`)
    debugInfo.value.push('')
  }

  // 建议
  debugInfo.value.push('=== 使用建议 ===')
  if (channelStatus.value === 'unavailable') {
    debugInfo.value.push('❌ 当前页面无法使用招呼语功能')
    debugInfo.value.push('💡 建议：关闭招呼语功能，只使用批量投递')
    debugInfo.value.push('💡 原因：Boss直聘的聊天对象只在聊天页面初始化')
    debugInfo.value.push('💡 解决：等待作者提供基于API的解决方案')
  }
  else {
    debugInfo.value.push('✅ 聊天渠道可用，可以正常使用招呼语功能')
  }
}

function handleShowDebugInfo() {
  collectDebugInfo()
  debugDialogVisible.value = true
}

function handleCopyDebugInfo() {
  const text = debugInfo.value.join('\n')
  navigator.clipboard.writeText(text).then(() => {
    alert('调试信息已复制到剪贴板')
  }).catch(() => {
    alert('复制失败，请手动复制')
  })
}

function handleExportDebugInfo() {
  const text = debugInfo.value.join('\n')
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `BossHelper调试信息_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.txt`
  link.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="chat-channel-status">
    <ElTooltip :content="tooltipContent" placement="top">
      <template #default>
        <ElTag :type="statusType" size="small">
          聊天渠道: {{ statusText }}
        </ElTag>
      </template>
    </ElTooltip>
    <ElButton size="small" text @click="handleRefresh">
      刷新
    </ElButton>
    <ElButton size="small" text @click="handleShowDebugInfo">
      调试信息
    </ElButton>

    <ElDialog
      v-model="debugDialogVisible"
      title="调试信息"
      width="600px"
      :close-on-click-modal="false"
    >
      <div class="debug-info-container">
        <pre class="debug-info-content">{{ debugInfo.join('\n') }}</pre>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <ElButton @click="handleCopyDebugInfo">
            复制到剪贴板
          </ElButton>
          <ElButton @click="handleExportDebugInfo">
            导出为文件
          </ElButton>
          <ElButton type="primary" @click="debugDialogVisible = false">
            关闭
          </ElButton>
        </div>
      </template>
    </ElDialog>
  </div>
</template>

<style lang="scss" scoped>
.chat-channel-status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-left: 12px;
}

.debug-info-container {
  max-height: 500px;
  overflow-y: auto;
  background-color: #f5f5f5;
  border-radius: 4px;
  padding: 12px;
}

.debug-info-content {
  margin: 0;
  font-family: 'Courier New', Courier, monospace;
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-wrap: break-word;
  color: #333;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
