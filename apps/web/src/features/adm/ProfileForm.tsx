import { useState, type FormEvent } from 'react';
import { ApiError, type Schemas } from '../../shared/api/client';
import { ImageUploader } from '../../shared/ui/ImageUploader';
import { createArtisanByAdmin, resubmitArtisanProfile } from './api';
import { ProfileTextInput } from './ProfileTextInput';
import { errorMessage, heading, panel, primary } from './ui';
import { labels, mapServerFields, stepFields, validateText, type FieldErrors } from './validation';

type Props =
  | { profile: Schemas['ArtisanProfileSelf']; onResubmitted: () => void }
  | { onCreated: (password: string) => void };

export function ProfileForm(props: Props) {
  const profile = 'profile' in props ? props.profile : undefined;
  const [values, setValues] = useState({
    email: '',
    ownerName: profile?.ownerName ?? '',
    nationalId: '',
    phone: profile?.phone ?? '',
    workshopAddress: profile?.workshopAddress ?? '',
  });
  const mediaInputs = (images: Schemas['ImageRef'][] = []) =>
    images.map(({ id, alt }) => ({ mediaId: id, alt }));
  const [images, setImages] = useState<
    Record<(typeof stepFields)[2][number], Schemas['MediaInput'][]>
  >(() => ({
    workshopImages: mediaInputs(profile?.workshopImages),
    certificateImages: mediaInputs(profile?.certificateImages),
  }));
  const [uploadBusy, setUploadBusy] = useState({ workshopImages: false, certificateImages: false });
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState('');
  const fields = profile ? stepFields[1] : ['email' as const, ...stepFields[1]];
  const disabled = busy || uploadBusy.workshopImages || uploadBusy.certificateImages;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (disabled) return;
    const issues: FieldErrors = {};
    for (const field of fields) {
      const issue = validateText(field, values[field]);
      if (issue) issues[field] = issue;
    }
    if (!images.workshopImages.length) issues.workshopImages = 'Cần ít nhất 1 ảnh xưởng.';
    setErrors(issues);
    setMessage('');
    if (Object.keys(issues).length) return;
    const { email, ...details } = values;
    const body = { ...details, ...images };
    setBusy(true);
    try {
      if ('onCreated' in props) {
        props.onCreated((await createArtisanByAdmin({ ...body, email })).initialPassword);
      } else {
        await resubmitArtisanProfile(body);
        props.onResubmitted();
      }
    } catch (err) {
      setMessage(errorMessage(err));
      if (err instanceof ApiError) setErrors(mapServerFields(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={panel + ' max-w-2xl'} noValidate onSubmit={submit}>
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        {profile && <legend className={heading}>Nộp lại hồ sơ</legend>}
        {fields.map((field) => (
          <div key={field}>
            <ProfileTextInput
              field={field}
              value={values[field]}
              error={errors[field]}
              onChange={(value) => setValues((current) => ({ ...current, [field]: value }))}
            />
            {field === 'nationalId' && profile && (
              <p className="text-sm">
                Nhập lại đủ 12 chữ số. CCCD đã nộp: {profile.nationalIdMasked}.
              </p>
            )}
          </div>
        ))}
        {stepFields[2].map((field) => (
          <div key={field}>
            <ImageUploader
              label={labels[field]}
              context="PROFILE"
              max={5}
              value={images[field]}
              initialImages={profile?.[field]}
              onChange={(value) => setImages((current) => ({ ...current, [field]: value }))}
              onStateChange={({ uploading, failed }) =>
                setUploadBusy((current) => ({ ...current, [field]: uploading + failed > 0 }))
              }
            />
            {errors[field] && (
              <p role="alert" className="text-accent">
                {errors[field]}
              </p>
            )}
          </div>
        ))}
        {message && (
          <p role="alert" className="text-accent">
            {message}
          </p>
        )}
        <button className={primary} disabled={disabled}>
          {busy ? 'Đang gửi…' : profile ? 'Nộp lại hồ sơ' : 'Tạo tài khoản'}
        </button>
      </fieldset>
    </form>
  );
}
