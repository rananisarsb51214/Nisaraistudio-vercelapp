'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  FileVideo,
  Globe,
  Loader2,
  Lock,
  RefreshCw,
  ShieldAlert,
  Tag,
  UploadCloud,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import {
  DEFAULT_CHUNK_SIZE_BYTES,
  YouTubePrivacyStatus,
  YouTubeUploadResult,
} from '@/lib/youtube/upload';

const YOUTUBE_CATEGORIES = [
  { id: '22', label: 'People & Blogs (22)' },
  { id: '28', label: 'Science & Technology (28)' },
  { id: '27', label: 'Education (27)' },
  { id: '24', label: 'Entertainment (24)' },
  { id: '26', label: 'Howto & Style (26)' },
  { id: '20', label: 'Gaming (20)' },
  { id: '10', label: 'Music (10)' },
  { id: '1', label: 'Film & Animation (1)' },
];

export function VibeYouTubeUploader() {
  const { user, youtubeAccessToken, connectYouTubeUpload, clearYouTubeAccessToken } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tagsInput, setTagsInput] = useState('nisar ai studio, ai automation');
  const [categoryId, setCategoryId] = useState('28');
  const [privacyStatus, setPrivacyStatus] = useState<YouTubePrivacyStatus>('public');
  const [publishAtLocal, setPublishAtLocal] = useState('');
  const [madeForKids, setMadeForKids] = useState(false);

  const [authLoading, setAuthLoading] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [uploadResult, setUploadResult] = useState<YouTubeUploadResult | null>(null);

  const parsedTags = useMemo(
    () =>
      tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    [tagsInput]
  );

  const scheduledUtcIso = useMemo(() => {
    if (!publishAtLocal.trim()) return null;
    const d = new Date(publishAtLocal);
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
  }, [publishAtLocal]);

  const effectivePrivacy: YouTubePrivacyStatus = scheduledUtcIso ? 'private' : privacyStatus;

  const totalChunks = useMemo(() => {
    if (!selectedFile) return 0;
    return Math.max(1, Math.ceil(selectedFile.size / DEFAULT_CHUNK_SIZE_BYTES));
  }, [selectedFile]);

  const handleFilePicked = (file: File | null) => {
    setErrorMessage(null);
    setUploadResult(null);
    setProgressPct(0);
    setSelectedFile(file);
    if (file && !title.trim()) {
      const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      setTitle(cleanName.slice(0, 100));
    }
  };

  const handleConnectYouTube = async () => {
    setAuthLoading(true);
    setErrorMessage(null);
    try {
      await connectYouTubeUpload();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to complete Google sign-in for YouTube.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const validateBeforeConfirm = () => {
    setErrorMessage(null);
    if (!youtubeAccessToken) {
      setErrorMessage('Please sign in with Google to authorize YouTube video uploads first.');
      return;
    }
    if (!selectedFile || selectedFile.size <= 0) {
      setErrorMessage('Select a non-empty video file to upload.');
      return;
    }
    if (!title.trim()) {
      setErrorMessage('Enter a video title (up to 100 characters).');
      return;
    }
    if (publishAtLocal.trim()) {
      if (!scheduledUtcIso) {
        setErrorMessage('Enter a valid scheduled publish date and time.');
        return;
      }
      if (new Date(scheduledUtcIso).getTime() <= Date.now()) {
        setErrorMessage('Scheduled publish time must be in the future.');
        return;
      }
    }
    setShowConfirmModal(true);
  };

  const executeResumableUpload = async () => {
    setShowConfirmModal(false);
    if (!selectedFile || !youtubeAccessToken) return;

    setUploading(true);
    setErrorMessage(null);
    setUploadResult(null);
    setProgressPct(2);
    setStatusMessage('Initiating YouTube resumable upload session...');

    try {
      const initRes = await fetch('/api/youtube/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${youtubeAccessToken}`,
        },
        body: JSON.stringify({
          title: title.trim().slice(0, 100),
          description,
          tags: parsedTags,
          category_id: categoryId,
          privacy_status: privacyStatus,
          publish_at: scheduledUtcIso,
          self_declared_made_for_kids: madeForKids,
          content_length: selectedFile.size,
          content_type: selectedFile.type || 'video/mp4',
        }),
      });

      const initData = await initRes.json();
      if (!initRes.ok || !initData.upload_session_url) {
        if (initRes.status === 401) {
          clearYouTubeAccessToken();
        }
        throw new Error(initData.error || 'Failed to initiate YouTube upload session.');
      }

      const sessionUrl: string = initData.upload_session_url;
      const chunkSize: number = initData.chunk_size_bytes || DEFAULT_CHUNK_SIZE_BYTES;
      const totalBytes = selectedFile.size;
      const contentType = selectedFile.type || 'video/mp4';

      let offset = 0;
      let chunkNumber = 0;
      let finalResult: YouTubeUploadResult | null = null;

      while (offset < totalBytes) {
        chunkNumber += 1;
        const end = Math.min(offset + chunkSize, totalBytes) - 1;
        const chunkBlob = selectedFile.slice(offset, end + 1);
        const chunkBuffer = await chunkBlob.arrayBuffer();

        setStatusMessage(
          `Uploading chunk ${chunkNumber} of ${totalChunks} (${Math.round(
            ((end + 1) / totalBytes) * 100
          )}%)...`
        );

        const putRes = await fetch('/api/youtube/upload', {
          method: 'PUT',
          headers: {
            'Content-Type': contentType,
            'Content-Range': `bytes ${offset}-${end}/${totalBytes}`,
            'X-YouTube-Upload-Url': sessionUrl,
          },
          body: chunkBuffer,
        });

        const putData = await putRes.json();
        if (!putRes.ok) {
          throw new Error(putData.error || `Chunk ${chunkNumber} failed to upload.`);
        }

        const pct = Math.min(99, Math.round(((end + 1) / totalBytes) * 100));
        setProgressPct(pct);

        if (putData.completed) {
          finalResult = {
            video_id: putData.video_id ?? null,
            privacy_status: putData.privacy_status ?? initData.effective_privacy ?? null,
            publish_at: putData.publish_at ?? initData.publish_at ?? null,
          };
          break;
        }

        const nextOffset =
          typeof putData.uploaded_through === 'number' ? putData.uploaded_through + 1 : end + 1;
        offset = nextOffset;
      }

      if (!finalResult) {
        throw new Error('Upload completed without a video confirmation from YouTube.');
      }

      setProgressPct(100);
      setStatusMessage('Upload complete and confirmed by YouTube Data API v3.');
      setUploadResult(finalResult);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'YouTube upload failed.');
      setStatusMessage(null);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 bg-white dark:bg-[#12141c] black:bg-[#0a0a0a] border border-slate-300 dark:border-slate-800/80 black:border-neutral-800 rounded-2xl shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center space-x-2 text-rose-600 dark:text-rose-400 text-xs font-mono font-bold">
            <Video className="w-4 h-4" />
            <span>YouTube Data API v3 &bull; 5 MiB Resumable Uploader</span>
          </div>
          <h2 className="text-xl font-black text-slate-950 dark:text-white">
            YouTube Video Upload &amp; Scheduled Publisher
          </h2>
          <p className="text-xs text-slate-700 dark:text-slate-400 max-w-2xl leading-relaxed">
            Chunked resumable video uploads with exponential backoff retries, automatic private
            locking for future UTC scheduled releases, and direct Google account authorization.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {youtubeAccessToken ? (
            <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800/80">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <div className="text-xs">
                <div className="font-bold text-emerald-900 dark:text-emerald-300">
                  YouTube Authorized
                </div>
                <div className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400/90">
                  {user?.email || 'In-memory session'}
                </div>
              </div>
              <button
                type="button"
                onClick={handleConnectYouTube}
                disabled={authLoading || uploading}
                title="Switch Google Account"
                className="p-1.5 rounded-lg hover:bg-emerald-200/70 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${authLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleConnectYouTube}
              disabled={authLoading}
              className="flex items-center space-x-2.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 shadow-md font-semibold text-xs transition cursor-pointer disabled:opacity-60"
            >
              {authLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              ) : (
                <Globe className="w-4 h-4 text-blue-600" />
              )}
              <span>Sign in with Google</span>
            </button>
          )}
        </div>
      </div>

      {/* Error / Status Alerts */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200 text-xs font-mono flex items-start space-x-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
          <span>{errorMessage}</span>
        </div>
      )}

      {uploadResult && (
        <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-300 dark:border-emerald-800/80 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center space-x-2 text-emerald-900 dark:text-emerald-300 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>Video Uploaded Successfully</span>
            </div>
            {uploadResult.video_id && (
              <a
                href={`https://youtu.be/${encodeURIComponent(uploadResult.video_id)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition"
              >
                <span>Open on YouTube</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
            <div className="p-3 rounded-xl bg-white/80 dark:bg-[#0B0F19] black:bg-black border border-emerald-200 dark:border-emerald-900/60">
              <div className="text-[10px] text-slate-500 uppercase">Video ID</div>
              <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                {uploadResult.video_id || '—'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white/80 dark:bg-[#0B0F19] black:bg-black border border-emerald-200 dark:border-emerald-900/60">
              <div className="text-[10px] text-slate-500 uppercase">Privacy Status</div>
              <div className="font-bold text-slate-900 dark:text-white mt-0.5 uppercase">
                {uploadResult.privacy_status || effectivePrivacy}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white/80 dark:bg-[#0B0F19] black:bg-black border border-emerald-200 dark:border-emerald-900/60">
              <div className="text-[10px] text-slate-500 uppercase">Publish At (UTC)</div>
              <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                {uploadResult.publish_at || 'Immediate'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Upload & Metadata Form */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left: Video File Dropzone & Progress */}
        <div className="lg:col-span-2 p-6 bg-white dark:bg-[#12141c] black:bg-[#0a0a0a] border border-slate-300 dark:border-slate-800/80 black:border-neutral-800 rounded-2xl shadow-lg space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-950 dark:text-white flex items-center space-x-2">
              <FileVideo className="w-4 h-4 text-cyan-500" />
              <span>Video Source File</span>
            </h3>
            {selectedFile && !uploading && (
              <button
                type="button"
                onClick={() => handleFilePicked(null)}
                className="text-xs font-mono text-rose-600 dark:text-rose-400 hover:underline"
              >
                Clear
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="video/*,.mp4,.mov,.webm,.mkv"
            className="hidden"
            onChange={(e) => handleFilePicked(e.target.files?.[0] ?? null)}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (!uploading) {
                handleFilePicked(e.dataTransfer.files?.[0] ?? null);
              }
            }}
            className="w-full p-8 border-2 border-dashed border-slate-300 dark:border-slate-700 black:border-neutral-700 hover:border-cyan-500 dark:hover:border-cyan-500 rounded-2xl bg-slate-50 dark:bg-[#0B0F19] black:bg-black transition flex flex-col items-center justify-center text-center space-y-3 cursor-pointer disabled:opacity-50"
          >
            <div className="w-12 h-12 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
              <UploadCloud className="w-6 h-6" />
            </div>
            {selectedFile ? (
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-950 dark:text-white break-all">
                  {selectedFile.name}
                </p>
                <p className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB &bull; {totalChunks} chunk
                  {totalChunks > 1 ? 's' : ''} (5 MiB max/chunk)
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-200">
                  Drop video file here or click to browse
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  MP4, MOV, WebM, MKV &bull; Automatic 5 MiB chunked upload
                </p>
              </div>
            )}
          </button>

          {/* Upload Progress */}
          {(uploading || statusMessage) && (
            <div className="p-4 rounded-xl bg-slate-100 dark:bg-[#0B0F19] black:bg-black border border-slate-300 dark:border-slate-800 black:border-neutral-800 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-700 dark:text-slate-300 truncate pr-2">
                  {statusMessage}
                </span>
                <span className="font-bold text-cyan-600 dark:text-cyan-400 shrink-0">
                  {progressPct}%
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 to-emerald-500 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Reliability Notes */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0F19] black:bg-black border border-slate-200 dark:border-slate-800/80 black:border-neutral-800 space-y-2 text-[11px] text-slate-700 dark:text-slate-400 font-mono">
            <div className="font-bold text-slate-900 dark:text-slate-200">
              Resumable Pipeline Safeguards
            </div>
            <div>&bull; Exponential backoff (up to 6 retries) on HTTP 500/502/503/504</div>
            <div>&bull; Scheduled UTC publishAt enforces private pre-release state</div>
            <div>&bull; Access token stays in browser memory only</div>
          </div>
        </div>

        {/* Right: Metadata & Scheduling */}
        <div className="lg:col-span-3 p-6 bg-white dark:bg-[#12141c] black:bg-[#0a0a0a] border border-slate-300 dark:border-slate-800/80 black:border-neutral-800 rounded-2xl shadow-lg space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-900 dark:text-slate-200">
                Video Title *
              </label>
              <span className="text-[10px] font-mono text-slate-500">{title.length}/100</span>
            </div>
            <input
              type="text"
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Build Smarter with NISAR AI Studio"
              disabled={uploading}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B0F19] black:bg-black border border-slate-300 dark:border-slate-800 black:border-neutral-800 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-900 dark:text-slate-200">
              Description
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your video, chapters, and links..."
              disabled={uploading}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B0F19] black:bg-black border border-slate-300 dark:border-slate-800 black:border-neutral-800 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-cyan-500 resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-900 dark:text-slate-200 flex items-center space-x-1.5">
                <Tag className="w-3.5 h-3.5 text-indigo-500" />
                <span>Tags (comma-separated)</span>
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="ai, automation, nextjs"
                disabled={uploading}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B0F19] black:bg-black border border-slate-300 dark:border-slate-800 black:border-neutral-800 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-900 dark:text-slate-200">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                disabled={uploading}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B0F19] black:bg-black border border-slate-300 dark:border-slate-800 black:border-neutral-800 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-cyan-500"
              >
                {YOUTUBE_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-900 dark:text-slate-200 flex items-center space-x-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-500" />
                <span>Privacy Status</span>
              </label>
              <select
                value={effectivePrivacy}
                onChange={(e) => setPrivacyStatus(e.target.value as YouTubePrivacyStatus)}
                disabled={uploading || Boolean(scheduledUtcIso)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B0F19] black:bg-black border border-slate-300 dark:border-slate-800 black:border-neutral-800 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-cyan-500 disabled:opacity-65"
              >
                <option value="public">Public</option>
                <option value="unlisted">Unlisted</option>
                <option value="private">Private</option>
              </select>
              {scheduledUtcIso && (
                <p className="text-[10px] font-mono text-amber-700 dark:text-amber-400">
                  Locked to Private until scheduled release.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-900 dark:text-slate-200 flex items-center space-x-1.5">
                <CalendarClock className="w-3.5 h-3.5 text-violet-500" />
                <span>Schedule Publish (Optional)</span>
              </label>
              <input
                type="datetime-local"
                value={publishAtLocal}
                onChange={(e) => setPublishAtLocal(e.target.value)}
                disabled={uploading}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B0F19] black:bg-black border border-slate-300 dark:border-slate-800 black:border-neutral-800 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-cyan-500"
              />
              {scheduledUtcIso && (
                <p className="text-[10px] font-mono text-slate-600 dark:text-slate-400">
                  UTC: {scheduledUtcIso}
                </p>
              )}
            </div>
          </div>

          <label className="flex items-center space-x-2.5 pt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={madeForKids}
              onChange={(e) => setMadeForKids(e.target.checked)}
              disabled={uploading}
              className="rounded border-slate-400 text-cyan-600 focus:ring-cyan-500"
            />
            <span className="text-xs text-slate-800 dark:text-slate-300">
              Self-declared &ldquo;Made for Kids&rdquo; (COPPA compliance)
            </span>
          </label>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 black:border-neutral-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={validateBeforeConfirm}
              disabled={uploading}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-xs shadow-lg flex items-center space-x-2 transition cursor-pointer disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <UploadCloud className="w-4 h-4" />
              )}
              <span>{uploading ? 'Uploading Video...' : 'Review & Upload to YouTube'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mandatory Confirmation Dialog */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#12141c] black:bg-[#0a0a0a] border border-slate-300 dark:border-slate-700 black:border-neutral-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-2.5 text-amber-600 dark:text-amber-400">
                <ShieldAlert className="w-5 h-5" />
                <h3 className="text-base font-black text-slate-950 dark:text-white">
                  Confirm YouTube Upload
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="p-1 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              This action will upload and publish a new video to your connected YouTube channel.
              Please review the settings below before proceeding:
            </p>

            <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-[#0B0F19] black:bg-black border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs font-mono">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Title:</span>
                <span className="font-bold text-slate-950 dark:text-white text-right truncate">
                  {title.trim().slice(0, 100)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">File:</span>
                <span className="text-slate-800 dark:text-slate-300 truncate">
                  {selectedFile?.name} (
                  {selectedFile ? (selectedFile.size / (1024 * 1024)).toFixed(2) : '0'} MB)
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Visibility:</span>
                <span className="font-bold uppercase text-cyan-700 dark:text-cyan-400">
                  {effectivePrivacy}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Schedule (UTC):</span>
                <span className="text-slate-800 dark:text-slate-300">
                  {scheduledUtcIso || 'Immediate'}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-200 text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeResumableUpload}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-md transition cursor-pointer"
              >
                Confirm &amp; Upload
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
