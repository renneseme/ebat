// 加密解密工具函数
// 用于加密存储邮箱配置中的敏感信息（如密码、授权码）

/**
 * 简单的Base64编码/解码工具
 * 注意：这不是真正的加密，只适合简单的数据混淆
 * 在生产环境中，建议使用更安全的加密方法
 */

/**
 * 使用Web Crypto API进行密码哈希
 * 使用SHA-256算法
 */
export async function hashPassword(password: string): Promise<string> {
  try {
    const encoder = new TextEncoder()
    const data = encoder.encode(password)
    const hashBuffer = await crypto.subtle.digest('SHA-256', data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
    return `hashed_${hashHex}`
  } catch (error) {
    console.error('Password hashing failed:', error)
    // 如果哈希失败，使用简单的base64编码作为后备
    const encoder = new TextEncoder()
    const dataBuffer = encoder.encode(password)
    const base64String = btoa(String.fromCharCode(...dataBuffer))
    return `hashed_fallback_${base64String}`
  }
}

export async function encrypt(data: string): Promise<string> {
  try {
    // 使用Base64编码进行简单加密
    const encoder = new TextEncoder()
    const dataBuffer = encoder.encode(data)
    const base64String = btoa(String.fromCharCode(...dataBuffer))
    return `encrypted_${base64String}`
  } catch (error) {
    console.error('Encryption failed:', error)
    return data // 如果加密失败，返回原数据
  }
}

export async function decrypt(encryptedData: string): Promise<string> {
  try {
    // 检查是否已经是加密格式
    if (!encryptedData.startsWith('encrypted_')) {
      return encryptedData // 如果不是加密格式，直接返回
    }

    // 解码Base64
    const base64String = encryptedData.replace('encrypted_', '')
    const binaryString = atob(base64String)
    const bytes = new Uint8Array(binaryString.length)
    
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i)
    }
    
    const decoder = new TextDecoder()
    return decoder.decode(bytes)
  } catch (error) {
    console.error('Decryption failed:', error)
    return encryptedData // 如果解密失败，返回原数据
  }
}

// 生成随机密钥（用于更安全的加密）
export function generateKey(): string {
  const array = new Uint8Array(32)
  crypto.getRandomValues(array)
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('')
}

// 验证密码强度
export function validatePasswordStrength(password: string): {
  isValid: boolean
  score: number
  feedback: string[]
} {
  const feedback: string[] = []
  let score = 0

  if (password.length >= 8) {
    score += 1
  } else {
    feedback.push('密码长度至少8位')
  }

  if (/[a-z]/.test(password)) {
    score += 1
  } else {
    feedback.push('需要包含小写字母')
  }

  if (/[A-Z]/.test(password)) {
    score += 1
  } else {
    feedback.push('需要包含大写字母')
  }

  if (/[0-9]/.test(password)) {
    score += 1
  } else {
    feedback.push('需要包含数字')
  }

  if (/[^A-Za-z0-9]/.test(password)) {
    score += 1
  } else {
    feedback.push('建议包含特殊字符')
  }

  return {
    isValid: score >= 3,
    score,
    feedback
  }
}