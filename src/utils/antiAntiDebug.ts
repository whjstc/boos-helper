/**
 * 反反调试工具 - 禁用 Boss 直聘的反调试机制
 * 防止页面无限后退和控制台被清空
 *
 * 注意: 此版本已禁用,因为会造成严重的性能问题
 * 反反调试功能已移至 content.ts 中的早期脚本
 */

export function setupAntiAntiDebug() {
  // 只在浏览器环境中执行
  if (typeof window === 'undefined' || typeof history === 'undefined' || typeof console === 'undefined') {
    return
  }

  // 已禁用 - 性能问题
  console.log('[AntiAntiDebug] 此功能已禁用,使用早期脚本代替')
}
