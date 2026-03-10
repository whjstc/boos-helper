// 内存日志系统 - 不依赖控制台，可以在UI上查看
// 用于绕过Boss直聘的反调试机制

export interface LogEntry {
  timestamp: number
  level: 'debug' | 'info' | 'warn' | 'error'
  message: string
  data?: any
}

class MemoryLogger {
  private logs: LogEntry[] = []
  private maxLogs = 1000 // 最多保存1000条日志
  private listeners: Array<(entry: LogEntry) => void> = []

  addLog(level: LogEntry['level'], message: string, data?: any) {
    const entry: LogEntry = {
      timestamp: Date.now(),
      level,
      message,
      data,
    }

    this.logs.push(entry)

    // 限制日志数量
    if (this.logs.length > this.maxLogs) {
      this.logs.shift()
    }

    // 通知监听器
    this.listeners.forEach(listener => listener(entry))
  }

  getLogs(level?: LogEntry['level']): LogEntry[] {
    if (level) {
      return this.logs.filter(log => log.level === level)
    }
    return [...this.logs]
  }

  getRecentLogs(count: number): LogEntry[] {
    return this.logs.slice(-count)
  }

  clearLogs() {
    this.logs = []
  }

  onLog(listener: (entry: LogEntry) => void) {
    this.listeners.push(listener)
    return () => {
      const index = this.listeners.indexOf(listener)
      if (index > -1) {
        this.listeners.splice(index, 1)
      }
    }
  }

  exportLogs(): string {
    return this.logs.map((log) => {
      const time = new Date(log.timestamp).toLocaleString('zh-CN')
      const dataStr = log.data ? `\n  数据: ${JSON.stringify(log.data, null, 2)}` : ''
      return `[${time}] [${log.level.toUpperCase()}] ${log.message}${dataStr}`
    }).join('\n\n')
  }

  // 快捷方法
  debug(message: string, data?: any) {
    this.addLog('debug', message, data)
  }

  info(message: string, data?: any) {
    this.addLog('info', message, data)
  }

  warn(message: string, data?: any) {
    this.addLog('warn', message, data)
  }

  error(message: string, data?: any) {
    this.addLog('error', message, data)
  }
}

export const memoryLogger = new MemoryLogger()

// 扩展原有的 logger，同时写入内存
export function enhanceLogger(originalLogger: any) {
  const levels: Array<LogEntry['level']> = ['debug', 'info', 'warn', 'error']

  levels.forEach((level) => {
    const original = originalLogger[level]
    if (typeof original === 'function') {
      originalLogger[level] = function (...args: any[]) {
        // 调用原始logger（输出到控制台）
        original.apply(originalLogger, args)

        // 同时写入内存
        const message = args.map(arg =>
          typeof arg === 'object' ? JSON.stringify(arg) : String(arg),
        ).join(' ')

        memoryLogger.addLog(level, message, args.length > 1 ? args.slice(1) : undefined)
      }
    }
  })

  return originalLogger
}
