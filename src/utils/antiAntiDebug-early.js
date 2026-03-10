// 反反调试脚本 - 在页面脚本之前执行
// 这个脚本会被注入到页面的最早阶段

(function() {
  'use strict';

  console.log('[AntiAntiDebug-Early] 早期反反调试脚本开始执行');

  // 保存原始方法
  const originalClear = console.clear.bind(console);
  const originalBack = history.back.bind(history);
  const originalGo = history.go.bind(history);

  let clearAttempts = 0;
  let backAttempts = 0;
  let lastClearTime = 0;
  let lastBackTime = 0;

  // 创建不可变的替代方法
  const noClear = function() {
    clearAttempts++;
    const now = Date.now();

    if (now - lastClearTime < 1000) {
      console.log(`[AntiAntiDebug] 阻止了第 ${clearAttempts} 次快速 console.clear`);
      return;
    }

    if (clearAttempts <= 2) {
      lastClearTime = now;
      return originalClear();
    }

    console.log(`[AntiAntiDebug] 阻止了第 ${clearAttempts} 次 console.clear`);
  };

  const noBack = function() {
    backAttempts++;
    const now = Date.now();

    if (now - lastBackTime < 1000) {
      console.warn(`[AntiAntiDebug] 阻止了第 ${backAttempts} 次快速 history.back`);
      return;
    }

    lastBackTime = now;
    console.warn(`[AntiAntiDebug] 允许用户主动后退`);
    // 如果是用户主动点击后退,允许执行
    // 但如果是脚本快速调用,则阻止
    return originalBack();
  };

  const noGo = function(delta) {
    if (delta && delta < 0) {
      console.warn(`[AntiAntiDebug] 阻止了 history.go(${delta})`);
      return;
    }
    return originalGo(delta);
  };

  // 使用 Object.defineProperty 保护
  try {
    Object.defineProperty(console, 'clear', {
      get: function() { return noClear; },
      set: function() {
        console.warn('[AntiAntiDebug] 阻止重写 console.clear');
      },
      configurable: false
    });
  } catch (e) {
    console.error('[AntiAntiDebug] 无法保护 console.clear:', e);
  }

  try {
    Object.defineProperty(history, 'back', {
      get: function() { return noBack; },
      set: function() {
        console.warn('[AntiAntiDebug] 阻止重写 history.back');
      },
      configurable: false
    });
  } catch (e) {
    console.error('[AntiAntiDebug] 无法保护 history.back:', e);
  }

  try {
    Object.defineProperty(history, 'go', {
      get: function() { return noGo; },
      set: function() {
        console.warn('[AntiAntiDebug] 阻止重写 history.go');
      },
      configurable: false
    });
  } catch (e) {
    console.error('[AntiAntiDebug] 无法保护 history.go:', e);
  }

  // 防止 DevTools 检测
  Object.defineProperty(window, 'outerHeight', {
    get: function() {
      return window.innerHeight + 100;
    },
    configurable: true
  });

  Object.defineProperty(window, 'outerWidth', {
    get: function() {
      return window.innerWidth + 16;
    },
    configurable: true
  });

  // 重写 Function 构造函数以过滤 debugger
  const originalFunction = window.Function;
  window.Function = new Proxy(originalFunction, {
    construct: function(target, args) {
      const code = args[args.length - 1];
      if (typeof code === 'string' && code.includes('debugger')) {
        args[args.length - 1] = code.replace(/debugger/g, '// debugger removed');
        console.warn('[AntiAntiDebug] 移除了 debugger 语句');
      }
      return new target(...args);
    }
  });

  console.log('[AntiAntiDebug-Early] 早期保护已设置');
  console.log('[AntiAntiDebug-Early] - console.clear 已保护');
  console.log('[AntiAntiDebug-Early] - history.back 已保护');
  console.log('[AntiAntiDebug-Early] - debugger 已过滤');
})();
