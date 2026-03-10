/**
 * 反检测工具 - 隐藏浏览器自动化特征
 * 用于绕过 Boss 直聘的反爬虫检测
 */

export function setupAntiDetection() {
  // 只在浏览器环境中执行
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return
  }

  // 1. 隐藏 webdriver 属性
  try {
    Object.defineProperty(navigator, 'webdriver', {
      get: () => false,
      configurable: true,
    })
  } catch (e) {
    console.warn('[AntiDetection] Failed to override webdriver:', e)
  }

  // 2. 覆盖 chrome.runtime (如果存在)
  // Boss 直聘可能检测 chrome.runtime 来判断是否为扩展环境
  if (window.chrome && window.chrome.runtime) {
    try {
      // 保存原始的 runtime 对象供扩展内部使用
      const originalRuntime = window.chrome.runtime

      // 创建一个代理对象,对外隐藏但内部可用
      Object.defineProperty(window.chrome, 'runtime', {
        get: () => {
          // 检查调用栈,如果是扩展内部调用则返回真实对象
          const stack = new Error().stack || ''
          if (stack.includes('chrome-extension://') || stack.includes('main-world.js')) {
            return originalRuntime
          }
          // 对外部代码返回 undefined
          return undefined
        },
        configurable: true,
      })
    } catch (e) {
      console.warn('[AntiDetection] Failed to override chrome.runtime:', e)
    }
  }

  // 3. 修复 Chrome 对象的其他属性
  if (window.chrome) {
    // 确保 loadTimes 和 csi 存在(正常浏览器应该有)
    if (!window.chrome.loadTimes) {
      window.chrome.loadTimes = function() {
        return {
          commitLoadTime: Date.now() / 1000 - Math.random() * 10,
          connectionInfo: 'http/1.1',
          finishDocumentLoadTime: Date.now() / 1000 - Math.random() * 5,
          finishLoadTime: Date.now() / 1000 - Math.random() * 3,
          firstPaintAfterLoadTime: 0,
          firstPaintTime: Date.now() / 1000 - Math.random() * 8,
          navigationType: 'Other',
          npnNegotiatedProtocol: 'http/1.1',
          requestTime: Date.now() / 1000 - Math.random() * 15,
          startLoadTime: Date.now() / 1000 - Math.random() * 12,
          wasAlternateProtocolAvailable: false,
          wasFetchedViaSpdy: false,
          wasNpnNegotiated: false,
        }
      }
    }

    if (!window.chrome.csi) {
      window.chrome.csi = function() {
        return {
          onloadT: Date.now(),
          pageT: Date.now() - performance.timing.navigationStart,
          startE: performance.timing.navigationStart,
          tran: 15,
        }
      }
    }
  }

  // 4. 覆盖 permissions.query 以避免检测
  if (navigator.permissions && navigator.permissions.query) {
    try {
      const originalQuery = navigator.permissions.query
      navigator.permissions.query = function(parameters: any) {
        // 对于 notifications 权限,返回正常状态
        if (parameters.name === 'notifications') {
          return Promise.resolve({ state: 'default' } as PermissionStatus)
        }
        return originalQuery.call(navigator.permissions, parameters)
      }
    } catch (e) {
      console.warn('[AntiDetection] Failed to override permissions.query:', e)
    }
  }

  // 5. 隐藏 Selenium/Phantom 等自动化工具特征
  ;(window as any)._phantom = undefined
  ;(window as any)._selenium = undefined
  ;(window as any).callPhantom = undefined
  ;(window as any).callSelenium = undefined
  ;(window as any).__nightmare = undefined
  ;(window as any).__webdriver_script_fn = undefined

  // 6. 修复 plugins 和 mimeTypes (自动化浏览器通常为空)
  if (navigator.plugins && navigator.plugins.length === 0) {
    try {
      // 添加一些常见的插件
      Object.defineProperty(navigator, 'plugins', {
        get: () => {
          return [
            {
              name: 'Chrome PDF Plugin',
              filename: 'internal-pdf-viewer',
              description: 'Portable Document Format',
              length: 1,
            },
            {
              name: 'Chrome PDF Viewer',
              filename: 'mhjfbmdgcfjbbpaeojofohoefgiehjai',
              description: '',
              length: 1,
            },
            {
              name: 'Native Client',
              filename: 'internal-nacl-plugin',
              description: '',
              length: 2,
            },
          ]
        },
        configurable: true,
      })
    } catch (e) {
      console.warn('[AntiDetection] Failed to override plugins:', e)
    }
  }

  // 7. 修复 languages (自动化浏览器可能只有一个语言)
  if (navigator.languages && navigator.languages.length === 1) {
    try {
      Object.defineProperty(navigator, 'languages', {
        get: () => ['zh-CN', 'zh', 'en-US', 'en'],
        configurable: true,
      })
    } catch (e) {
      console.warn('[AntiDetection] Failed to override languages:', e)
    }
  }

  console.log('[AntiDetection] 反检测脚本已加载')
}
