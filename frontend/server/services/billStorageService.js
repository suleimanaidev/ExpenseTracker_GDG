import crypto from 'node:crypto';
import path from 'node:path';
import { Readable } from 'node:stream';
import { getSupabase } from '../config/db.js';

/**
 * Bill attachment storage backed by Supabase Storage (private bucket).
 *
 * Attachments are never published. `storageKey` is a private object path inside
 * the `bill-attachments` bucket, and the only way to read bytes is through
 * `GET /api/bills/:id/file`, which resolves ownership first.
 */

export const BILL_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'bill-attachments';

const getStorageBucket = () => {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Supabase client is not configured');
  return supabase.storage.from(BILL_BUCKET);
};

export const resetStorage = () => {
  // No-op: Supabase client is resolved dynamically via getSupabase()
};

const isCloudinaryConfigured = () =>
  Boolean(process.env.CLOUDINARY_URL) &&
  (process.env.BILL_STORAGE || '').toLowerCase() === 'cloudinary';

let cloudinaryClient = null;
const getCloudinary = async () => {
  if (!cloudinaryClient) {
    const { v2 } = await import('cloudinary');
    v2.config({ secure: true });
    cloudinaryClient = v2;
  }
  return cloudinaryClient;
};

/**
 * Reduces an attacker-controlled filename to something safe to store.
 * Drops any directory component, control characters, and shell metacharacters.
 */
export const sanitizeFilename = (name, fallback = 'bill') => {
  const base = path.basename(String(name || '').replace(/\\/g, '/'));
  const cleaned = base
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x1f\x7f]/g, '')
    .replace(/[^A-Za-z0-9._\- ]+/g, '_')
    .replace(/^\.+/, '')
    .trim();

  const safe = cleaned.slice(0, 100);
  return safe || fallback;
};

/**
 * Stores an attachment and returns the metadata to persist on the Bill.
 */
export const storeBillFile = async ({ buffer, mimeType, originalName, userId }) => {
  const safeName = sanitizeFilename(originalName);
  const size = buffer.length;

  if (isCloudinaryConfigured()) {
    const cloudinary = await getCloudinary();
    const asset = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `ledger-bills/${userId}`,
          resource_type: 'auto',
          type: 'authenticated',
          public_id: safeName,
          overwrite: false,
        },
        (err, result) => (err ? reject(err) : resolve(result))
      );
      stream.end(buffer);
    });

    return {
      storageKey: `cloudinary:${asset.asset_id}`,
      mimeType,
      size: asset.bytes || size,
      originalName: safeName,
    };
  }

  const objectPath = `${userId}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}-${safeName}`;
  const bucket = getStorageBucket();

  const { error } = await bucket.upload(objectPath, buffer, {
    contentType: mimeType,
    upsert: false,
  });

  if (error) {
    throw new Error(`Failed to store bill attachment: ${error.message}`);
  }

  return { storageKey: objectPath, mimeType, size, originalName: safeName };
};

/**
 * Opens a stored attachment for streaming.
 */
export const openBillFile = async (storageKey, fileMeta = {}) => {
  if (!storageKey) throw new Error('Attachment not found');

  if (String(storageKey).startsWith('cloudinary:')) {
    const cloudinary = await getCloudinary();
    const assetId = String(storageKey).slice('cloudinary:'.length);
    const result = await cloudinary.api.resource(assetId, { type: 'authenticated' });
    const buffer = Buffer.from(
      await cloudinary.utils.download_private_url(`${assetId}`, {
        resource_type: result.resource_type,
        type: 'authenticated',
      })
    );
    return {
      stream: Readable.from(buffer),
      mimeType: result.format === 'jpg' ? 'image/jpeg' : `image/${result.format}`,
      size: buffer.length,
      filename: result.original_filename || 'bill',
    };
  }

  const bucket = getStorageBucket();
  const { data, error } = await bucket.download(storageKey);
  if (error || !data) {
    throw new Error('Attachment not found');
  }

  const arrayBuffer = await data.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  return {
    stream: Readable.from(buffer),
    mimeType: fileMeta.mimeType || data.type || 'application/octet-stream',
    size: fileMeta.size || buffer.length,
    filename: fileMeta.originalName || path.basename(storageKey) || 'bill',
  };
};

/**
 * Removes a stored attachment. Missing files are not an error.
 */
export const deleteBillFile = async (storageKey) => {
  if (!storageKey) return;

  try {
    if (String(storageKey).startsWith('cloudinary:')) {
      const cloudinary = await getCloudinary();
      await cloudinary.uploader.destroy(String(storageKey).slice('cloudinary:'.length), {
        type: 'authenticated',
        resource_type: 'auto',
      });
      return;
    }

    const bucket = getStorageBucket();
    await bucket.remove([storageKey]);
  } catch (err) {
    console.warn('Failed to delete bill attachment:', err.message);
  }
};
