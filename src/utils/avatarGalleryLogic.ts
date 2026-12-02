export interface AvatarGalleryResult {
  avatarUrl?: string;
  avatarGallery: string[];
}

export function normalizeAvatarGallery(
  gallery?: string[],
  currentAvatarUrl?: string
): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];

  const pushUnique = (url?: string) => {
    const clean = typeof url === 'string' ? url.trim() : '';
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    ordered.push(clean);
  };

  pushUnique(currentAvatarUrl);
  if (Array.isArray(gallery)) {
    for (const item of gallery) {
      pushUnique(item);
    }
  }
  return ordered;
}

export function addProfilePhotos(
  gallery: string[] | undefined,
  currentAvatarUrl: string | undefined,
  newUrls: string[]
): AvatarGalleryResult {
  const cleanedNew = newUrls
    .map((u) => (typeof u === 'string' ? u.trim() : ''))
    .filter(Boolean);

  if (cleanedNew.length === 0) {
    const normalized = normalizeAvatarGallery(gallery, currentAvatarUrl);
    return {
      avatarUrl: currentAvatarUrl,
      avatarGallery: normalized,
    };
  }

  // Latest uploaded photo becomes active and goes to front; keep all previous photos unlimited
  const merged = normalizeAvatarGallery(
    [...cleanedNew, ...normalizeAvatarGallery(gallery, currentAvatarUrl)],
    cleanedNew[0]
  );

  return {
    avatarUrl: cleanedNew[0],
    avatarGallery: merged,
  };
}

export function selectProfilePhoto(
  gallery: string[] | undefined,
  targetUrl: string
): AvatarGalleryResult {
  const cleanTarget = targetUrl.trim();
  const normalized = normalizeAvatarGallery(gallery, cleanTarget);
  return {
    avatarUrl: cleanTarget || normalized[0],
    avatarGallery: normalized,
  };
}

export function removeProfilePhoto(
  gallery: string[] | undefined,
  currentAvatarUrl: string | undefined,
  targetUrl?: string
): AvatarGalleryResult {
  const existing = normalizeAvatarGallery(gallery, currentAvatarUrl);
  const removalTarget = (targetUrl ?? currentAvatarUrl ?? '').trim();

  if (!removalTarget) {
    return {
      avatarUrl: existing[0],
      avatarGallery: existing,
    };
  }

  const remaining = existing.filter((u) => u !== removalTarget);
  const deletedActive = !targetUrl || removalTarget === (currentAvatarUrl ?? '').trim();

  if (deletedActive) {
    return {
      avatarUrl: remaining[0],
      avatarGallery: remaining,
    };
  }

  return {
    avatarUrl: currentAvatarUrl,
    avatarGallery: remaining,
  };
}
