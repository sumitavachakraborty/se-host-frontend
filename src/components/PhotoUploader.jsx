import { useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { uploadImage, ApiError } from '../lib/api.js';

/**
 * Listing photos.
 *
 * Replaces a row of "paste a URL" text inputs that were prefilled with an
 * Unsplash placeholder. Hosts do not have image URLs — they have photos on a
 * phone — and a listing built from hotlinked stock images breaks the moment
 * the other site moves them.
 *
 * Files go straight to R2 on a presigned PUT, and the resulting public URLs
 * are what the listing stores. Each file is reported individually so one bad
 * image does not discard the rest of a multi-file selection.
 */
export default function PhotoUploader({ photos, onChange, max = 12 }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState([]);

  const remaining = max - photos.length;

  async function handleFiles(e) {
    const files = [...(e.target.files || [])];
    e.target.value = ''; // allow re-picking the same file after a failure
    if (files.length === 0) return;

    const batch = files.slice(0, Math.max(0, remaining));
    const skipped = files.length - batch.length;

    setBusy(true);
    setErrors(skipped > 0 ? [`Only ${max} photos per listing — ${skipped} not added.`] : []);

    const added = [];
    const failed = [];
    // Sequential rather than parallel: a host on a phone uploading eight
    // photos at once on a weak connection gets stalls and timeouts.
    for (const file of batch) {
      try {
        added.push(await uploadImage(file, 'property'));
      } catch (err) {
        failed.push(err instanceof ApiError ? err.message : `${file.name} could not be uploaded.`);
      }
    }

    if (added.length) onChange([...photos, ...added]);
    if (failed.length) setErrors((prev) => [...prev, ...failed]);
    setBusy(false);
  }

  const move = (from, to) => {
    if (to < 0 || to >= photos.length) return;
    const next = [...photos];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  return (
    <div className="form-field">
      <label>Photos</label>

      {photos.length > 0 && (
        <ul className="pu-grid">
          {photos.map((url, i) => (
            <li key={url} className="pu-item">
              <img src={url} alt="" loading="lazy" />
              {i === 0 && <span className="pu-cover">Cover</span>}

              <div className="pu-item-actions">
                <button
                  type="button"
                  onClick={() => move(i, i - 1)}
                  disabled={i === 0}
                  aria-label="Move photo earlier"
                >
                  <Icon.ChevronLeft size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => move(i, i + 1)}
                  disabled={i === photos.length - 1}
                  aria-label="Move photo later"
                >
                  <Icon.ChevronRight size={13} />
                </button>
                <button
                  type="button"
                  className="pu-remove"
                  onClick={() => onChange(photos.filter((_, n) => n !== i))}
                  aria-label="Remove photo"
                >
                  <Icon.X size={13} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple
        onChange={handleFiles}
        hidden
      />

      <button
        type="button"
        className="pill-outline pu-add"
        onClick={() => inputRef.current?.click()}
        disabled={busy || remaining <= 0}
      >
        <Icon.Upload size={14} />
        {busy ? 'Uploading…' : photos.length ? 'Add more photos' : 'Upload photos'}
      </button>

      <p className="pu-hint">
        {remaining > 0
          ? `JPEG, PNG, WebP or AVIF, up to 10 MB each. ${remaining} more allowed. The first photo is the cover.`
          : `That's the maximum of ${max} photos.`}
      </p>

      {errors.length > 0 && (
        <ul className="pu-errors" role="alert">
          {errors.map((msg) => <li key={msg}>{msg}</li>)}
        </ul>
      )}
    </div>
  );
}
