// Strict hardware WebAuthn platform biometric (Fingerprint / Face ID) helpers

function randomBytes(length: number): Uint8Array {
  const arr = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < length; i += 1) {
      arr[i] = Math.floor(Math.random() * 256);
    }
  }
  return arr;
}

export function bufferToBase64Url(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 =
    typeof btoa === 'function' ? btoa(binary) : Buffer.from(bytes).toString('base64');
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlToBuffer(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((value.length + 3) % 4);
  const binary =
    typeof atob === 'function' ? atob(padded) : Buffer.from(padded, 'base64').toString('binary');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function isPlatformBiometricAvailable(
  credApi?: typeof PublicKeyCredential
): Promise<boolean> {
  const pkc =
    credApi ??
    (typeof window !== 'undefined' ? window.PublicKeyCredential : undefined);
  if (!pkc || typeof pkc.isUserVerifyingPlatformAuthenticatorAvailable !== 'function') {
    return false;
  }
  try {
    return await pkc.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export interface BiometricEnrollResult {
  ok: boolean;
  credentialId?: string;
  error?: string;
}

function resolveWebAuthnRpId(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const host = window.location.hostname?.trim();
  if (!host) return undefined;
  // IP addresses cannot be used as WebAuthn RP IDs
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':')) return undefined;
  return host;
}

function isEmbeddedIframe(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

export async function enrollDeviceBiometric(params: {
  username: string;
  displayName: string;
  credentialsContainer?: CredentialsContainer;
  publicKeyCredentialCtor?: typeof PublicKeyCredential;
}): Promise<BiometricEnrollResult> {
  const container =
    params.credentialsContainer ??
    (typeof navigator !== 'undefined' ? navigator.credentials : undefined);
  const pkc =
    params.publicKeyCredentialCtor ??
    (typeof window !== 'undefined' ? window.PublicKeyCredential : undefined);

  if (!container || typeof container.create !== 'function' || !pkc) {
    return {
      ok: false,
      error:
        'سخت‌افزار اثر انگشت یا تشخیص چهره در این مرورگر در دسترس نیست. روبی‌چت را در مرورگر کروم یا سافاری گوشی باز کنید.',
    };
  }

  const supported = await isPlatformBiometricAvailable(pkc);
  if (!supported) {
    return {
      ok: false,
      error: isEmbeddedIframe()
        ? 'در پیش‌نمایش داخلی امکان دسترسی مستقیم به حسگر اثر انگشت گوشی محدود است. روبی‌چت را در تب مستقل مرورگر باز کنید.'
        : 'حسگر بیومتریک داخلی (اثر انگشت / Face ID) روی این دستگاه فعال یا تنظیم نشده است.',
    };
  }

  try {
    const challenge = randomBytes(32);
    const userIdBytes = new TextEncoder().encode(params.username || 'rubichat_user').slice(0, 32);
    const rpId = resolveWebAuthnRpId();
    const cred = await container.create({
      publicKey: {
        challenge: challenge as BufferSource,
        rp: {
          name: 'روبی‌چت (RubiChat)',
          ...(rpId ? { id: rpId } : {}),
        },
        user: {
          id: userIdBytes as BufferSource,
          name: params.username || '@user',
          displayName: params.displayName || 'کاربر روبی‌چت',
        },
        pubKeyCredParams: [
          { alg: -7, type: 'public-key' },
          { alg: -257, type: 'public-key' },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 60000,
      },
    });

    if (!cred || !(cred instanceof Object) || !('rawId' in cred)) {
      return {
        ok: false,
        error: 'ثبت حسگر اثر انگشت تکمیل نشد یا توسط کاربر لغو گردید.',
      };
    }

    const rawId = (cred as PublicKeyCredential).rawId;
    const credentialId = bufferToBase64Url(rawId);
    if (!credentialId) {
      return {
        ok: false,
        error: 'شناسه معتبر بیومتریک از سیستم دریافت نشد.',
      };
    }
    return { ok: true, credentialId };
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'SecurityError' || isEmbeddedIframe()) {
      return {
        ok: false,
        error:
          'به دلیل محدودیت پنجره پیش‌نمایش، مرورگر اجازه دسترسی به اثر انگشت را نداد. روبی‌چت را مستقیماً در مرورگر گوشی باز کنید.',
      };
    }
    if (name === 'NotAllowedError') {
      return {
        ok: false,
        error: 'درخواست تایید اثر انگشت لغو شد یا زمان آن به پایان رسید.',
      };
    }
    return {
      ok: false,
      error:
        'امکان ثبت بیومتریک سخت‌افزاری در این محیط وجود ندارد. لطفاً از قفل رمز یا الگو استفاده کنید.',
    };
  }
}

export interface BiometricVerifyResult {
  ok: boolean;
  error?: string;
}

export async function verifyDeviceBiometric(params: {
  credentialId?: string;
  credentialsContainer?: CredentialsContainer;
  publicKeyCredentialCtor?: typeof PublicKeyCredential;
}): Promise<BiometricVerifyResult> {
  const container =
    params.credentialsContainer ??
    (typeof navigator !== 'undefined' ? navigator.credentials : undefined);
  const pkc =
    params.publicKeyCredentialCtor ??
    (typeof window !== 'undefined' ? window.PublicKeyCredential : undefined);

  if (!container || typeof container.get !== 'function' || !pkc) {
    return {
      ok: false,
      error:
        'احراز هویت سخت‌افزاری اثر انگشت روی این دستگاه در دسترس نیست. با رمز عددی یا الگو وارد شوید.',
    };
  }

  const supported = await isPlatformBiometricAvailable(pkc);
  if (!supported) {
    return {
      ok: false,
      error:
        'سنسور بیومتریک سیستم پاسخگو نیست؛ لطفاً رمز عدد یا الگو را وارد کنید.',
    };
  }

  if (!params.credentialId) {
    return {
      ok: false,
      error:
        'ابتدا از «تنظیمات > حریم خصوصی و امنیت > قفل با اثر انگشت گوشی» حسگر دستگاه را ثبت کنید.',
    };
  }

  try {
    const challenge = randomBytes(32);
    const rpId = resolveWebAuthnRpId();
    const assertion = await container.get({
      publicKey: {
        challenge: challenge as BufferSource,
        ...(rpId ? { rpId } : {}),
        allowCredentials: [
          {
            id: base64UrlToBuffer(params.credentialId) as BufferSource,
            type: 'public-key',
            transports: ['internal'],
          },
        ],
        userVerification: 'required',
        timeout: 60000,
      },
    });

    if (!assertion || !('id' in assertion) || !assertion.id) {
      return {
        ok: false,
        error: 'تایید اثر انگشت ناموفق بود.',
      };
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'اثر انگشت یا تشخیص چهره تایید نشد. با رمز عددی یا الگو قفل را باز کنید.',
    };
  }
}
