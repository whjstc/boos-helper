import type { TechwolfChatProtocol } from './type'
import { ElMessage } from 'element-plus'
import { logger } from '@/utils/logger'
import { AwesomeMessage } from './type'

interface MessageArgs {
  form_uid: string
  to_uid: string
  to_name: string // encryptBossId  擦,boss的id不是岗位的
  content?: string
  image?: string // url
}

export class Message {
  msg: Uint8Array
  hex: string
  args: MessageArgs

  constructor(args: MessageArgs) {
    this.args = args
    const r = new Date().getTime()
    const d = r + 68256432452609
    const data: TechwolfChatProtocol = {
      messages: [
        {
          from: {
            uid: args.form_uid,
            source: 0,
          },
          to: {
            uid: args.to_uid,
            name: args.to_name,
            source: 0,
          },
          type: 1,
          mid: d.toString(),
          time: r.toString(),
          body: {
            type: 1,
            templateId: 1,
            text: args.content,
            // image: {},
          },
          cmid: d.toString(),
        },
      ],
      type: 1,
    }

    this.msg = AwesomeMessage.encode(data).finish().slice()
    this.hex = [...this.msg]
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
  }

  toArrayBuffer(): ArrayBuffer {
    return this.msg.buffer.slice(0, this.msg.byteLength) as ArrayBuffer
  }

  /**
   * 检查是否有可用的发送渠道
   */
  static hasAvailableChannel(): boolean {
    return ('GeekChatCore' in window && window.GeekChatCore != null)
      || ('ChatWebsocket' in window && window.ChatWebsocket != null)
  }

  /**
   * 等待聊天渠道初始化
   * @param timeout 超时时间(毫秒)，默认10秒
   * @returns Promise<boolean> 是否成功初始化
   */
  static async waitForChannel(timeout = 10000): Promise<boolean> {
    if (Message.hasAvailableChannel()) {
      return true
    }

    logger.info('等待聊天渠道初始化...')

    return new Promise((resolve) => {
      const startTime = Date.now()
      const checkInterval = setInterval(() => {
        if (Message.hasAvailableChannel()) {
          clearInterval(checkInterval)
          logger.info('聊天渠道初始化成功')
          resolve(true)
        }
        else if (Date.now() - startTime > timeout) {
          clearInterval(checkInterval)
          logger.warn('聊天渠道初始化超时')
          resolve(false)
        }
      }, 200)
    })
  }

  send() {
    if ('GeekChatCore' in window && window.GeekChatCore != null) {
      try {
        const client = window.GeekChatCore.getInstance().getClient().client
        client.send(this)
        logger.info('招呼语已发送到本地队列 (GeekChatCore)', {
          to_name: this.args.to_name,
          content_length: this.args.content?.length || 0,
          note: '注意：这只代表本地发送成功，不保证服务器接收和显示',
        })
      }
      catch (error) {
        logger.error('GeekChatCore 发送失败', error)
        ElMessage.error('消息发送失败，请重试')
        throw error
      }
    }
    else if ('ChatWebsocket' in window && window.ChatWebsocket != null) {
      try {
        window.ChatWebsocket.send(this)
        logger.info('招呼语已发送到本地队列 (ChatWebsocket)', {
          to_name: this.args.to_name,
          content_length: this.args.content?.length || 0,
          note: '注意：这只代表本地发送成功，不保证服务器接收和显示',
        })
      }
      catch (error) {
        logger.error('ChatWebsocket 发送失败', error)
        ElMessage.error('消息发送失败，请重试')
        throw error
      }
    }
    // else if (window.EventBus != null) { // 2025-12-22 失效，疑似boss bug。暂时禁用
    //   window.EventBus.publish('CHAT_SEND_TEXT', {
    //     uid: this.args.to_uid,
    //     encryptUid: this.args.to_name,
    //     message: this.args.content,
    //     msg: this.args.content,
    //   }, () => {
    //     logger.debug('消息发送成功', this)
    //   }, () => {
    //     logger.error('消息发送失败', this)
    //   })
    // }
    // else if (window.__q_chatSend != null) { // 扩展限制，不能远程加载，暂不考虑实现
    //   // 当无渠道时，从网络加载临时补丁
    //   window.__q_chatSend.call(this).then(() => {
    //     logger.debug('消息发送成功', this)
    //   }, () => {
    //     logger.debug('消息发送失败', this)
    //   })
    // }
    else {
      logger.error('无可用发送渠道', {
        GeekChatCore: 'GeekChatCore' in window,
        ChatWebsocket: 'ChatWebsocket' in window,
        url: window.location.href,
      })
      ElMessage.error({
        message: '无可用发送渠道。请先打开任意聊天窗口，然后再开始投递',
        duration: 5000,
        showClose: true,
      })
      throw new Error('无可用发送渠道')
    }
  }
}
