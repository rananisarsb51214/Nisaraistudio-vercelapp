export const YOUTUBE_UPLOAD_SCOPES = [
  'https://www.googleapis.com/auth/youtube.upload',
] as const;

export const RETRIABLE_STATUS_CODES = new Set([500, 502, 503, 504]);
export const MAX_RETRIES = 6;
export const DEFAULT_CHUNK_SIZE_BYTES = 5 * 1024 * 1024; // 5 MiB

export type YouTubePrivacyStatus = 'public' | 'private' | 'unlisted';

export interface YouTubeUploadMetadataInput {
  title: string;
  description?: string;
  tags?: string[];
  categoryId?: string;
  privacyStatus?: YouTubePrivacyStatus;
  publishAt?: string | Date | null;
  selfDeclaredMadeForKids?: boolean;
}

export interface YouTubeUploadBody {
  snippet: {
    title: string;
    description: string;
    categoryId: string;
    tags?: string[];
  };
  status: {
    privacyStatus: YouTubePrivacyStatus;
    selfDeclaredMadeForKids: boolean;
    publishAt?: string;
  };
}

export interface YouTubeUploadResult {
  video_id: string | null;
  privacy_status: string | null;
  publish_at: string | null;
}

export class YouTubeValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'YouTubeValidationError';
  }
}

export class YouTubeApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'YouTubeApiError';
    this.status = status;
  }
}

/**
 * Validates and formats an optional publishAt timestamp into strict UTC ISO-8601
 * (`YYYY-MM-DDTHH:mm:ssZ`), ensuring it is strictly in the future.
 */
export function formatPublishAt(publishAt?: string | Date | null): string | null {
  if (publishAt === undefined || publishAt === null) {
    return null;
  }
  if (typeof publishAt === 'string' && publishAt.trim() === '') {
    return null;
  }

  let parsed: Date;
  if (publishAt instanceof Date) {
    parsed = publishAt;
  } else {
    const raw = publishAt.trim();
    // If no timezone offset is specified, assume UTC
    const hasTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw);
    parsed = new Date(hasTz ? raw : `${raw}Z`);
  }

  if (Number.isNaN(parsed.getTime())) {
    throw new YouTubeValidationError('publish_at must be a valid ISO-8601 timestamp.');
  }

  if (parsed.getTime() <= Date.now()) {
    throw new YouTubeValidationError('publish_at must be a future timestamp in UTC.');
  }

  return parsed.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export function buildYouTubeVideoMetadata(input: YouTubeUploadMetadataInput): {
  body: YouTubeUploadBody;
  effectivePrivacy: YouTubePrivacyStatus;
  formattedPublishAt: string | null;
} {
  const cleanTitle = (input.title ?? '').trim();
  if (!cleanTitle) {
    throw new YouTubeValidationError('Video title is required.');
  }

  const allowedPrivacy: YouTubePrivacyStatus[] = ['public', 'private', 'unlisted'];
  const requestedPrivacy: YouTubePrivacyStatus = allowedPrivacy.includes(
    input.privacyStatus as YouTubePrivacyStatus
  )
    ? (input.privacyStatus as YouTubePrivacyStatus)
    : 'public';

  const formattedPublishAt = formatPublishAt(input.publishAt);
  const effectivePrivacy: YouTubePrivacyStatus = formattedPublishAt
    ? 'private'
    : requestedPrivacy;

  const cleanTags = Array.isArray(input.tags)
    ? input.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 500)
    : [];

  const body: YouTubeUploadBody = {
    snippet: {
      title: cleanTitle.slice(0, 100),
      description: String(input.description ?? ''),
      categoryId: String(input.categoryId || '22'),
    },
    status: {
      privacyStatus: effectivePrivacy,
      selfDeclaredMadeForKids: Boolean(input.selfDeclaredMadeForKids),
    },
  };

  if (cleanTags.length > 0) {
    body.snippet.tags = cleanTags;
  }

  if (formattedPublishAt) {
    body.status.publishAt = formattedPublishAt;
  }

  return { body, effectivePrivacy, formattedPublishAt };
}

/**
 * Strict URL allowlist check to ensure chunk uploads only target Google's
 * official YouTube Data API v3 resumable upload endpoint.
 */
export function isAllowedYouTubeUploadUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'www.googleapis.com' &&
      parsed.pathname.startsWith('/upload/youtube/v3/videos')
    );
  } catch {
    return false;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function computeBackoffMs(retryCount: number): number {
  const seconds = Math.min(2 ** retryCount, 64) + Math.random();
  return Math.round(seconds * 1000);
}

export async function initiateResumableUploadSession(params: {
  accessToken: string;
  metadata: YouTubeUploadMetadataInput;
  contentLength: number;
  contentType: string;
}): Promise<{
  uploadSessionUrl: string;
  effectivePrivacy: YouTubePrivacyStatus;
  publishAt: string | null;
}> {
  const { accessToken, metadata, contentLength, contentType } = params;

  if (!Number.isFinite(contentLength) || contentLength <= 0) {
    throw new YouTubeValidationError('Video file size must be greater than 0 bytes.');
  }

  const { body, effectivePrivacy, formattedPublishAt } = buildYouTubeVideoMetadata(metadata);

  const initEndpoint =
    'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status';

  let retryCount = 0;

  while (true) {
    try {
      const response = await fetch(initEndpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json; charset=UTF-8',
          'X-Upload-Content-Length': String(contentLength),
          'X-Upload-Content-Type': contentType || 'video/*',
        },
        body: JSON.stringify(body),
      });

      if (response.ok) {
        const location = response.headers.get('location');
        if (!location || !isAllowedYouTubeUploadUrl(location)) {
          throw new YouTubeApiError(
            'YouTube did not return a valid resumable upload session URL.',
            502
          );
        }
        return {
          uploadSessionUrl: location,
          effectivePrivacy,
          publishAt: formattedPublishAt,
        };
      }

      if (RETRIABLE_STATUS_CODES.has(response.status) && retryCount < MAX_RETRIES) {
        retryCount += 1;
        await sleep(computeBackoffMs(retryCount));
        continue;
      }

      const errorText = await response.text().catch(() => '');
      throw new YouTubeApiError(
        `YouTube API error (${response.status}): ${errorText || response.statusText}`,
        response.status
      );
    } catch (err) {
      if (err instanceof YouTubeApiError || err instanceof YouTubeValidationError) {
        throw err;
      }
      if (retryCount < MAX_RETRIES) {
        retryCount += 1;
        await sleep(computeBackoffMs(retryCount));
        continue;
      }
      throw new YouTubeApiError(
        err instanceof Error ? err.message : 'Network error initiating YouTube upload',
        502
      );
    }
  }
}

export async function uploadChunkWithBackoff(params: {
  uploadSessionUrl: string;
  chunk: ArrayBuffer | Uint8Array;
  startByte: number;
  endByte: number;
  totalBytes: number;
  contentType: string;
}): Promise<
  | { completed: false; uploadedThrough: number }
  | { completed: true; result: YouTubeUploadResult }
> {
  const { uploadSessionUrl, chunk, startByte, endByte, totalBytes, contentType } = params;

  if (!isAllowedYouTubeUploadUrl(uploadSessionUrl)) {
    throw new YouTubeValidationError('Invalid YouTube resumable upload session URL.');
  }

  let retryCount = 0;

  while (true) {
    try {
      const response = await fetch(uploadSessionUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': contentType || 'application/octet-stream',
          'Content-Range': `bytes ${startByte}-${endByte}/${totalBytes}`,
        },
        body: chunk instanceof Uint8Array ? (chunk as unknown as BodyInit) : chunk,
      });

      if (response.status === 308) {
        const rangeHeader = response.headers.get('range');
        let uploadedThrough = endByte;
        if (rangeHeader) {
          const match = rangeHeader.match(/bytes=0-(\d+)/i);
          if (match) {
            uploadedThrough = Number(match[1]);
          }
        }
        return { completed: false, uploadedThrough };
      }

      if (response.status === 200 || response.status === 201) {
        const data = (await response.json()) as {
          id?: string;
          status?: { privacyStatus?: string; publishAt?: string };
        };
        return {
          completed: true,
          result: {
            video_id: data.id ?? null,
            privacy_status: data.status?.privacyStatus ?? null,
            publish_at: data.status?.publishAt ?? null,
          },
        };
      }

      if (RETRIABLE_STATUS_CODES.has(response.status) && retryCount < MAX_RETRIES) {
        retryCount += 1;
        await sleep(computeBackoffMs(retryCount));
        continue;
      }

      const errorText = await response.text().catch(() => '');
      throw new YouTubeApiError(
        `YouTube chunk upload error (${response.status}): ${errorText || response.statusText}`,
        response.status
      );
    } catch (err) {
      if (err instanceof YouTubeApiError || err instanceof YouTubeValidationError) {
        throw err;
      }
      if (retryCount < MAX_RETRIES) {
        retryCount += 1;
        await sleep(computeBackoffMs(retryCount));
        continue;
      }
      throw new YouTubeApiError(
        err instanceof Error ? err.message : 'Network error uploading video chunk',
        502
      );
    }
  }
}

export async function uploadVideoResumable(params: {
  accessToken: string;
  fileBytes: Uint8Array;
  contentType: string;
  metadata: YouTubeUploadMetadataInput;
  chunkSizeBytes?: number;
}): Promise<YouTubeUploadResult> {
  const {
    accessToken,
    fileBytes,
    contentType,
    metadata,
    chunkSizeBytes = DEFAULT_CHUNK_SIZE_BYTES,
  } = params;

  const totalBytes = fileBytes.byteLength;
  const { uploadSessionUrl } = await initiateResumableUploadSession({
    accessToken,
    metadata,
    contentLength: totalBytes,
    contentType,
  });

  let offset = 0;
  while (offset < totalBytes) {
    const end = Math.min(offset + chunkSizeBytes, totalBytes) - 1;
    const chunk = fileBytes.subarray(offset, end + 1);
    const step = await uploadChunkWithBackoff({
      uploadSessionUrl,
      chunk,
      startByte: offset,
      endByte: end,
      totalBytes,
      contentType,
    });

    if (step.completed) {
      return step.result;
    }

    offset = step.uploadedThrough + 1;
  }

  throw new YouTubeApiError('Upload finished without receiving YouTube video metadata.', 502);
}
