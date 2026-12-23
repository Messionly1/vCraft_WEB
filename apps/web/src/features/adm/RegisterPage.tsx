import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from '../../shared/api/client';
import { useAuth } from '../../shared/auth/AuthProvider';
import { registerArtisan } from './api';
import { ProfileTextInput } from './ProfileTextInput';
import { ImagePicker } from './ImagePicker';
import { errorMessage, heading, Page, panel, primary, secondary } from './ui';
import {
  firstErrorStep,
  mapServerFields,
  matchesImageHeader,
  stepFields,
  validateImages,
  validateText,
  type FieldErrors,
  type ImageField,
  type TextField,
} from './validation';

const titles = ['Tài khoản', 'Hồ sơ', 'Ảnh'];

export default function RegisterPage() {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Record<TextField, string>>({
    email: '',
    password: '',
    ownerName: '',
    nationalId: '',
    phone: '',
    workshopAddress: '',
  });
  const [images, setImages] = useState<Record<ImageField, File[]>>({
    workshopImages: [],
    certificateImages: [],
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  function showErrors(next: FieldErrors) {
    setErrors(next);
    const first = firstErrorStep(next);
    if (first >= 0) {
      setStep(first);
      const field = stepFields[first]?.find((name) => next[name]);
      if (field) requestAnimationFrame(() => document.getElementById(field)?.focus());
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setMessage('');
    const last = step === 2;
    const checked: FieldErrors = {};
    const fields = last ? stepFields.flat() : stepFields[step === 0 ? 0 : 1];
    for (const field of fields) {
      const issue =
        field === 'workshopImages' || field === 'certificateImages'
          ? validateImages(field, images[field])
          : validateText(field, values[field]);
      if (issue) checked[field] = issue;
    }
    if (firstErrorStep(checked) >= 0) {
      showErrors(checked);
      return;
    }
    if (!last) {
      setStep(step + 1);
      return;
    }

    setBusy(true);
    try {
      const body = new FormData();
      for (const field of [...stepFields[0], ...stepFields[1]]) {
        body.append(field, field === 'password' ? values[field] : values[field].trim());
      }
      for (const field of stepFields[2]) {
        for (const file of images[field]) {
          const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
          if (!matchesImageHeader(file.type, bytes)) {
            showErrors({
              [field]: `Tệp ${file.name} không đúng định dạng. Chỉ nhận JPG, PNG, WebP.`,
            });
            return;
          }
          body.append(field, file);
        }
      }
      setSession(await registerArtisan(body));
      navigate('/xuong/ho-so', { replace: true });
    } catch (err) {
      setMessage(errorMessage(err));
      if (err instanceof ApiError) showErrors(mapServerFields(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    // A guest signing up is not in the admin area: same eyebrow as the login and buyer sign-up page.
    <Page title="Đăng ký hộ làm nghề" eyebrow="vCraft · Làng quạt Chàng Sơn">
      <div className="max-w-2xl space-y-5">
        <ol aria-label="Các bước đăng ký" className="flex gap-2">
          {titles.map((title, i) => (
            <li
              key={title}
              aria-current={i === step ? 'step' : undefined}
              className={`flex-1 border-t-4 pt-2 text-sm ${i === step ? 'border-brand font-bold text-brand-dark' : 'border-paper-dark text-ink-muted'}`}
            >
              {i + 1}. {title}
            </li>
          ))}
        </ol>
        <form noValidate onSubmit={submit} className={panel}>
          <fieldset className="min-w-0 space-y-4" disabled={busy}>
            <legend className={heading}>
              Bước {step + 1} · {titles[step]}
            </legend>
            {message && (
              <p role="alert" className="text-accent">
                {message}
              </p>
            )}
            {step === 2
              ? stepFields[2].map((field) => (
                  <ImagePicker
                    key={field}
                    field={field}
                    files={images[field]}
                    error={errors[field]}
                    onChange={(files) => {
                      setImages({ ...images, [field]: files });
                      setErrors({ ...errors, [field]: validateImages(field, files) });
                    }}
                  />
                ))
              : stepFields[step === 0 ? 0 : 1].map((field) => (
                  <ProfileTextInput
                    key={field}
                    field={field}
                    value={values[field]}
                    error={errors[field]}
                    onChange={(value) => {
                      setValues({ ...values, [field]: value });
                      setErrors({ ...errors, [field]: undefined });
                    }}
                  />
                ))}
            <div className="flex justify-end gap-3 border-t border-paper-dark pt-4">
              {step > 0 && (
                <button type="button" className={secondary} onClick={() => setStep(step - 1)}>
                  Quay lại
                </button>
              )}
              <button className={primary} type="submit">
                {busy ? 'Đang gửi…' : step === 2 ? 'Gửi hồ sơ đăng ký' : 'Tiếp tục'}
              </button>
            </div>
          </fieldset>
        </form>
      </div>
    </Page>
  );
}
