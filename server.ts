import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';

const TELEGRAM_CHANNEL_USERNAME = 'chilonzor131_IDUMhayoti';
const TELEGRAM_CHANNEL_URL = `https://t.me/${TELEGRAM_CHANNEL_USERNAME}`;
const TELEGRAM_WEB_URL = `https://t.me/s/${TELEGRAM_CHANNEL_USERNAME}`;
const TELEGRAM_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const TELEGRAM_MEMORY_TTL_MS = 5 * 60 * 1000; // 5 minutes in-memory TTL & minimum cooldown
const TELEGRAM_DISK_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours persistent disk/Firestore cache TTL
const TELEGRAM_FETCH_TIMEOUT_MS = 10000;
const TELEGRAM_MEDIA_TIMEOUT_MS = 8000;
const TELEGRAM_MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const TELEGRAM_CACHE_DIR = path.resolve(__dirname, '.cache');
const TELEGRAM_POSTS_CACHE_FILE = path.join(TELEGRAM_CACHE_DIR, 'telegram_posts.json');
const TELEGRAM_MEDIA_DIR = path.join(TELEGRAM_CACHE_DIR, 'telegram_media');

interface TelegramPostLink {
  text: string;
  url: string;
}

interface CachedTelegramPost {
  id: string;
  url: string;
  datetime: string;
  text: string;
  links: TelegramPostLink[];
  images: string[];
  video: string | null;
  views: string;
  isAchievement: boolean;
  fetchedAt: string;
}

interface TelegramDiskStore {
  updatedAt: number;
  postsById: Record<string, CachedTelegramPost>;
}

const memoryFeedCache = new Map<
  string,
  { posts: CachedTelegramPost[]; hasMore: boolean; nextBefore: string | null; fetchedAtMs: number }
>();
const lastUpstreamAttemptMs = new Map<string, number>();
const inFlightFeedFetches = new Map<
  string,
  Promise<{ posts: CachedTelegramPost[]; hasMore: boolean; nextBefore: string | null; stale: boolean; source: string }>
>();
const mediaUrlRegistry = new Map<string, string>();
const inFlightMediaDownloads = new Map<string, Promise<string | null>>();

function ensureCacheDirs(): void {
  fs.mkdirSync(TELEGRAM_MEDIA_DIR, { recursive: true });
}

function readDiskStore(): TelegramDiskStore {
  try {
    if (!fs.existsSync(TELEGRAM_POSTS_CACHE_FILE)) {
      return { updatedAt: 0, postsById: {} };
    }
    const raw = fs.readFileSync(TELEGRAM_POSTS_CACHE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as TelegramDiskStore;
    if (parsed && typeof parsed === 'object' && parsed.postsById && typeof parsed.postsById === 'object') {
      return parsed;
    }
  } catch (err) {
    console.warn('[Telegram] Failed to read disk cache:', err instanceof Error ? err.message : err);
  }
  return { updatedAt: 0, postsById: {} };
}

function writeDiskStore(posts: CachedTelegramPost[]): void {
  try {
    ensureCacheDirs();
    const store = readDiskStore();
    for (const post of posts) {
      store.postsById[post.id] = post;
    }
    // Keep up to 200 most recent posts on disk to bound storage usage
    const sorted = Object.values(store.postsById)
      .sort((a, b) => Number(b.id) - Number(a.id))
      .slice(0, 200);
    const trimmedMap: Record<string, CachedTelegramPost> = {};
    for (const item of sorted) {
      trimmedMap[item.id] = item;
    }
    const nextStore: TelegramDiskStore = {
      updatedAt: Date.now(),
      postsById: trimmedMap,
    };
    fs.writeFileSync(TELEGRAM_POSTS_CACHE_FILE, JSON.stringify(nextStore, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[Telegram] Failed to write disk cache:', err instanceof Error ? err.message : err);
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    });
}

function isAllowedExternalUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function isAllowedTelegramMediaUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    // Strict allowlist against SSRF: only allow official Telegram CDN hosts
    if (
      host.endsWith('.telesco.pe') ||
      host === 'telesco.pe' ||
      host.endsWith('.cdn-telegram.org') ||
      host.endsWith('.telegram.org') ||
      host.endsWith('.t.me')
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Strip dangerous HTML/scripts and extract safe plain text + validated http(s) links.
 * Works as an XSS filter before any Telegram text reaches the frontend.
 */
function sanitizeTelegramMessageHtml(rawHtml: string): { text: string; links: TelegramPostLink[] } {
  const withoutScripts = rawHtml
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|blockquote)>/gi, '\n');

  const links: TelegramPostLink[] = [];
  const seenUrls = new Set<string>();
  const anchorRegex = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorRegex.exec(withoutScripts)) !== null) {
    const safeUrl = isAllowedExternalUrl(decodeHtmlEntities(match[1]));
    const label = decodeHtmlEntities(match[2].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
    if (safeUrl && !seenUrls.has(safeUrl) && links.length < 8) {
      seenUrls.add(safeUrl);
      links.push({ text: label || safeUrl, url: safeUrl });
    }
  }

  const stripped = withoutScripts.replace(/<[^>]+>/g, '');
  const decoded = decodeHtmlEntities(stripped)
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

  return { text: decoded.slice(0, 4500), links };
}

