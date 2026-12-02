import type { Chat } from '../types/rubika';

export type MediaGalleryFilter = 'all' | 'image' | 'video';

export interface MediaGalleryItem {
  messageId: string;
  mediaType: 'image' | 'video';
  url: string;
  posterUrl?: string;
  caption: string;
  senderName: string;
  timestamp: string;
  durationSec?: number;
  isMe: boolean;
}

export function extractChatMediaGallery(
  chat: Chat | null | undefined,
  filter: MediaGalleryFilter = 'all'
): MediaGalleryItem[] {
  if (!chat) return [];

  const items: MediaGalleryItem[] = [];

  for (const msg of chat.messages) {
    if (msg.kind === 'image' && msg.imageUrl) {
      if (filter === 'all' || filter === 'image') {
        items.push({
          messageId: msg.id,
          mediaType: 'image',
          url: msg.imageUrl,
          caption: msg.text,
          senderName: msg.senderName,
          timestamp: msg.timestamp,
          isMe: msg.isMe,
        });
      }
    } else if (msg.kind === 'video' && (msg.videoUrl || msg.videoPosterUrl)) {
      if (filter === 'all' || filter === 'video') {
        items.push({
          messageId: msg.id,
          mediaType: 'video',
          url: msg.videoUrl ?? msg.videoPosterUrl ?? '',
          posterUrl: msg.videoPosterUrl,
          caption: msg.text,
          senderName: msg.senderName,
          timestamp: msg.timestamp,
          durationSec: msg.videoDurationSec,
          isMe: msg.isMe,
        });
      }
    }
  }

  return items;
}

export function countChatMedia(chat: Chat | null | undefined): {
  total: number;
  images: number;
  videos: number;
} {
  if (!chat) return { total: 0, images: 0, videos: 0 };

  let images = 0;
  let videos = 0;

  for (const msg of chat.messages) {
    if (msg.kind === 'image' && msg.imageUrl) {
      images += 1;
    } else if (msg.kind === 'video' && (msg.videoUrl || msg.videoPosterUrl)) {
      videos += 1;
    }
  }

  return { total: images + videos, images, videos };
}
