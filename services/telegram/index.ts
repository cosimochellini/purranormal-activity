import { serverEnv } from '@/env/server'
import { fetcher } from '@/utils/fetch'
import { logger } from '../../utils/logger'
import type {
  ChatResult,
  SendMessageBody,
  SendMessageOptions,
  SendPhotoBody,
  SendPhotoOptions,
  TelegramApiResponse,
} from './types'

// Per-call fetcher construction: keeps `serverEnv.telegramApiKey` read out of
// the module-load global scope (required for Workers, where the per-request
// env binding postdates module evaluation) AND avoids freezing the URL for
// the process lifetime. The template-literal eval + fetcher closure is
// trivially cheap relative to the network round-trip that follows, so the
// memoisation gain isn't worth the stale-token footgun.
const getSendMessageAPI = () =>
  fetcher<TelegramApiResponse, never, SendMessageBody>(
    `https://api.telegram.org/bot${serverEnv.telegramApiKey}/sendMessage`,
    'POST',
  )

const getSendPhotoAPI = () =>
  fetcher<TelegramApiResponse, never, SendPhotoBody>(
    `https://api.telegram.org/bot${serverEnv.telegramApiKey}/sendPhoto`,
    'POST',
  )

const OPERATION = { message: 'sendMessage', photo: 'sendPhoto' } as const

/** Runs one Bot API call and folds a rejection or a thrown error into a `ChatResult`. */
async function toChatResult(
  chatId: string,
  kind: keyof typeof OPERATION,
  call: () => Promise<TelegramApiResponse>,
): Promise<ChatResult> {
  try {
    const responseData = await call()

    if (!responseData.ok) {
      logger.error(`Telegram API error for chat ${chatId}:`, responseData.description)
      return {
        success: false,
        error: responseData.description ?? `Telegram API rejected the ${kind}`,
      }
    }

    return {
      success: true,
      messageId: responseData.result?.message_id,
    }
  } catch (error) {
    logger.error(`Telegram ${OPERATION[kind]} failed for chat ${chatId}:`, error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Send a single Telegram message to a single chat.
 *
 * Multi-chat fan-out lives in `services/notifier` — this module
 * intentionally exposes only single-chat primitives so future channels
 * (Slack, email, ...) can re-use the same fan-out infrastructure.
 */
export async function sendMessage(
  chatId: string,
  text: string,
  options: SendMessageOptions = {},
): Promise<ChatResult> {
  const { parseMode = 'HTML', disableWebPagePreview = true, silent = false } = options

  return toChatResult(chatId, 'message', () =>
    getSendMessageAPI()({
      body: {
        chat_id: chatId.trim(),
        text,
        parse_mode: parseMode,
        disable_web_page_preview: disableWebPagePreview,
        disable_notification: silent,
      },
    }),
  )
}

/**
 * Send a single Telegram photo to a single chat.
 */
export async function sendPhoto(
  chatId: string,
  photoUrl: string,
  options: SendPhotoOptions = {},
): Promise<ChatResult> {
  const {
    businessConnectionId,
    messageThreadId,
    directMessagesTopicId,
    caption,
    parseMode = 'MarkdownV2',
    captionEntities,
    showCaptionAboveMedia,
    hasSpoiler,
    silent = false,
    protectContent,
    allowPaidBroadcast,
    messageEffectId,
    suggestedPostParameters,
    replyParameters,
    replyMarkup,
    replyToMessageId,
  } = options

  return toChatResult(chatId, 'photo', () =>
    getSendPhotoAPI()({
      body: {
        business_connection_id: businessConnectionId,
        chat_id: chatId.trim(),
        message_thread_id: messageThreadId,
        direct_messages_topic_id: directMessagesTopicId,
        photo: photoUrl,
        caption,
        parse_mode: parseMode,
        caption_entities: captionEntities,
        show_caption_above_media: showCaptionAboveMedia,
        has_spoiler: hasSpoiler,
        disable_notification: silent,
        protect_content: protectContent,
        allow_paid_broadcast: allowPaidBroadcast,
        message_effect_id: messageEffectId,
        suggested_post_parameters: suggestedPostParameters,
        reply_parameters: replyParameters,
        reply_markup: replyMarkup,
        reply_to_message_id: replyParameters ? undefined : replyToMessageId,
      },
    }),
  )
}
