export const dynamic = 'force-dynamic';
export const maxDuration = 60;

import { NextRequest, NextResponse } from 'next/server';
import {
  DEFAULT_CHUNK_SIZE_BYTES,
  YouTubeApiError,
  YouTubePrivacyStatus,
  YouTubeValidationError,
  initiateResumableUploadSession,
  isAllowedYouTubeUploadUrl,
  uploadChunkWithBackoff,
  uploadVideoResumable,
} from '@/lib/youtube/upload';

function extractBearerToken(req: NextRequest): string | null {
  const authHeader = req.headers.get('authorization') || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  return token.length > 0 ? token : null;
}

export async function POST(req: NextRequest) {
  const accessToken = extractBearerToken(req);
  if (!accessToken) {
    return NextResponse.json(
      {
        error: 'Missing YouTube OAuth access token. Please connect your Google account first.',
      },
      { status: 401 }
    );
  }

  try {
    const contentTypeHeader = req.headers.get('content-type') || '';

    // Mode 1: Direct multipart/form-data upload
    if (contentTypeHeader.includes('multipart/form-data')) {
      const formData = await req.formData();
      const fileEntry = formData.get('file');
      if (!(fileEntry instanceof Blob) || fileEntry.size <= 0) {
        return NextResponse.json(
          { error: 'A non-empty video file is required.' },
          { status: 400 }
        );
      }

      const title = String(formData.get('title') ?? '');
      const description = String(formData.get('description') ?? '');
      const rawTags = String(formData.get('tags') ?? '');
      const tags = rawTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const categoryId = String(formData.get('category_id') ?? '22');
      const privacyStatus = String(
        formData.get('privacy_status') ?? 'public'
      ) as YouTubePrivacyStatus;
      const publishAtRaw = formData.get('publish_at');
      const publishAt = publishAtRaw ? String(publishAtRaw) : null;
      const madeForKids =
        String(formData.get('self_declared_made_for_kids') ?? 'false').toLowerCase() === 'true';

      const buffer = new Uint8Array(await fileEntry.arrayBuffer());
      const result = await uploadVideoResumable({
        accessToken,
        fileBytes: buffer,
        contentType: fileEntry.type || 'video/mp4',
        metadata: {
          title,
          description,
          tags,
          categoryId,
          privacyStatus,
          publishAt,
          selfDeclaredMadeForKids: madeForKids,
        },
      });

      return NextResponse.json({
        success: true,
        ...result,
      });
    }

    // Mode 2: JSON initiation of a chunked resumable upload session
    const payload = (await req.json()) as {
      title?: string;
      description?: string;
      tags?: string[];
      category_id?: string;
      privacy_status?: YouTubePrivacyStatus;
      publish_at?: string | null;
      self_declared_made_for_kids?: boolean;
      content_length?: number;
      content_type?: string;
    };

    const session = await initiateResumableUploadSession({
      accessToken,
      metadata: {
        title: String(payload.title ?? ''),
        description: String(payload.description ?? ''),
        tags: Array.isArray(payload.tags) ? payload.tags : [],
        categoryId: String(payload.category_id ?? '22'),
        privacyStatus: payload.privacy_status ?? 'public',
        publishAt: payload.publish_at ?? null,
        selfDeclaredMadeForKids: Boolean(payload.self_declared_made_for_kids),
      },
      contentLength: Number(payload.content_length ?? 0),
      contentType: String(payload.content_type || 'video/mp4'),
    });

    return NextResponse.json({
      success: true,
      upload_session_url: session.uploadSessionUrl,
      effective_privacy: session.effectivePrivacy,
      publish_at: session.publishAt,
      chunk_size_bytes: DEFAULT_CHUNK_SIZE_BYTES,
    });
  } catch (err) {
    if (err instanceof YouTubeValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if (err instanceof YouTubeApiError) {
      const status = err.status === 401 || err.status === 403 ? err.status : 502;
      return NextResponse.json({ error: err.message }, { status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected upload error' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  const uploadSessionUrl = req.headers.get('x-youtube-upload-url') || '';
  if (!isAllowedYouTubeUploadUrl(uploadSessionUrl)) {
    return NextResponse.json(
      { error: 'Invalid or missing X-YouTube-Upload-Url header.' },
      { status: 400 }
    );
  }

  const contentRange = req.headers.get('content-range') || '';
  const rangeMatch = contentRange.match(/^bytes\s+(\d+)-(\d+)\/(\d+)$/i);
  if (!rangeMatch) {
    return NextResponse.json(
      { error: 'Invalid or missing Content-Range header (expected bytes start-end/total).' },
      { status: 400 }
    );
  }

  const startByte = Number(rangeMatch[1]);
  const endByte = Number(rangeMatch[2]);
  const totalBytes = Number(rangeMatch[3]);
  if (
    !Number.isFinite(startByte) ||
    !Number.isFinite(endByte) ||
    !Number.isFinite(totalBytes) ||
    startByte > endByte ||
    endByte >= totalBytes
  ) {
    return NextResponse.json({ error: 'Malformed byte range.' }, { status: 400 });
  }

  try {
    const chunkBuffer = await req.arrayBuffer();
    if (chunkBuffer.byteLength !== endByte - startByte + 1) {
      return NextResponse.json(
        { error: 'Chunk byte length does not match Content-Range header.' },
        { status: 400 }
      );
    }

    const contentType = req.headers.get('content-type') || 'application/octet-stream';
    const step = await uploadChunkWithBackoff({
      uploadSessionUrl,
      chunk: chunkBuffer,
      startByte,
      endByte,
      totalBytes,
      contentType,
    });

    if (!step.completed) {
      return NextResponse.json({
        success: true,
        completed: false,
        uploaded_through: step.uploadedThrough,
      });
    }

    return NextResponse.json({
      success: true,
      completed: true,
      ...step.result,
    });
  } catch (err) {
    if (err instanceof YouTubeValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if (err instanceof YouTubeApiError) {
      const status = err.status === 401 || err.status === 403 ? err.status : 502;
      return NextResponse.json({ error: err.message }, { status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected chunk upload error' },
      { status: 500 }
    );
  }
}
