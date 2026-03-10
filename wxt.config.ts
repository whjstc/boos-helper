import vueJsx from '@vitejs/plugin-vue-jsx'
import { defineConfig } from 'wxt'
import { version } from './package.json'

const matches = ['*://zhipin.com/*', '*://*.zhipin.com/*']

export default defineConfig({
  srcDir: 'src',
  outDirTemplate: '{{browser}}-mv{{manifestVersion}}',
  modules: ['@wxt-dev/module-vue'],
  imports: false,

  manifest: {
    default_locale: 'zh_CN',
    name: '__MSG_extName__',
    description: '__MSG_extDescription__',
    permissions: ['storage', 'cookies', 'notifications'],
    web_accessible_resources: [
      {
        resources: ['main-world.js'],
        matches,
      },
    ],
    host_permissions: ['http://*/*', 'https://*/*'],
  },
  vite: () => ({
    define: {
      __APP_VERSION__: JSON.stringify(version),
    },
    ssr: {
      noExternal: [
        '@webext-core/storage',
        '@webext-core/messaging',
        '@webext-core/proxy-service',
      ],
    },
    plugins: [
      vueJsx(),
    ],
    css: {
      preprocessorOptions: {
        scss: {
          api: 'modern-compiler', // or 'modern'
          additionalData: `@forward 'element-plus/theme-chalk/src/mixins/config.scss' with (
  $namespace: 'ehp'
);`,
        },
      },
    },
  }),
  hooks: {
    'build:manifestGenerated': (wxt, manifest) => {
      // 不需要手动添加 content_scripts,WXT 会自动处理
      // 只需要添加额外的 CSS 到已存在的 content script
      if (manifest.content_scripts && manifest.content_scripts.length > 0) {
        const contentScript = manifest.content_scripts.find(cs =>
          cs.matches?.some(m => matches.includes(m))
        )
        if (contentScript) {
          contentScript.css = contentScript.css || []
          if (!contentScript.css.includes('assets/main-world.css')) {
            contentScript.css.push('assets/main-world.css')
          }
        }
      }
    },
  },
})
