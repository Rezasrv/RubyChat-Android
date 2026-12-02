export type DevicePermissionKey = 'notifications' | 'microphone' | 'camera' | 'gallery';

export type DevicePermissionStatus = 'granted' | 'denied' | 'prompt' | 'unsupported';

export type DevicePermissionsState = Record<DevicePermissionKey, DevicePermissionStatus>;

export const PERMISSIONS_STORAGE_KEY = 'rubichat_device_permissions_v1';

export interface PermissionMeta {
  key: DevicePermissionKey;
  title: string;
  description: string;
}

export const DEVICE_PERMISSION_ITEMS: PermissionMeta[] = [
  {
    key: 'notifications',
    title: 'اعلان‌ها (Notifications)',
    description: 'دریافت هشدار فوری پیام‌های جدید، تماس‌های ورودی و پاسخ پشتیبانی',
  },
  {
    key: 'microphone',
    title: 'میکروفون (Microphone)',
    description: 'ضبط پیام صوتی (ویس)، تبدیل گفتار به متن و برقراری تماس صوتی',
  },
  {
    key: 'camera',
    title: 'دوربین (Camera)',
    description: 'ثبت مستقیم عکس و فیلم برای استوری، پروفایل و تماس تصویری',
  },
  {
    key: 'gallery',
    title: 'گالری عکس و ویدیو (Media)',
    description: 'دسترسی سریع و مستقیم به عکس‌ها و ویدیوهای دستگاه در گفتگوها و روبینو',
  },
];

export function getDefaultDevicePermissions(): DevicePermissionsState {
  return {
    notifications: 'prompt',
    microphone: 'prompt',
    camera: 'prompt',
    gallery: 'prompt',
  };
}

export function loadSavedDevicePermissions(): DevicePermissionsState {
  const base = getDefaultDevicePermissions();
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(PERMISSIONS_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<DevicePermissionsState>;
    return {
      notifications: parsed.notifications ?? base.notifications,
      microphone: parsed.microphone ?? base.microphone,
      camera: parsed.camera ?? base.camera,
      gallery: parsed.gallery ?? base.gallery,
    };
  } catch {
    return base;
  }
}

export function saveDevicePermissions(state: DevicePermissionsState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PERMISSIONS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function hasUnrequestedPermissions(state: DevicePermissionsState): boolean {
  return Object.values(state).some((status) => status === 'prompt');
}

export function countGrantedPermissions(state: DevicePermissionsState): number {
  return Object.values(state).filter((status) => status === 'granted').length;
}

export function getPermissionStatusLabelFa(status: DevicePermissionStatus): string {
  switch (status) {
    case 'granted':
      return 'مجوز داده شده';
    case 'denied':
      return 'رد شده';
    case 'unsupported':
      return 'نیازمند تنظیم مرورگر';
    default:
      return 'در انتظار اجازه';
  }
}

export async function syncBrowserPermissionStatuses(
  current: DevicePermissionsState
): Promise<DevicePermissionsState> {
  const next: DevicePermissionsState = { ...current };
  if (typeof window === 'undefined') return next;

  if ('Notification' in window) {
    const p = window.Notification.permission;
    next.notifications = p === 'granted' ? 'granted' : p === 'denied' ? 'denied' : 'prompt';
  }

  if (typeof navigator !== 'undefined' && 'permissions' in navigator && navigator.permissions?.query) {
    try {
      const mic = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      next.microphone = mic.state === 'granted' ? 'granted' : mic.state === 'denied' ? 'denied' : 'prompt';
    } catch {
      // browser may not support querying microphone permission directly
    }
    try {
      const cam = await navigator.permissions.query({ name: 'camera' as PermissionName });
      next.camera = cam.state === 'granted' ? 'granted' : cam.state === 'denied' ? 'denied' : 'prompt';
    } catch {
      // browser may not support querying camera permission directly
    }
  }

  return next;
}

function withPermissionTimeout<T>(promise: Promise<T>, fallback: T, ms = 1500): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((resolve) => {
      setTimeout(() => resolve(fallback), ms);
    }),
  ]);
}

export async function requestRealDevicePermission(
  key: DevicePermissionKey
): Promise<DevicePermissionStatus> {
  if (typeof window === 'undefined') return 'prompt';

  if (key === 'notifications') {
    if (!('Notification' in window)) return 'unsupported';
    try {
      const result = await withPermissionTimeout(
        window.Notification.requestPermission(),
        window.Notification.permission || 'prompt'
      );
      return result === 'granted' ? 'granted' : result === 'denied' ? 'denied' : 'prompt';
    } catch {
      return 'denied';
    }
  }

  if (key === 'microphone') {
    if (!navigator?.mediaDevices?.getUserMedia) return 'unsupported';
    try {
      const stream = await withPermissionTimeout<MediaStream | null>(
        navigator.mediaDevices.getUserMedia({ audio: true }),
        null
      );
      if (!stream) return 'prompt';
      stream.getTracks().forEach((t) => t.stop());
      return 'granted';
    } catch {
      return 'denied';
    }
  }

  if (key === 'camera') {
    if (!navigator?.mediaDevices?.getUserMedia) return 'unsupported';
    try {
      const stream = await withPermissionTimeout<MediaStream | null>(
        navigator.mediaDevices.getUserMedia({ video: true }),
        null
      );
      if (!stream) return 'prompt';
      stream.getTracks().forEach((t) => t.stop());
      return 'granted';
    } catch {
      return 'denied';
    }
  }

  // gallery
  return 'granted';
}
