// src/lib/supabaseStorage.ts
// Handles file uploads directly from the browser to Supabase Storage
// using the anon/service key. No server needed for file I/O.

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
const BUCKET = 'submissions'; // Supabase Storage bucket name

export interface UploadResult {
  id: string;
  file_name: string;
  file_path: string;   // public URL
  file_size: number;
  file_type: string;
  storage_path: string; // path inside bucket (for deletion)
}

/**
 * Upload a file to Supabase Storage and return metadata.
 * The file becomes publicly accessible via the returned file_path URL.
 */
export async function uploadToStorage(file: File, submissionId?: string): Promise<UploadResult> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error('Supabase environment variables are not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }

  const folder = submissionId ? `submissions/${submissionId}` : 'temp';
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${file.name}`;
  const storagePath = `${folder}/${uniqueName}`;

  const uploadUrl = `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${storagePath}`;

  const res = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      'apikey': SUPABASE_ANON_KEY,
      'Content-Type': file.type || 'application/octet-stream',
      'x-upsert': 'true',
    },
    body: file,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Upload failed: ${res.status} ${res.statusText}`);
  }

  const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${storagePath}`;

  return {
    id: `fil_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    file_name: file.name,
    file_path: publicUrl,
    file_size: file.size,
    file_type: file.type,
    storage_path: storagePath,
  };
}

/**
 * Delete a file from Supabase Storage by its storage path.
 */
export async function deleteFromStorage(storagePath: string): Promise<void> {
  if (!storagePath) return;
  const deleteUrl = `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${storagePath}`;
  await fetch(deleteUrl, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      'apikey': SUPABASE_ANON_KEY,
    },
  });
  // Silently ignore delete errors (file may already be gone)
}

/**
 * Get the public URL for a file already in storage.
 */
export function getPublicUrl(storagePath: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${storagePath}`;
}
