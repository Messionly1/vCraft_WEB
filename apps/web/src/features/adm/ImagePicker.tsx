import { useEffect, useState } from 'react';
import { imageTypes, labels, type ImageField } from './validation';

function Preview({ file }: { file: File }) {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <img src={src} alt={file.name} className="h-24 w-full rounded-md object-cover" />;
}

export function ImagePicker({
  field,
  files,
  error,
  onChange,
}: {
  field: ImageField;
  files: File[];
  error?: string;
  onChange: (files: File[]) => void;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={field} className="block font-semibold">
        {labels[field]}
      </label>
      <p className="text-sm text-ink-muted" id={field + '-hint'}>
        {field === 'workshopImages' ? 'Chọn từ 1 đến 5 ảnh.' : 'Có thể chọn tối đa 5 ảnh.'} JPG, PNG
        hoặc WebP, tối đa 10 MB mỗi ảnh.
      </p>
      <input
        id={field}
        type="file"
        accept={imageTypes.join(',')}
        multiple
        aria-invalid={!!error}
        aria-describedby={field + '-hint' + (error ? ' ' + field + '-error' : '')}
        className="peer sr-only"
        onChange={(e) => {
          const added = Array.from(e.currentTarget.files ?? []);
          if (added.length) onChange([...files, ...added]);
          e.currentTarget.value = '';
        }}
      />
      <label
        htmlFor={field}
        className="inline-flex min-h-touch cursor-pointer items-center rounded-md bg-paper-dark px-3 py-2 text-sm font-medium peer-focus-visible:outline"
      >
        Chọn ảnh
      </label>
      {error && (
        <p id={field + '-error'} className="text-sm text-accent" role="alert">
          {error}
        </p>
      )}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {files.map((file, index) => (
          <li key={index} className="min-w-0">
            {imageTypes.includes(file.type) && file.size <= 10 * 1024 * 1024 && (
              <Preview file={file} />
            )}
            <p className="break-all text-sm">{file.name}</p>
            <button
              type="button"
              className="text-sm text-accent underline"
              aria-label={`Xóa ảnh ${index + 1}: ${file.name}`}
              onClick={() => onChange(files.filter((_, i) => i !== index))}
            >
              Xóa ảnh
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