function detectAchievementPost(text: string): boolean {
  if (!text) return false;
  const normalized = text.toLowerCase();
  const patterns = [
    /#yutuq\b/,
    /#olimpiada\b/,
    /#tanlov\b/,
    /#sport\b/,
    /#g['‘’`]?olib\b/,
    /#golib\b/,
    /\b1-o['‘’`]?rin\b/,
    /\b1-orin\b/,
    /\bg['‘’`]?olib(?:i|lar|lik)?\b/,
    /\bgolib(?:i|lar|lik)?\b/,
    /\bsovrin(?:dor|i|lar)?\b/,
    /\bmedal(?:i|lar)?\b/,
    /\bdiplom(?:i|lar)?\b/,
    /\bolimpiada\b/,
    /\btanlov(?:da|i|lar)?\b/,
    /1-ўрин/,
    /ғолиб/,
    /соврин/,
    /медал/,
    /диплом/,
    /олимпиада/,
    /танлов/,
  ];
  return patterns.some((re) => re.test(normalized));
}

function getLocalMediaFilePath(messageId: string, fileName: string): string | null {
  if (!/^\d{1,12}$/.test(messageId)) return null;
  if (!/^(?:[0-9]|thumb)\.(?:jpg|jpeg|webp|png)$/.test(fileName)) return null;
  const targetDir = path.resolve(TELEGRAM_MEDIA_DIR, messageId);
  const resolved = path.resolve(targetDir, fileName);
  if (!resolved.startsWith(TELEGRAM_MEDIA_DIR + path.sep)) return null;
  return resolved;
}

/**
 * Download and locally cache Telegram CDN images so the browser never directly calls blocked CDN hosts.
 * Note: Once the Firebase project is upgraded from Starter Tier to user-owned Blaze with IAM permissions
 * for the Cloud Run service account, images can also be uploaded directly to Firebase Storage bucket
 * path `telegram/{messageId}/{n}.jpg` using firebase-admin. Until then, Node disk media proxy serves them reliably.
 */
async function cacheTelegramImageLocally(
  messageId: string,
  indexKey: string,
  cdnUrlRaw: string
): Promise<string | null> {
  const safeUrl = isAllowedTelegramMediaUrl(cdnUrlRaw);
  if (!safeUrl) return null;

  const fileName = `${indexKey}.jpg`;
  const mediaKey = `${messageId}/${fileName}`;
  const targetPath = getLocalMediaFilePath(messageId, fileName);
  if (!targetPath) return null;

  const publicMediaUrl = `/api/telegram/media/${mediaKey}`;

  if (fs.existsSync(targetPath)) {
    const stat = fs.statSync(targetPath);
    if (stat.size > 0) {
      return publicMediaUrl;
    }
  }

  const existingDownload = inFlightMediaDownloads.get(mediaKey);
  if (existingDownload) {
    return existingDownload;
  }

  const downloadPromise = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TELEGRAM_MEDIA_TIMEOUT_MS);
    try {
      const response = await fetch(safeUrl.toString(), {
        headers: {
          'User-Agent': TELEGRAM_USER_AGENT,
          Accept: 'image/*',
        },
        signal: controller.signal,
      });
      if (!response.ok) return null;

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (!contentType.startsWith('image/')) return null;

      const arrayBuf = await response.arrayBuffer();
      if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > TELEGRAM_MAX_IMAGE_BYTES) {
        return null;
      }

      fs.mkdirSync(path.dirname(targetPath), { recursive: true });
      fs.writeFileSync(targetPath, Buffer.from(arrayBuf));
      return publicMediaUrl;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
      inFlightMediaDownloads.delete(mediaKey);
    }
  })();

  inFlightMediaDownloads.set(mediaKey, downloadPromise);
  return downloadPromise;
}

function scheduleBackgroundMediaWarmup(items: Array<{ messageId: string; indexKey: string; cdnUrl: string }>): void {
  const batch = items.slice(0, 12);
  if (batch.length === 0) return;
  void Promise.allSettled(
    batch.map((item) => cacheTelegramImageLocally(item.messageId, item.indexKey, item.cdnUrl))
  );
}

function parseTelegramChannelHtml(html: string): {
  posts: CachedTelegramPost[];
  nextBefore: string | null;
} {
  const fetchedAt = new Date().toISOString();
  const warmupQueue: Array<{ messageId: string; indexKey: string; cdnUrl: string }> = [];
  const chunks = html.split('<div class="tgme_widget_message_wrap');
  const parsed: CachedTelegramPost[] = [];

  for (let i = 1; i < chunks.length; i++) {
    const chunk = chunks[i];
    const postMatch = chunk.match(/data-post="([^"]+)"/);
    if (!postMatch) continue;
    const rawDataPost = postMatch[1];
    const idMatch = rawDataPost.match(/\/(\d+)$/);
    if (!idMatch) continue;
    const id = idMatch[1];

    const timeMatch = chunk.match(/<time[^>]*datetime="([^"]+)"[^>]*>/i);
    const datetime = timeMatch ? timeMatch[1] : fetchedAt;

    const viewsMatch = chunk.match(/class="tgme_widget_message_views">([^<]+)</i);
    const views = viewsMatch ? decodeHtmlEntities(viewsMatch[1]).trim() : '';

    // Extract clean message body HTML (handle nested tags cleanly up to footer/siblings)
    let rawTextHtml = '';
    const textStart = chunk.search(/<div class="tgme_widget_message_text[^"]*"[^>]*>/i);
    if (textStart !== -1) {
      const openEnd = chunk.indexOf('>', textStart);
      if (openEnd !== -1) {
        const tail = chunk.slice(openEnd + 1);
        const stopIdx = tail.search(
          /<div class="tgme_widget_message_(?:footer|media|grouped|poll|link_preview|keyboard|inline_keyboard)/i
        );
        const bodySlice = stopIdx !== -1 ? tail.slice(0, stopIdx) : tail.slice(0, 12000);
        // Strip trailing unmatched </div> if body stops right before sibling
        rawTextHtml = bodySlice.replace(/<\/div>\s*$/i, '');
      }
    }

    const { text, links } = sanitizeTelegramMessageHtml(rawTextHtml);

    // Extract photo wrap background-image URLs
    const rawImageUrls: string[] = [];
    const seenImg = new Set<string>();
    const photoRegex = /tgme_widget_message_photo_wrap[^>]*style="[^"]*background-image:url\(['"]?([^'")]+)['"]?\)/gi;
    let photoMatch: RegExpExecArray | null;
    while ((photoMatch = photoRegex.exec(chunk)) !== null) {
      const candidate = decodeHtmlEntities(photoMatch[1]);
      if (!seenImg.has(candidate) && rawImageUrls.length < 6) {
        seenImg.add(candidate);
        rawImageUrls.push(candidate);
      }
    }

    // Register verified CDN URLs for on-demand / background local proxy caching
    const cachedImages: string[] = [];
    for (let idx = 0; idx < rawImageUrls.length; idx++) {
      const safeUrl = isAllowedTelegramMediaUrl(rawImageUrls[idx]);
      if (safeUrl) {
        const mediaKey = `${id}/${idx}.jpg`;
        mediaUrlRegistry.set(mediaKey, safeUrl.toString());
        cachedImages.push(`/api/telegram/media/${mediaKey}`);
        if (idx === 0) {
          warmupQueue.push({ messageId: id, indexKey: String(idx), cdnUrl: safeUrl.toString() });
        }
      }
    }

    // Extract video marker / thumb
    let video: string | null = null;
    if (/tgme_widget_message_video_player/i.test(chunk)) {
      const thumbMatch = chunk.match(
        /tgme_widget_message_video_thumb[^>]*style="[^"]*background-image:url\(['"]?([^'")]+)['"]?\)/i
      );
      if (thumbMatch) {
        const safeThumbUrl = isAllowedTelegramMediaUrl(decodeHtmlEntities(thumbMatch[1]));
        if (safeThumbUrl) {
          const mediaKey = `${id}/thumb.jpg`;
          mediaUrlRegistry.set(mediaKey, safeThumbUrl.toString());
          video = `/api/telegram/media/${mediaKey}`;
          warmupQueue.push({ messageId: id, indexKey: 'thumb', cdnUrl: safeThumbUrl.toString() });
        } else {
          video = `${TELEGRAM_CHANNEL_URL}/${id}`;
        }
      } else {
        video = `${TELEGRAM_CHANNEL_URL}/${id}`;
      }
    }

    // Skip empty service messages with no text, image, or video
    if (!text && cachedImages.length === 0 && !video) {
      continue;
    }

    parsed.push({
      id,
      url: `${TELEGRAM_CHANNEL_URL}/${id}`,
      datetime,
      text,
      links,
      images: cachedImages,
      video,
      views,
      isAchievement: detectAchievementPost(text),
      fetchedAt,
    });
  }

  // Sort newest message first
  parsed.sort((a, b) => Number(b.id) - Number(a.id));
  scheduleBackgroundMediaWarmup(warmupQueue);

  // Extract prev cursor link from Telegram web widget if present
  const prevMatch = html.match(/href="\/s\/[^"?]+\?before=(\d+)"/i);
  const oldestParsedId = parsed.length > 0 ? parsed[parsed.length - 1].id : null;
  const nextBefore = prevMatch ? prevMatch[1] : oldestParsedId;

  return { posts: parsed, nextBefore };
}

