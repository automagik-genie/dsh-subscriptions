// Image payloads for vision models: normalizing what a message carries into each wire format,
// and reading DSH attachments into inline images.

// Multimodal Payload Normalization for Vision Models
export function parseDataUri(uri) {
  if (typeof uri !== 'string') return null
  const m = /^data:([a-zA-Z0-9.+/-]+);base64,(.+)$/.exec(uri.trim())
  if (!m) return null
  return { mimeType: m[1], base64: m[2] }
}

export function normalizeImage(item) {
  if (!item) return null

  // 1. Direct string (data URI or URL)
  if (typeof item === 'string') {
    const dataUri = parseDataUri(item)
    if (dataUri) {
      return { mimeType: dataUri.mimeType, base64: dataUri.base64, url: item.trim() }
    }
    if (/^https?:\/\//i.test(item.trim())) {
      return { mimeType: 'image/jpeg', base64: null, url: item.trim() }
    }
    return null
  }

  if (typeof item !== 'object') return null

  // 2. Anthropic style: { type: 'image', source: { type: 'base64', media_type, data } }
  if (item.source && item.source.type === 'base64' && item.source.data) {
    const mimeType = item.source.media_type || 'image/jpeg'
    const base64 = item.source.data
    return {
      mimeType,
      base64,
      url: `data:${mimeType};base64,${base64}`,
    }
  }

  // 3. Gemini style: { inlineData: { mimeType, data } }
  if (item.inlineData && item.inlineData.data) {
    const mimeType = item.inlineData.mimeType || 'image/jpeg'
    const base64 = item.inlineData.data
    return {
      mimeType,
      base64,
      url: `data:${mimeType};base64,${base64}`,
    }
  }

  // 4. OpenAI style: { type: 'image_url', image_url: { url } } or { type: 'image', image: '...' }
  const rawUrl = (item.image_url && (item.image_url.url || item.image_url)) ||
                 item.image || item.url

  if (typeof rawUrl === 'string') {
    const dataUri = parseDataUri(rawUrl)
    if (dataUri) {
      return { mimeType: dataUri.mimeType, base64: dataUri.base64, url: rawUrl.trim() }
    }
    if (/^https?:\/\//i.test(rawUrl.trim())) {
      return { mimeType: 'image/jpeg', base64: null, url: rawUrl.trim() }
    }
  }

  return null
}

export async function hydrateAttachmentImages(messages, attachments, signal) {
  if (!attachments || typeof attachments.readImageRequest !== 'function' || !Array.isArray(messages)) return messages
  return Promise.all(messages.map(async (message) => {
    if (!message || !Array.isArray(message.content)) return message
    const content = await Promise.all(message.content.map(async (block) => {
      if (!block || block.type !== 'image' || !block.attachment) return block
      try {
        const ref = block.attachment
        const version = await attachments.readImageRequest(ref, {
          width: Number(ref.width) || 1568,
          height: Number(ref.height) || 1568,
          maxBytes: 5 * 1024 * 1024,
        }, signal)
        return {
          type: 'image',
          source: {
            type: 'base64',
            media_type: version.mediaType || ref.mediaType || 'image/jpeg',
            data: Buffer.from(version.data).toString('base64'),
          },
        }
      } catch {
        return {
          type: 'text',
          text: '[image attachment unavailable: ' + String(block.attachment.attachmentId || block.attachment.name || 'unknown') + ']',
        }
      }
    }))
    return { ...message, content }
  }))
}

export function extractImages(content) {
  if (!Array.isArray(content)) {
    const norm = normalizeImage(content)
    return norm ? [norm] : []
  }
  const images = []
  for (const block of content) {
    if (!block) continue
    if (typeof block === 'string') {
      const norm = normalizeImage(block)
      if (norm) images.push(norm)
      continue
    }
    if (block.type === 'image' || block.type === 'image_url' || block.inlineData || block.image_url || block.image) {
      const norm = normalizeImage(block)
      if (norm) images.push(norm)
    }
  }
  return images
}

export function toOpenAiImage(norm) {
  const url = norm.url || (norm.base64 ? `data:${norm.mimeType};base64,${norm.base64}` : null)
  if (!url) return null
  return {
    type: 'image_url',
    image_url: { url },
  }
}

export function toGeminiImage(norm) {
  if (!norm) return null
  if (norm.base64) {
    return {
      inlineData: {
        mimeType: norm.mimeType || 'image/jpeg',
        data: norm.base64,
      },
    }
  }
  if (norm.url) {
    return {
      fileData: {
        mimeType: norm.mimeType || 'image/jpeg',
        fileUri: norm.url,
      },
    }
  }
  return null
}

export function toCodexImage(norm) {
  const url = norm.url || (norm.base64 ? `data:${norm.mimeType};base64,${norm.base64}` : null)
  if (!url) return null
  return {
    type: 'input_image',
    image_url: url,
  }
}
