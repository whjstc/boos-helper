import { defineContentScript, injectScript } from '#imports'
import { ProvideContentAdapter, provideContentCounter } from '@/message/contentScript'
import '@/main.scss'
import 'element-plus/theme-chalk/src/message-box.scss'
import 'element-plus/theme-chalk/src/message.scss'

// 早期反反调试脚本 - 简化版,避免性能问题
const earlyAntiDebugScript = `
(function() {
  'use strict';

  // 只在检测到 DevTools 打开时才激活保护
  let devtoolsOpen = false;

  // 检测 DevTools 是否打开
  const checkDevTools = () => {
    const threshold = 160;
    devtoolsOpen = (
      window.outerWidth - window.innerWidth > threshold ||
      window.outerHeight - window.innerHeight > threshold
    );
  };

  checkDevTools();
  window.addEventListener('resize', checkDevTools);

  // 只有在 DevTools 打开时才拦截
  const originalClear = console.clear.bind(console);
  const originalBack = history.back.bind(history);

  let clearCount = 0;
  let backCount = 0;

  const noClear = function() {
    if (!devtoolsOpen) return originalClear();

    clearCount++;
    if (clearCount <= 2) return originalClear();

    // 静默阻止,不输出日志(避免性能问题)
    return;
  };

  const noBack = function() {
    if (!devtoolsOpen) return originalBack();

    backCount++;
    if (backCount > 3) {
      // 静默阻止
      return;
    }
    return originalBack();
  };

  // 使用简单的属性替换,不使用 defineProperty(性能更好)
  console.clear = noClear;
  history.back = noBack;

  // 防止 DevTools 尺寸检测
  Object.defineProperty(window, 'outerHeight', {
    get: function() { return window.innerHeight + 100; }
  });

  Object.defineProperty(window, 'outerWidth', {
    get: function() { return window.innerWidth + 16; }
  });
})();
`

export default defineContentScript({
  matches: ['*://zhipin.com/*', '*://*.zhipin.com/*'],
  runAt: 'document_start',
  async main(_ctx) {
    // 立即注入早期反反调试脚本
    const script = document.createElement('script')
    script.textContent = earlyAntiDebugScript
    ;(document.head || document.documentElement).appendChild(script)
    script.remove()

    provideContentCounter(new ProvideContentAdapter())

    await injectScript('/main-world.js', {
      keepInDom: true,
    })
  },
})
