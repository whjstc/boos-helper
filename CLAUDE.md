# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

Boss直聘助手 - 一个浏览器扩展,用于提高在Boss直聘平台投递简历的效率。技术栈: WXT + Vue3 + Element Plus + Pinia。

**重要**: 本项目仅供学习交流,禁止用于商业用途。

## 开发命令

### 开发模式
```bash
pnpm dev              # Chrome开发模式
pnpm dev:edge         # Edge开发模式
pnpm dev:firefox      # Firefox开发模式
```

### 构建
```bash
pnpm build            # 构建所有浏览器版本(Chrome/Firefox/Edge)
pnpm build:chrome     # 仅构建Chrome版本
pnpm build:firefox    # 仅构建Firefox版本
pnpm build:edge       # 仅构建Edge版本
```

### 打包
```bash
pnpm zip              # 打包所有浏览器版本
pnpm zip:chrome       # 仅打包Chrome版本
pnpm zip:firefox      # 仅打包Firefox版本
pnpm zip:edge         # 仅打包Edge版本
```

### 代码质量
```bash
pnpm check            # TypeScript类型检查(不生成文件)
pnpm lint             # ESLint代码检查
pnpm lint:fix         # 自动修复ESLint问题
```

### OpenAPI
```bash
pnpm openapi          # 从本地API生成TypeScript类型定义
```

## 架构设计

### 浏览器扩展架构

项目使用WXT框架构建,采用标准的浏览器扩展三层架构:

1. **Background Script** (`src/entrypoints/background.ts`)
   - 后台服务,处理扩展生命周期
   - 使用comctx库实现跨上下文通信

2. **Content Script** (`src/entrypoints/content.ts`)
   - 注入到Boss直聘页面的脚本
   - 负责注入main-world脚本和样式

3. **Main World Script** (`src/entrypoints/main-world.ts`)
   - 在页面主上下文中运行
   - 挂载Vue应用,根据路由动态加载对应页面模块
   - 支持的路由: `/web/geek/job`, `/web/geek/job-recommend`, `/web/geek/jobs`

### 跨上下文通信

使用`comctx`库实现Background/Content/Main-World三层通信:
- `src/message/background.ts` - Background层适配器
- `src/message/contentScript.ts` - Content Script层适配器
- `src/message/index.ts` - Main World层适配器和代理定义

通信流程: Main World ↔ Content Script ↔ Background

### 状态管理

使用Pinia进行状态管理,主要Store:
- `src/stores/jobs.ts` - 职位列表管理,包含职位状态、缓存检查
- `src/stores/user.ts` - 用户账号管理
- `src/stores/signedKey.ts` - AI模型密钥管理
- `src/stores/log.tsx` - 日志管理
- `src/stores/conf/` - 配置管理

### 核心Composables

- `useApplying/` - 投递简历的核心逻辑
  - 基于Pipeline模式实现可扩展的处理流程
  - 支持筛选、AI分析、自动打招呼等功能
  - 使用PipelineCache缓存处理结果

- `useModel/` - AI模型集成
  - 支持多种AI模型(OpenAI等)
  - 统一的模型调用接口

- `useWebSocket/` - WebSocket通信

- `useVue.ts` - Vue实例Hook工具
  - 用于获取Boss直聘页面的Vue实例和数据

### 页面模块

`src/pages/zhipin/` - Boss直聘页面的增强功能:
- 移除广告元素
- 挂载自定义UI组件
- 提供批量投递、高级筛选等功能

### 组件结构

- `src/components/` - 通用组件
  - `Jobcard.vue` - 职位卡片组件
  - `chat/` - 聊天相关组件
  - `conf/` - 配置相关组件
  - `form/` - 表单组件
  - `llms/` - AI模型配置组件

### 工具函数

- `src/utils/elmGetter.ts` - DOM元素获取工具(支持等待元素出现)
- `src/utils/amap.ts` - 高德地图API集成(地理编码、距离计算)
- `src/utils/logger.ts` - 日志工具
- `src/utils/request.ts` - HTTP请求封装

## 代码规范

### ESLint配置

使用`@antfu/eslint-config`,关键规则:
- Vue组件必须使用PascalCase命名
- Vue模板中组件标签必须使用PascalCase
- 禁止使用未定义的组件(`vue/no-undef-components`)
- 多行属性之间建议空行分隔

### TypeScript

- 严格模式已启用
- 类型定义位于`src/types/`
- OpenAPI类型自动生成到`src/types/openapi.d.ts`

### 样式

- 使用SCSS预处理器
- Element Plus主题命名空间自定义为`ehp`
- 全局样式: `src/main.scss`

## 开发注意事项

### WXT框架特性

- 使用`#imports`导入WXT提供的工具函数
- `wxt.config.ts`中配置了自动注入main-world.css
- 构建输出目录格式: `{{browser}}-mv{{manifestVersion}}`

### Boss直聘页面集成

- 通过`useHookVueData`和`useHookVueFn`获取页面Vue实例的数据和方法
- 职位列表数据通过Hook从页面Vue实例获取
- 需要等待页面元素加载完成后再操作DOM

### Pipeline处理流程

投递简历使用Pipeline模式,支持:
- 嵌套Pipeline(PipelineGroup)
- 前置处理(fn)和后置处理(after)
- 缓存机制(PipelineCacheManager)
- 错误处理和状态管理

### 多账号支持

- 支持多个Boss直聘账号管理
- 账号数据存储在扩展Storage中
- 通过`ExtStorage`适配器访问

### AI功能

- 支持多种AI模型配置
- 用于职位筛选和自动生成打招呼语
- 密钥管理在`signedKey` store中

## 调试

- 开发模式下会自动打开浏览器并加载扩展
- 使用`logger`工具输出调试信息
- 可在浏览器扩展管理页面查看错误日志
