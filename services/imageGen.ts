import { openai } from '@ai-sdk/openai'
import { generateImage } from 'ai'
import { logger } from '@/utils/logger'

export async function generateImageBase64(imagePrompt: string) {
  try {
    const result = await generateImage({
      model: openai.image('gpt-image-2.6-flare'),
      prompt: imagePrompt,
      n: 1,
      size: '1024x1024',
      // Pinned: the provider default `auto` picks a quality (and a price) per prompt.
      providerOptions: { openai: { quality: 'medium' } },
    })

    const imageData = result.images[0]?.base64

    if (!imageData) throw new Error('Failed to generate image data')

    return imageData
  } catch (error) {
    logger.error('Error generating image:', error)
    // Preserve the original cause so `causeToErrorString` in
    // `services/imagePipeline/core.ts` can persist the underlying message
    // (rate limit, content policy, network) instead of every failure
    // landing in the DB as the bland literal "Image generation failed".
    throw new Error('Image generation failed', { cause: error })
  }
}
