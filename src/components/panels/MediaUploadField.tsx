import React, { useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { uploadMediaFile } from '../../lib/api';

interface Props {
  mode: 'live' | 'local';
  label: string;
  value: string;
  folder: 'images' | 'videos' | 'hero';
  accept: 'image/*' | 'video/*';
  placeholder?: string;
  onUploaded: (url: string, sizeMb?: number) => void;
}

/**
 * Simple, reusable file upload input paired with a URL box.
 * Clicking "Upload File" sends real images/videos to Cloudflare R2 (/api/upload)
 * in live mode, or creates an instant local preview URL in dev/local mode.
 */
export const MediaUploadField: React.FC<Props> = ({
  mode,
  label,
  value,
  folder,
  accept,
  placeholder,
  onUploaded
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setBusy(true);
    const res = await uploadMediaFile(mode, file, folder);
    setBusy(false);
    e.target.value = '';
    if (!res.ok || !res.url) {
      setError(res.error || 'Upload failed.');
      return;
    }
    onUploaded(res.url, res.sizeMb);
  };

  return (
    <div>
      <label className="field-label">{label}</label>
      <div className="upload-row">
        <input
          className="input"
          value={value}
          placeholder={placeholder || (accept === 'video/*' ? 'Upload MP4 or paste URL...' : 'Upload photo or paste URL...')}
          onChange={(e) => onUploaded(e.target.value)}
        />
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          style={{ display: 'none' }}
          onChange={handleFile}
        />
        <button
          type="button"
          className="btn btn--outline btn--sm upload-row__btn"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          <UploadCloud size={15} />
          {busy ? 'Uploading...' : accept === 'video/*' ? 'Upload Video' : 'Upload Image'}
        </button>
      </div>
      {error && <div className="upload-error">{error}</div>}
    </div>
  );
};