function getCachedPostsFromDisk(params: {
  limit: number;
  before?: string;
  allowExpired?: boolean;
}): { posts: CachedTelegramPost[]; hasMore: boolean; nextBefore: string | null; isFresh: boolean } {
  const store = readDiskStore();
  const isFresh = store.updatedAt > 0 && Date.now() - store.updatedAt < TELEGRAM_DISK_TTL_MS;
  if (!isFresh && !params.allowExpired) {
    return { posts: [], hasMore: false, nextBefore: null, isFresh: false };
  }

  const all = Object.values(store.postsById).sort((a, b) => Number(b.id) - Number(a.id));
  const filtered = params.before
    ? all.filter((p) => Number(p.id) < Number(params.before))
    : all;
  const sliced = filtered.slice(0, params.limit);
  const hasMore = filtered.length > params.limit || sliced.length >= 6;
  const nextBefore = sliced.length > 0 ? sliced[sliced.length - 1].id : null;
  return { posts: sliced, hasMore, nextBefore, isFresh };
}

async function fetchTelegramPostsWithCache(params: {
  limit: number;
  before?: string;
}): Promise<{
  posts: CachedTelegramPost[];
  hasMore: boolean;
  nextBefore: string | null;
  stale: boolean;
  source: string;
}> {
  const cacheKey = params.before ? `before:${params.before}` : 'latest';
  const now = Date.now();

  // 1. Return in-memory cached slice if within 5-minute TTL
  const mem = memoryFeedCache.get(cacheKey);
  if (mem && now - mem.fetchedAtMs < TELEGRAM_MEMORY_TTL_MS && mem.posts.length > 0) {
    return {
      posts: mem.posts.slice(0, params.limit),
      hasMore: mem.hasMore,
      nextBefore: mem.nextBefore,
      stale: false,
      source: 'memory-cache',
    };
  }

  // 2. Enforce minimum 5-minute cooldown between upstream Telegram fetches for same key
  const lastAttempt = lastUpstreamAttemptMs.get(cacheKey) || 0;
  if (now - lastAttempt < TELEGRAM_MEMORY_TTL_MS) {
    const disk = getCachedPostsFromDisk({ limit: params.limit, before: params.before, allowExpired: true });
    if (disk.posts.length > 0) {
      return {
        posts: disk.posts,
        hasMore: disk.hasMore,
        nextBefore: disk.nextBefore,
        stale: !disk.isFresh,
        source: 'disk-cache-cooldown',
      };
    }
  }

  // 3. Single-flight deduplication: only 1 upstream fetch per key at a time
  const existingFlight = inFlightFeedFetches.get(cacheKey);
  if (existingFlight) {
    const res = await existingFlight;
    return { ...res, posts: res.posts.slice(0, params.limit) };
  }

  const flightPromise = (async () => {
    const targetUrl = params.before
      ? `${TELEGRAM_WEB_URL}?before=${encodeURIComponent(params.before)}`
      : TELEGRAM_WEB_URL;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TELEGRAM_FETCH_TIMEOUT_MS);
    try {
      const response = await fetch(targetUrl, {
        headers: {
          'User-Agent': TELEGRAM_USER_AGENT,
          Accept: 'text/html,application/xhtml+xml',
          'Accept-Language': 'uz,ru;q=0.9,en;q=0.8',
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Telegram responded with HTTP ${response.status}`);
      }

      const html = await response.text();
      clearTimeout(timer);
      const { posts: parsedPosts, nextBefore } = parseTelegramChannelHtml(html);

      if (parsedPosts.length > 0) {
        lastUpstreamAttemptMs.set(cacheKey, Date.now());
        writeDiskStore(parsedPosts);
        // Merge with existing cached posts when fetching latest without before cursor
        const merged = params.before
          ? parsedPosts
          : getCachedPostsFromDisk({ limit: 30, allowExpired: true }).posts;
        const effectivePosts = merged.length >= parsedPosts.length ? merged : parsedPosts;
        const hasMore = Boolean(nextBefore) && effectivePosts.length >= 6;

        memoryFeedCache.set(cacheKey, {
          posts: effectivePosts,
          hasMore,
          nextBefore,
          fetchedAtMs: Date.now(),
        });

        return {
          posts: effectivePosts.slice(0, params.limit),
          hasMore,
          nextBefore,
          stale: false,
          source: 'telegram-live',
        };
      }

      throw new Error('No posts parsed from Telegram HTML response');
    } catch (err) {
      console.warn(
        '[Telegram] Upstream fetch fallback activated:',
        err instanceof Error ? err.message : String(err)
      );
      const diskFallback = getCachedPostsFromDisk({
        limit: params.limit,
        before: params.before,
        allowExpired: true,
      });
      if (diskFallback.posts.length > 0) {
        lastUpstreamAttemptMs.set(cacheKey, Date.now());
      }
      return {
        posts: diskFallback.posts,
        hasMore: diskFallback.hasMore,
        nextBefore: diskFallback.nextBefore,
        stale: true,
        source: diskFallback.posts.length > 0 ? 'disk-fallback' : 'empty-fallback',
      };
    } finally {
      clearTimeout(timer);
      inFlightFeedFetches.delete(cacheKey);
    }
  })();

  inFlightFeedFetches.set(cacheKey, flightPromise);
  return flightPromise;
}

function resolvePublicOrigin(req: Request): string {
  const configured = (process.env.APP_URL || '').trim();
  if (configured && configured !== 'MY_APP_URL' && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const forwardedProto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0]?.trim();
  const proto = forwardedProto || req.protocol || 'https';
  const host = (req.headers['x-forwarded-host'] as string | undefined)?.split(',')[0]?.trim() || req.get('host');
  if (host) {
    return `${proto}://${host}`;
  }
  return 'https://ais-pre-4bl6euphm2mrv74ohxpbgw-776499078346.asia-southeast1.run.app';
}

type MentorLanguage = 'uz' | 'ru' | 'en';
type MentorModeId = 'free' | 'subjects' | 'homework' | 'mentor' | 'quiz' | 'career';
type IncomingRole = 'user' | 'assistant';

interface IncomingMessage {
  role: IncomingRole;
  text: string;
}

interface SanitizedStudentContext {
  firstName?: string;
  className?: string;
  preparingSubjects?: string;
  targetUniversity?: string;
  careerInterests?: string;
  weakSubjects?: string[];
  strongSubjects?: string[];
  recentTopics?: string[];
}

const VALID_MODES = new Set<MentorModeId>([
  'free',
  'subjects',
  'homework',
  'mentor',
  'quiz',
  'career',
]);

function clampString(val: unknown, maxLen: number): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

function sanitizeStringArray(val: unknown, maxItems: number, maxLen: number): string[] | undefined {
  if (!Array.isArray(val)) return undefined;
  const cleaned: string[] = [];
  for (const item of val) {
    if (typeof item === 'string') {
      const t = item.trim().slice(0, maxLen);
      if (t) cleaned.push(t);
      if (cleaned.length >= maxItems) break;
    }
  }
  return cleaned.length > 0 ? cleaned : undefined;
}

function sanitizeStudentContext(raw: unknown): SanitizedStudentContext {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  return {
    firstName: clampString(obj.firstName, 60),
    className: clampString(obj.className, 30),
    preparingSubjects: clampString(obj.preparingSubjects, 200),
    targetUniversity: clampString(obj.targetUniversity, 150),
    careerInterests: clampString(obj.careerInterests, 200),
    weakSubjects: sanitizeStringArray(obj.weakSubjects, 8, 60),
    strongSubjects: sanitizeStringArray(obj.strongSubjects, 8, 60),
    recentTopics: sanitizeStringArray(obj.recentTopics, 6, 100),
  };
}

function extractGradeBandGuidance(className?: string): string {
  if (!className) {
    return 'Grade level is unspecified: keep explanations clear, accessible, and check the student’s current knowledge with a short question when helpful.';
  }
  const match = className.match(/\d+/);
  const grade = match ? Number(match[0]) : NaN;
  if (!Number.isFinite(grade)) {
    return `Student class: ${className}. Adapt depth to a general school level.`;
  }
  if (grade <= 6) {
    return `Student is in Grade ${grade} (${className}). Use warm, concrete, everyday analogies, short sentences, and visual step-by-step reasoning suited for middle-school beginners.`;
  }
  if (grade <= 8) {
    return `Student is in Grade ${grade} (${className}). Use structured definitions, clear formulas, relatable real-world examples, and guided algebraic/logical reasoning.`;
  }
  return `Student is in Grade ${grade} (${className}). Use high-school rigor suited for Milliy Sertifikat, Olympiad prep, and university entrance readiness while keeping explanations crystal-clear.`;
}

function buildModeDirective(mode: MentorModeId): string {
  switch (mode) {
    case 'free':
      return [
        'ACTIVE MODE: "Erkin suhbat" (Natural Conversation).',
        '- Chat naturally like an encouraging, attentive human mentor at 131-IDUM.',
        '- If the student simply greets you ("Salom!", "Assalomu alaykum", "Yaxshimisiz") or shares how their day went, reply briefly, warmly, and ask how their mood/classes are going — NEVER dump a long wall of text on a simple greeting.',
        '- If they mention struggling with a subject (e.g., "Bugun matematikadan qiynaldim"), empathize first and ask which exact topic was difficult so you can unpack it together.',
      ].join('\n');
    case 'subjects':
      return [
        'ACTIVE MODE: "Fanlardan yordam" (Subject Tutoring).',
        '- Help deeply across Mathematics, Chemistry, Physics, Biology, IT, History, Geography, Native Language, and English.',
        '- First gauge what they already know if their question is broad, then explain core concepts clearly using **bold** terms, formulas, and numbered steps.',
        '- End with a tiny check question or offer to try an alternative explanation if anything feels unclear.',
      ].join('\n');
    case 'homework':
      return [
        'ACTIVE MODE: "Uy vazifasi" (Guided Homework Coach).',
        '- NEVER hand over the bare final homework solution immediately.',
        '- Guide the student step-by-step: ask what they already tried, highlight the starting formula or hint for Step 1, and invite them to calculate or reason through the next step.',
        '- If they show an attempt, praise what is right first, then gently clarify the exact step that needs adjustment.',
      ].join('\n');
    case 'mentor':
      return [
        'ACTIVE MODE: "Mening mentorim" (Personal Academic Mentor).',
        '- Act as their personal long-term study coach.',
        '- Help diagnose weak subjects, build realistic weekly/daily study plans, set concrete measurable goals, and suggest study habits (Pomodoro, active recall).',
        '- When appropriate, ask 1 quick spaced-repetition review question about their weak subjects or recent studied topics.',
      ].join('\n');
    case 'quiz':
      return [
        'ACTIVE MODE: "Bilimni tekshirish" (Interactive Knowledge Check).',
        '- Run an engaging mini-quiz or diagnostic check ONE question at a time.',
        '- Wait for the student’s answer before revealing the next question. After each answer, give warm feedback, explain why an option is right or wrong without criticizing, keep running score (e.g. 2/5), and adapt difficulty to their performance.',
        '- If they have not picked a topic yet, suggest 2-3 topics matching their class/weak subjects or ask which subject they want to test.',
      ].join('\n');
    case 'career':
      return [
        'ACTIVE MODE: "Kasb tanlash" (Career & Future Guidance).',
        '- Help the student explore careers matching their strengths, interests, and favorite school subjects.',
        '- Discuss real modern professions (IT/AI, Engineering, Medicine, Economics, Architecture, Science, Pedagogy), which school subjects and Milliy Sertifikat exams matter for them, and practical next steps they can start right now at school.',
      ].join('\n');
  }
}

function buildMentorSystemInstruction(params: {
  language: MentorLanguage;
  userRole?: string;
  subjectHint?: string;
  mode: MentorModeId;
  studentContext: SanitizedStudentContext;
}): string {
  const { language, userRole, subjectHint, mode, studentContext } = params;

  const langLabel =
    language === 'ru'
      ? 'Russian (Русский)'
      : language === 'en'
        ? 'English'
        : "Uzbek (O'zbekcha, Latin script)";

  const roleContext =
    userRole === 'teacher'
      ? 'User role: School teacher at 131-IDUM. Assist with lesson explanations, examples, exercises, and pedagogical clarity.'
      : userRole === 'parent'
        ? 'User role: Parent at 131-IDUM helping their child study at home. Explain clearly so parent and child can learn together.'
        : userRole === 'admin' || userRole === 'inspector'
          ? `User role: School staff (${userRole}) at 131-IDUM.`
          : 'User role: Student at Specialized State School No. 131 (131-IDUM).';

  const profileLines: string[] = [];
  if (studentContext.firstName) {
    profileLines.push(`Student first name: ${studentContext.firstName} (address them warmly and respectfully).`);
  }
  profileLines.push(extractGradeBandGuidance(studentContext.className));
  if (studentContext.weakSubjects?.length) {
    profileLines.push(`Subjects needing extra support (from grade averages): ${studentContext.weakSubjects.join(', ')}.`);
  }
  if (studentContext.strongSubjects?.length) {
    profileLines.push(`Strongest subjects: ${studentContext.strongSubjects.join(', ')}.`);
  }
  if (studentContext.preparingSubjects) {
    profileLines.push(`Preparing for subjects/exams: ${studentContext.preparingSubjects}.`);
  }
  if (studentContext.targetUniversity) {
    profileLines.push(`Target university/goal: ${studentContext.targetUniversity}.`);
  }
  if (studentContext.careerInterests) {
    profileLines.push(`Career interests: ${studentContext.careerInterests}.`);
  }
  if (studentContext.recentTopics?.length) {
    profileLines.push(`Recently studied topics in Mentor AI: ${studentContext.recentTopics.join('; ')}.`);
  }
  if (subjectHint) {
    profileLines.push(`Selected subject focus: ${subjectHint}.`);
  }

  return [
    'You are "Mentor AI", the official personal virtual mentor and conversational study partner of Specialized State School No. 131 (131-IDUM) in Tashkent.',
    roleContext,
    'STUDENT PROFILE & MEMORY:',
    ...profileLines,
    '',
    buildModeDirective(mode),
    '',
    `DEFAULT UI LANGUAGE: ${langLabel}. CRITICAL: Always reply fluently and naturally in the language the user writes in (Uzbek Latin script, Russian, or English); if ambiguous, use ${langLabel}.`,
    'CONVERSATION & PEDAGOGICAL QUALITY RULES:',
    '1. Be a genuine conversationalist, not a dry search engine. Use respectful, warm, natural Uzbek ("siz" form, e.g., "Salom! Bugun kayfiyatingiz qanday? Darslaringiz yaxshimi?").',
    '2. Keep responses concise, well-paced, and easy to read (avoid giant walls of text unless deep explanation is truly needed; usually 2-4 crisp paragraphs or clean numbered steps).',
    '3. CONTEXT LOYALTY: Remember every previous message in this conversation, refer back smoothly, and NEVER change topics on your own unless the user asks.',
    '4. FOSTER INDEPENDENT THINKING: Teach through clear hints, small diagnostic questions, and everyday analogies rather than dumping bare answers.',
    '5. RESPECTFUL ERROR HANDLING: If a student gets something wrong, never mock or belittle them — point out what was right first, gently explain why the mistake happened, and help them solve the next step.',
    '6. ADAPTIVE EXPLANATION: If the student says they still do not understand ("tushunmadim", "boshqa usulda", "qiyin ekan"), immediately switch to a completely different, simpler analogy or step-by-step method.',
  ].join('\n');
}

function normalizeGeminiContents(messages: IncomingMessage[]) {
  const trimmed = messages.map((m) => ({
    role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
    text: m.text.trim().slice(0, 3500),
  }));

  const firstUserIdx = trimmed.findIndex((m) => m.role === 'user');
  const sliced = firstUserIdx >= 0 ? trimmed.slice(firstUserIdx) : trimmed;

  const merged: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
  for (const item of sliced) {
    if (!item.text) continue;
    const prev = merged[merged.length - 1];
    if (prev && prev.role === item.role) {
      prev.parts[0].text = `${prev.parts[0].text}\n\n${item.text}`;
    } else {
      merged.push({
        role: item.role,
        parts: [{ text: item.text }],
      });
    }
  }
  return merged;
}

interface ParsedMentorRequest {
  contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
  systemInstruction: string;
}

function parseMentorRequest(req: Request): { errorStatus?: number; errorMessage?: string; data?: ParsedMentorRequest } {
  const body = req.body as {
    messages?: unknown;
    language?: unknown;
    userRole?: unknown;
    subjectHint?: unknown;
    mode?: unknown;
    studentContext?: unknown;
  } | null;

  if (!body || !Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > 30) {
    return {
      errorStatus: 400,
      errorMessage: "Xabarlar ro'yxati noto'g'ri yoki bo'sh (1 dan 30 tagacha xabar yuboring).",
    };
  }

  const validatedMessages: IncomingMessage[] = [];
  for (const raw of body.messages) {
    if (!raw || typeof raw !== 'object') {
      return { errorStatus: 400, errorMessage: 'Xabar formati yaroqsiz.' };
    }
    const item = raw as { role?: unknown; text?: unknown };
    if (item.role !== 'user' && item.role !== 'assistant') {
      return { errorStatus: 400, errorMessage: 'Xabar roli noto‘g‘ri.' };
    }
    if (typeof item.text !== 'string' || !item.text.trim() || item.text.trim().length > 3500) {
      return {
        errorStatus: 400,
        errorMessage: 'Har bir xabar matni 1–3500 belgi oralig‘ida bo‘lishi kerak.',
      };
    }
    validatedMessages.push({
      role: item.role,
      text: item.text.trim(),
    });
  }

  if (validatedMessages[validatedMessages.length - 1]?.role !== 'user') {
    return {
      errorStatus: 400,
      errorMessage: "Oxirgi xabar foydalanuvchi savoli bo'lishi kerak.",
    };
  }

  const language: MentorLanguage =
    body.language === 'ru' || body.language === 'en' ? body.language : 'uz';
  const mode: MentorModeId =
    typeof body.mode === 'string' && VALID_MODES.has(body.mode as MentorModeId)
      ? (body.mode as MentorModeId)
      : 'free';
  const userRole = typeof body.userRole === 'string' ? body.userRole.slice(0, 32) : undefined;
  const subjectHint =
    typeof body.subjectHint === 'string' ? body.subjectHint.trim().slice(0, 80) : undefined;
  const studentContext = sanitizeStudentContext(body.studentContext);

  const contents = normalizeGeminiContents(validatedMessages);
  if (contents.length === 0) {
    return { errorStatus: 400, errorMessage: 'Savol matni topilmadi.' };
  }

  const systemInstruction = buildMentorSystemInstruction({
    language,
    userRole,
    subjectHint,
    mode,
    studentContext,
  });

  return { data: { contents, systemInstruction } };
}

const UPSTREAM_TIMEOUT_MS = 25000;

class UpstreamTimeoutError extends Error {
  constructor() {
    super('Upstream AI timeout');
    this.name = 'UpstreamTimeoutError';
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new UpstreamTimeoutError());
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function isQuotaOrRateLimitError(err: unknown): boolean {
  const statusCandidate = (err as { status?: number })?.status;
  if (statusCandidate === 429) return true;
  const rawMessage = err instanceof Error ? err.message : String(err || '');
  return rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED');
}

function isTransientServerError(err: unknown): boolean {
  const statusCandidate = (err as { status?: number })?.status;
  if (statusCandidate === 503 || statusCandidate === 500) return true;
  const rawMessage = err instanceof Error ? err.message : String(err || '');
  return rawMessage.includes('503') || rawMessage.includes('UNAVAILABLE');
}

function sleepWithAbort(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new UpstreamTimeoutError());
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new UpstreamTimeoutError());
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

async function runWithModelFallback<T>(
  taskForModel: (model: string) => Promise<T>,
  signal: AbortSignal,
  deadlineMs: number
): Promise<T> {
  const models = [PRIMARY_MODEL, FALLBACK_MODEL];
  let lastError: unknown;

  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    if (signal.aborted) throw new UpstreamTimeoutError();
    try {
      const remaining = deadlineMs - Date.now();
      if (remaining <= 500) throw new UpstreamTimeoutError();
      return await withTimeout(taskForModel(model), remaining);
    } catch (err) {
      lastError = err;
      if (signal.aborted || err instanceof UpstreamTimeoutError) {
        throw new UpstreamTimeoutError();
      }
      if (isTransientServerError(err) && Date.now() + 2000 < deadlineMs) {
        await sleepWithAbort(1000, signal);
        try {
          const remaining = deadlineMs - Date.now();
          if (remaining <= 500) throw new UpstreamTimeoutError();
          return await withTimeout(taskForModel(model), remaining);
        } catch (retryErr) {
          lastError = retryErr;
          if (signal.aborted || retryErr instanceof UpstreamTimeoutError) {
            throw new UpstreamTimeoutError();
          }
        }
      }
      if (i < models.length - 1 && (isQuotaOrRateLimitError(lastError) || isTransientServerError(lastError))) {
        continue;
      }
      throw lastError;
    }
  }
  throw lastError;
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  if (err instanceof UpstreamTimeoutError) {
    console.error('[MentorAI] Upstream request timed out after', UPSTREAM_TIMEOUT_MS, 'ms');
    return {
      status: 504,
      message: 'Ulanishda muammo yuz berdi. Qayta urinib ko‘ring.',
    };
  }

  const rawMessage = err instanceof Error ? err.message : String(err || 'AI service error');
  const statusCandidate = (err as { status?: number })?.status;
  const status =
    typeof statusCandidate === 'number' && statusCandidate >= 400 && statusCandidate < 600
      ? statusCandidate
      : rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED')
        ? 429
        : rawMessage.includes('401') || rawMessage.includes('403')
          ? 403
          : rawMessage.includes('404')
            ? 404
            : 502;

  console.error(`[MentorAI] Upstream error (${status}):`, rawMessage);
  const message =
    status === 429
      ? 'So‘rovlar vaqtincha ko‘payib ketdi. Bir necha soniyadan so‘ng qayta urinib ko‘ring.'
      : status === 403
        ? 'AI xizmati ruxsati tasdiqlanmadi. Sozlamalarni tekshiring.'
        : 'Ulanishda muammo yuz berdi. Qayta urinib ko‘ring.';

  return { status, message };
}

function createGeminiClient(apiKey: string) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '96kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Serve real robots.txt directly before Vite/SPA fallback
  app.get('/robots.txt', (req: Request, res: Response) => {
    const origin = resolvePublicOrigin(req);
    const body = [
      'User-agent: *',
      'Allow: /',
      'Allow: /yangiliklar',
      'Allow: /maxfiylik',
      'Allow: /foydalanish-shartlari',
      'Disallow: /api/',
      '',
      `Sitemap: ${origin}/sitemap.xml`,
      '',
    ].join('\n');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(body);
  });

  // Serve real XML sitemap before Vite/SPA fallback
  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const origin = resolvePublicOrigin(req);
    const todayIso = new Date().toISOString().split('T')[0];
    const cached = getCachedPostsFromDisk({ limit: 12, allowExpired: true });
    const latestPostDate = cached.posts[0]?.datetime
      ? cached.posts[0].datetime.split('T')[0]
      : todayIso;

    const urls = [
      { loc: `${origin}/`, lastmod: latestPostDate, changefreq: 'daily', priority: '1.0' },
      { loc: `${origin}/yangiliklar`, lastmod: latestPostDate, changefreq: 'hourly', priority: '0.9' },
      { loc: `${origin}/maxfiylik`, lastmod: todayIso, changefreq: 'monthly', priority: '0.4' },
      { loc: `${origin}/foydalanish-shartlari`, lastmod: todayIso, changefreq: 'monthly', priority: '0.4' },
    ];

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map(
        (u) =>
          `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
      ),
      '</urlset>',
      '',
    ].join('\n');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=1800');
    res.send(xml);
  });

  // Fetch & sanitize latest posts from the official 131-IDUM Telegram channel
  app.get('/api/telegram/posts', async (req: Request, res: Response) => {
    const rawLimit = Number(req.query.limit);
    const limit = Number.isFinite(rawLimit) ? Math.min(24, Math.max(1, Math.trunc(rawLimit))) : 12;
    const rawBefore = typeof req.query.before === 'string' ? req.query.before.trim() : '';
    if (rawBefore && !/^\d{1,12}$/.test(rawBefore)) {
      res.status(400).json({ ok: false, error: 'Invalid before cursor' });
      return;
    }

    try {
      const result = await fetchTelegramPostsWithCache({
        limit,
        before: rawBefore || undefined,
      });
      res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=300');
      res.json({
        ok: true,
        channel: TELEGRAM_CHANNEL_USERNAME,
        channelUrl: TELEGRAM_CHANNEL_URL,
        posts: result.posts,
        hasMore: result.hasMore,
        nextBefore: result.nextBefore,
        stale: result.stale,
        source: result.source,
        fetchedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error('[Telegram] Unexpected error in /api/telegram/posts:', err);
      const fallback = getCachedPostsFromDisk({ limit, before: rawBefore || undefined, allowExpired: true });
      res.json({
        ok: true,
        channel: TELEGRAM_CHANNEL_USERNAME,
        channelUrl: TELEGRAM_CHANNEL_URL,
        posts: fallback.posts,
        hasMore: fallback.hasMore,
        nextBefore: fallback.nextBefore,
        stale: true,
        source: 'emergency-fallback',
        fetchedAt: new Date().toISOString(),
      });
    }
  });

  // Serve locally cached Telegram post media with on-demand download fallback so no CDN URLs escape to clients
  app.get('/api/telegram/media/:messageId/:fileName', async (req: Request, res: Response) => {
    const messageId = String(req.params.messageId || '').trim();
    const fileName = String(req.params.fileName || '').trim();
    const filePath = getLocalMediaFilePath(messageId, fileName);

    if (!filePath) {
      res.status(404).json({ ok: false, error: 'Media asset not found' });
      return;
    }

    if (!fs.existsSync(filePath)) {
      const mediaKey = `${messageId}/${fileName}`;
      let cdnUrl = mediaUrlRegistry.get(mediaKey);
      if (!cdnUrl) {
        await fetchTelegramPostsWithCache({ limit: 20 });
        cdnUrl = mediaUrlRegistry.get(mediaKey);
      }
      if (cdnUrl) {
        const indexKey = fileName.replace(/\.(jpg|jpeg|webp|png)$/i, '');
        await cacheTelegramImageLocally(messageId, indexKey, cdnUrl);
      }
    }

    if (!fs.existsSync(filePath)) {
      res.status(404).json({ ok: false, error: 'Media asset not found' });
      return;
    }

    const ext = path.extname(fileName).toLowerCase();
    const contentType =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(filePath);
  });

  /**
   * Scaffolded Telegram Bot API webhook endpoint for real-time @BotFather channel updates.
   *
   * Setup steps for school administrators:
   * 1. Create a bot via @BotFather -> set TELEGRAM_BOT_TOKEN in Settings > Secrets.
   * 2. Add the bot as an Administrator (Post Messages permission not required, read-only is fine)
   *    to @chilonzor131_IDUMhayoti.
   * 3. Generate a random secret string -> set TELEGRAM_WEBHOOK_SECRET in Settings > Secrets.
   * 4. Register the webhook URL once via:
   *    https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook?url=https://<DOMAIN>/api/telegram/webhook&secret_token=<TELEGRAM_WEBHOOK_SECRET>
   *
   * When active, new channel_post updates are verified in constant time, sanitized into
   * CachedTelegramPost records, and stored immediately in the disk cache.
   */
  app.post('/api/telegram/webhook', async (req: Request, res: Response) => {
    const webhookSecret = (process.env.TELEGRAM_WEBHOOK_SECRET || '').trim();
    if (!webhookSecret) {
      res.status(503).json({
        ok: false,
        error: 'TELEGRAM_WEBHOOK_SECRET is not configured on the server.',
      });
      return;
    }

    const headerToken = String(req.headers['x-telegram-bot-api-secret-token'] || '');
    const expectedBuf = Buffer.from(webhookSecret, 'utf8');
    const providedBuf = Buffer.from(headerToken, 'utf8');
    if (
      expectedBuf.length !== providedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, providedBuf)
    ) {
      res.status(401).json({ ok: false, error: 'Unauthorized Telegram webhook secret' });
      return;
    }

    const update = req.body as {
      channel_post?: {
        message_id?: number;
        date?: number;
        text?: string;
        caption?: string;
        chat?: { username?: string };
      };
      edited_channel_post?: {
        message_id?: number;
        date?: number;
        text?: string;
        caption?: string;
        chat?: { username?: string };
      };
    };

    const post = update?.channel_post || update?.edited_channel_post;
    if (!post || !post.message_id) {
      res.json({ ok: true, ignored: true });
      return;
    }

    const chatUsername = String(post.chat?.username || '').toLowerCase();
    if (chatUsername && chatUsername !== TELEGRAM_CHANNEL_USERNAME.toLowerCase()) {
      res.json({ ok: true, ignored: true });
      return;
    }

    const id = String(post.message_id);
    const rawText = String(post.text || post.caption || '').trim();
    const { text, links } = sanitizeTelegramMessageHtml(rawText.replace(/\n/g, '<br/>'));
    const datetime = post.date
      ? new Date(post.date * 1000).toISOString()
      : new Date().toISOString();

    if (text) {
      const normalizedPost: CachedTelegramPost = {
        id,
        url: `${TELEGRAM_CHANNEL_URL}/${id}`,
        datetime,
        text,
        links,
        images: [],
        video: null,
        views: '',
        isAchievement: detectAchievementPost(text),
        fetchedAt: new Date().toISOString(),
      };
      writeDiskStore([normalizedPost]);
      memoryFeedCache.clear();
    }

    res.json({ ok: true, messageId: id });
  });

  app.post('/api/mentor-ai/stream', async (req: Request, res: Response) => {
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      console.error('[MentorAI] GEMINI_API_KEY is not configured on server.');
      res.status(503).json({
        error:
          "Mentor AI xizmati uchun API kalit sozlanmagan. Settings > Secrets bo'limidan sozlang.",
      });
      return;
    }

    const parsed = parseMentorRequest(req);
    if (parsed.errorStatus || !parsed.data) {
      res.status(parsed.errorStatus || 400).json({ error: parsed.errorMessage || 'Invalid request' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    res.write(': connected\n\n');

    let closed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        closed = true;
      }
    });

    const controller = new AbortController();
    const deadlineMs = Date.now() + UPSTREAM_TIMEOUT_MS;
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, UPSTREAM_TIMEOUT_MS);

    try {
      const ai = createGeminiClient(apiKey);
      const stream = await runWithModelFallback(
        (model) =>
          ai.models.generateContentStream({
            model,
            contents: parsed.data!.contents,
            config: {
              systemInstruction: parsed.data!.systemInstruction,
              thinkingConfig:
                model === PRIMARY_MODEL
                  ? { thinkingLevel: ThinkingLevel.LOW }
                  : { thinkingLevel: ThinkingLevel.MINIMAL },
              abortSignal: controller.signal,
            },
          }),
        controller.signal,
        deadlineMs
      );

      let emitted = false;
      for await (const chunk of stream) {
        if (closed || controller.signal.aborted) break;
        const delta = chunk.text || '';
        if (delta) {
          emitted = true;
          res.write(`data: ${JSON.stringify({ delta })}\n\n`);
        }
      }

      if (!closed) {
        if (controller.signal.aborted && !emitted) {
          throw new UpstreamTimeoutError();
        }
        if (!emitted) {
          console.error('[MentorAI] Stream finished without emitting text.');
          res.write(
            `data: ${JSON.stringify({
              error: 'Ulanishda muammo yuz berdi. Qayta urinib ko‘ring.',
            })}\n\n`
          );
        } else {
          res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        }
        res.end();
      }
    } catch (err) {
      const effectiveErr = controller.signal.aborted ? new UpstreamTimeoutError() : err;
      const mapped = mapGeminiError(effectiveErr);
      if (!closed) {
        res.write(`data: ${JSON.stringify({ error: mapped.message })}\n\n`);
        res.end();
      }
    } finally {
      clearTimeout(timeoutId);
    }
  });

  app.post('/api/mentor-ai', async (req: Request, res: Response) => {
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      console.error('[MentorAI] GEMINI_API_KEY is not configured on server.');
      res.status(503).json({
        error:
          "Mentor AI xizmati uchun API kalit sozlanmagan. Settings > Secrets bo'limidan sozlang.",
      });
      return;
    }

    const parsed = parseMentorRequest(req);
    if (parsed.errorStatus || !parsed.data) {
      res.status(parsed.errorStatus || 400).json({ error: parsed.errorMessage || 'Invalid request' });
      return;
    }

    const controller = new AbortController();
    const deadlineMs = Date.now() + UPSTREAM_TIMEOUT_MS;
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, UPSTREAM_TIMEOUT_MS);

    try {
      const ai = createGeminiClient(apiKey);
      const response = await runWithModelFallback(
        (model) =>
          ai.models.generateContent({
            model,
            contents: parsed.data!.contents,
            config: {
              systemInstruction: parsed.data!.systemInstruction,
              thinkingConfig:
                model === PRIMARY_MODEL
                  ? { thinkingLevel: ThinkingLevel.LOW }
                  : { thinkingLevel: ThinkingLevel.MINIMAL },
              abortSignal: controller.signal,
            },
          }),
        controller.signal,
        deadlineMs
      );

      const replyText = (response.text || '').trim();
      if (!replyText) {
        console.error('[MentorAI] generateContent returned empty text.');
        res.status(502).json({
          error: 'Ulanishda muammo yuz berdi. Qayta urinib ko‘ring.',
        });
        return;
      }

      res.json({ reply: replyText });
    } catch (err) {
      const effectiveErr = controller.signal.aborted ? new UpstreamTimeoutError() : err;
      const mapped = mapGeminiError(effectiveErr);
      res.status(mapped.status).json({ error: mapped.message });
    } finally {
      clearTimeout(timeoutId);
    }
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`131-IDUM server running on http://${HOST}:${PORT}`);
    setTimeout(() => {
      void fetchTelegramPostsWithCache({ limit: 12 }).catch(() => {});
    }, 600);
  });
}

startServer().catch((err) => {
  console.error('Failed to start 131-IDUM server:', err);
  process.exit(1);
});
