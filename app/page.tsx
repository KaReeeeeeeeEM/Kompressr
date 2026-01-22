'use client';

import { useEffect, useState } from 'react';

const MB = 1024 * 1024;
const TARGET_MB_DEFAULT = 100;

function formatBytes(bytes?: number | null) {
  if (bytes == null) return '-';
  return `${(bytes / MB).toFixed(2)} MB`;
}

type VideoDoc = {
  videoId: string;
  status: 'UPLOADED' | 'PROCESSING' | 'READY' | 'FAILED' | string;
  originalBytes?: number;
  compressedBytes?: number;
  targetMb?: number;
  error?: string;
};

function uploadWithProgress(file: File, onProgress: (pct: number) => void) {
  return new Promise<{ videoId: string }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const form = new FormData();
    form.append('video', file);

    xhr.open('POST', '/api/videos/upload');

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      const pct = Math.round((event.loaded / event.total) * 100);
      onProgress(pct);
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data);
        } else {
          reject(new Error(data?.error || 'Upload failed'));
        }
      } catch (err) {
        reject(err instanceof Error ? err : new Error('Upload failed'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during upload'));
    xhr.send(form);
  });
}

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [targetMb] = useState<number>(TARGET_MB_DEFAULT);
  const [uploadPct, setUploadPct] = useState(0);
  const [busy, setBusy] = useState(false);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [doc, setDoc] = useState<VideoDoc | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function startUpload() {
    if (!file) return;
    setBusy(true);
    setUploadPct(0);
    setDoc(null);
    setVideoId(null);
    setError(null);

    try {
      const res = await uploadWithProgress(file, setUploadPct);
      setVideoId(res.videoId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!videoId) return;

    let alive = true;
    const poll = async () => {
      try {
        const response = await fetch(`/api/videos/${videoId}`, { cache: 'no-store' });
        if (!response.ok) throw new Error('Failed to fetch status');
        const data = (await response.json()) as VideoDoc;
        if (!alive) return;
        setDoc(data);
        if (data.status === 'READY' || data.status === 'FAILED') return;
        setTimeout(poll, 2500);
      } catch (err) {
        if (!alive) return;
        setError(err instanceof Error ? err.message : 'Status check failed');
        setTimeout(poll, 5000);
      }
    };

    poll();
    return () => {
      alive = false;
    };
  }, [videoId]);

  return (
    <div className="min-h-screen bg-neutral-50 py-12 flex items-center justify-center">
      <div className="mx-auto xl:min-w-7xl rounded-3xl bg-white py-10 px-5 md:p-10 shadow-sm">
        <h1 className="text-4xl font-semibold text-sky-700">Kompressr</h1>
        <p className="mt-2 text-neutral-600">
          Upload large videos and let the background worker compress them down to your target cap.
        </p>

        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          <div className='min-h-[300px] lg:min-h-[500px] flex flex-col justify-between'>
            <div>
              <label className="block text-sm font-medium text-neutral-600">Select video</label>
              <input
                className="mt-2 w-full rounded-lg border border-neutral-200 p-3"
                type="file"
                accept="video/*"
                disabled={busy}
                onChange={(event) => setFile(event.target.files?.[0] || null)}
              />

              <div className="mt-6 flex items-center justify-between text-neutral-500">
                <span>Original size</span>
                <span className="text-lg font-semibold text-neutral-800">{file ? formatBytes(file.size) : '-'}</span>
              </div>

              <div className="mt-4 flex items-center justify-between text-neutral-500">
                <span>Target cap</span>
                <span className="text-lg font-semibold text-neutral-800">{targetMb} MB</span>
              </div>
            </div>

            <button
              className="mt-8 w-full rounded-xl bg-sky-700 px-4 py-3 text-white transition hover:bg-sky-800 disabled:cursor-not-allowed disabled:bg-sky-100"
              disabled={!file || busy}
              onClick={startUpload}
            >
              {busy ? 'Uploading…' : 'Upload & Compress'}
            </button>

            {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

            {busy && (
              <div className="mt-6">
                <div className="text-sm text-neutral-500">Upload progress</div>
                <div className="mt-2 h-3 w-full rounded-full bg-neutral-200">
                  <div className="h-3 rounded-full bg-neutral-800" style={{ width: `${uploadPct}%` }} />
                </div>
                <div className="mt-1 text-sm text-neutral-600">{uploadPct}%</div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-neutral-200 p-6">
            {!doc && <p className="text-neutral-500">Status will appear here after an upload.</p>}
            {doc && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-neutral-500">Status</span>
                  <span className="text-xl font-bold text-sky-700">{doc.status}</span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-sm">
                  <div className="rounded-xl bg-neutral-50 p-4">
                    <p className="text-neutral-500">Original</p>
                    <p className="text-lg font-semibold text-neutral-800">{formatBytes(doc.originalBytes)}</p>
                  </div>
                  <div className="rounded-xl bg-neutral-50 p-4">
                    <p className="text-neutral-500">Compressed</p>
                    <p className="text-lg font-semibold text-emerald-600">{formatBytes(doc.compressedBytes)}</p>
                  </div>
                </div>

                {doc.error && <p className="text-sm text-red-600">{doc.error}</p>}

                {doc.status === 'READY' && (
                  <div className="space-y-4">
                    <video
                      className="aspect-video w-full rounded-2xl border border-neutral-200"
                      controls
                    >
                      <source src={`/api/videos/${doc.videoId}/play`} type="video/mp4" />
                    </video>

                    <a
                      className="flex w-full items-center justify-center rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-700"
                      href={`/api/videos/${doc.videoId}/download`}
                    >
                      Download compressed MP4
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
