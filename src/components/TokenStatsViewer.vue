<script lang="ts" setup>
import { ElButton, ElDialog, ElTable, ElTableColumn, ElTag } from 'element-plus'
import { computed, ref } from 'vue'
import { useTokenStats } from '@/stores/tokenStats'

const tokenStats = useTokenStats()
const dialogVisible = ref(false)

const statsByModel = computed(() => {
  const stats = tokenStats.getStatsByModel()
  return Object.entries(stats).map(([model, data]) => ({
    model,
    ...data,
  }))
})

const statsByPurpose = computed(() => {
  const stats = tokenStats.getStatsByPurpose()
  return Object.entries(stats).map(([purpose, data]) => ({
    purpose,
    ...data,
  }))
})

function handleOpen() {
  dialogVisible.value = true
}

async function handleClear() {
  if (confirm('确定要清空所有统计数据吗？')) {
    await tokenStats.clearStats()
  }
}

function formatNumber(num: number): string {
  return num.toLocaleString('zh-CN')
}

defineExpose({
  open: handleOpen,
})
</script>

<template>
  <div class="token-stats-viewer">
    <ElButton size="small" text @click="handleOpen">
      Token统计
    </ElButton>

    <ElDialog
      v-model="dialogVisible"
      title="AI Token 使用统计"
      width="900px"
      :close-on-click-modal="false"
    >
      <div class="stats-container">
        <!-- 总体统计 -->
        <div class="stats-summary">
          <div class="stat-card">
            <div class="stat-label">
              总调用次数
            </div>
            <div class="stat-value">
              {{ formatNumber(tokenStats.stats.totalCalls) }}
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-label">
              输入 Token
            </div>
            <div class="stat-value">
              {{ formatNumber(tokenStats.stats.totalPromptTokens) }}
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-label">
              输出 Token
            </div>
            <div class="stat-value">
              {{ formatNumber(tokenStats.stats.totalCompletionTokens) }}
            </div>
          </div>
          <div class="stat-card highlight">
            <div class="stat-label">
              总 Token
            </div>
            <div class="stat-value">
              {{ formatNumber(tokenStats.stats.totalTokens) }}
            </div>
          </div>
        </div>

        <!-- 按模型统计 -->
        <div class="stats-section">
          <h3>按模型统计</h3>
          <ElTable :data="statsByModel" stripe>
            <ElTableColumn prop="model" label="模型" width="200" />
            <ElTableColumn prop="calls" label="调用次数" width="120">
              <template #default="{ row }">
                {{ formatNumber(row.calls) }}
              </template>
            </ElTableColumn>
            <ElTableColumn prop="promptTokens" label="输入Token" width="150">
              <template #default="{ row }">
                {{ formatNumber(row.promptTokens) }}
              </template>
            </ElTableColumn>
            <ElTableColumn prop="completionTokens" label="输出Token" width="150">
              <template #default="{ row }">
                {{ formatNumber(row.completionTokens) }}
              </template>
            </ElTableColumn>
            <ElTableColumn prop="totalTokens" label="总Token" width="150">
              <template #default="{ row }">
                <ElTag type="primary">
                  {{ formatNumber(row.totalTokens) }}
                </ElTag>
              </template>
            </ElTableColumn>
          </ElTable>
        </div>

        <!-- 按用途统计 -->
        <div class="stats-section">
          <h3>按用途统计</h3>
          <ElTable :data="statsByPurpose" stripe>
            <ElTableColumn prop="purpose" label="用途" width="200" />
            <ElTableColumn prop="calls" label="调用次数" width="120">
              <template #default="{ row }">
                {{ formatNumber(row.calls) }}
              </template>
            </ElTableColumn>
            <ElTableColumn prop="promptTokens" label="输入Token" width="150">
              <template #default="{ row }">
                {{ formatNumber(row.promptTokens) }}
              </template>
            </ElTableColumn>
            <ElTableColumn prop="completionTokens" label="输出Token" width="150">
              <template #default="{ row }">
                {{ formatNumber(row.completionTokens) }}
              </template>
            </ElTableColumn>
            <ElTableColumn prop="totalTokens" label="总Token" width="150">
              <template #default="{ row }">
                <ElTag type="success">
                  {{ formatNumber(row.totalTokens) }}
                </ElTag>
              </template>
            </ElTableColumn>
          </ElTable>
        </div>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <ElButton @click="handleClear">
            清空统计
          </ElButton>
          <ElButton type="primary" @click="dialogVisible = false">
            关闭
          </ElButton>
        </div>
      </template>
    </ElDialog>
  </div>
</template>

<style lang="scss" scoped>
.stats-container {
  max-height: 600px;
  overflow-y: auto;
}

.stats-summary {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.stat-card {
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 8px;
  color: white;
  text-align: center;

  &.highlight {
    background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  }
}

.stat-label {
  font-size: 14px;
  opacity: 0.9;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
}

.stats-section {
  margin-bottom: 24px;

  h3 {
    margin-bottom: 12px;
    font-size: 16px;
    color: #333;
  }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
