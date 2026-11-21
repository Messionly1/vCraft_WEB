import { useRef, useState } from 'react';
import { z } from 'zod';
import type { Schemas } from '../../shared/api/client';
import { Button, FormField, Input, Textarea } from '../../shared/ui';
import { updateMyShowroom } from './api';
import {
  FieldGroup,
  SaveForm,
  ShowroomImages,
  toMediaInputs,
  useSave,
  type MediaInput,
  type Showroom,
} from './showroomForm';

function profileValues(showroom: Showroom) {
  return {
    name: showroom.name,
    story: showroom.story ?? '',
    familyHistory: showroom.familyHistory ?? '',
    address: showroom.address ?? '',
    contactPhone: showroom.contactPhone,
    contactEmail: showroom.contactEmail ?? '',
    otherLinks: showroom.otherLinks ?? '',
  };
}

function artisanValues(showroom: Showroom) {
  return showroom.artisans.map(({ name, bio, portrait }, key) => ({
    key,
    name,
    bio: bio ?? '',
    images: toMediaInputs(portrait ? [portrait] : []),
    portrait,
  }));
}

const profileSchema = z
  .object({
    name: z
      .string()
      .min(3, 'Nhập tên hộ từ 3 đến 80 ký tự.')
      .max(80, 'Nhập tên hộ từ 3 đến 80 ký tự.'),
    story: z
      .string()
      .min(50, 'Nhập câu chuyện từ 50 đến 5.000 ký tự.')
      .max(5000, 'Câu chuyện tối đa 5.000 ký tự.')
      .nullable(),
    familyHistory: z.string().max(5000, 'Lịch sử gia đình tối đa 5.000 ký tự.').nullable(),
    address: z
      .string()
      .min(10, 'Nhập địa chỉ từ 10 đến 200 ký tự.')
      .max(200, 'Nhập địa chỉ từ 10 đến 200 ký tự.')
      .nullable(),
    contactPhone: z
      .string()
      .regex(/^0[0-9]{9}$/, 'Nhập số điện thoại gồm 10 chữ số và bắt đầu bằng 0.'),
    contactEmail: z.email('Nhập email hợp lệ.').max(254, 'Email tối đa 254 ký tự.').nullable(),
    otherLinks: z.string().max(200, 'Liên kết tối đa 200 ký tự.').nullable(),
    artisans: z
      .array(
        z.object({
          name: z
            .string()
            .min(2, 'Nhập tên nghệ nhân từ 2 đến 80 ký tự.')
            .max(80, 'Nhập tên nghệ nhân từ 2 đến 80 ký tự.'),
          bio: z.string().max(500, 'Giới thiệu tối đa 500 ký tự.').optional(),
          portraitImageId: z.uuid('Chọn ảnh chân dung hợp lệ.').optional(),
        }),
      )
      .max(10, 'Chỉ thêm tối đa 10 nghệ nhân.'),
    coverImageId: z.uuid('Chọn ảnh bìa hợp lệ.').nullable(),
    version: z.int(),
  })
  .partial()
  .required({ version: true });

export function ProfileTab({ showroom }: { showroom: Showroom }) {
  const form = useSave();
  const [values, setValues] = useState(() => profileValues(showroom));
  const [cover, setCover] = useState(() =>
    toMediaInputs(showroom.coverImage ? [showroom.coverImage] : []),
  );
  const [artisans, setArtisans] = useState(() => artisanValues(showroom));
  const nextKey = useRef(artisans.length);
  const published = showroom.status === 'PUBLISHED';

  function update(name: keyof typeof values, value: string) {
    setValues((previous) => ({ ...previous, [name]: value }));
    form.clearField(name);
  }

  function updateArtisan(
    index: number,
    patch: Partial<{ name: string; bio: string; images: MediaInput[] }>,
  ) {
    setArtisans((previous) =>
      previous.map((artisan, position) =>
        position === index ? { ...artisan, ...patch } : artisan,
      ),
    );
    form.clearField(
      'artisans',
      ...Object.keys(patch).map(
        (key) => `artisans.${index}.${key === 'images' ? 'portraitImageId' : key}`,
      ),
    );
  }

  function submit() {
    const textFields = {
      name: values.name.trim(),
      story: values.story.trim() || null,
      familyHistory: values.familyHistory.trim() || null,
      address: values.address.trim() || null,
      contactPhone: values.contactPhone.trim(),
      contactEmail: values.contactEmail.trim() || null,
      otherLinks: values.otherLinks.trim() || null,
    };
    const input: Schemas['UpdateShowroomInput'] = { ...textFields, version: showroom.version };
    const previous = profileValues(showroom);
    for (const name of Object.keys(textFields) as (keyof typeof textFields)[]) {
      if (values[name] === previous[name]) delete input[name];
    }
    const coverImageId = cover[0]?.mediaId ?? null;
    if (coverImageId !== (showroom.coverImage?.id ?? null)) input.coverImageId = coverImageId;
    if (
      artisans.length !== showroom.artisans.length ||
      artisans.some(({ name, bio, images }, index) => {
        const saved = showroom.artisans[index];
        return (
          !saved ||
          name !== saved.name ||
          bio !== (saved.bio ?? '') ||
          images[0]?.mediaId !== saved.portrait?.id
        );
      })
    ) {
      input.artisans = artisans.map(({ name, bio, images }) => ({
        name: name.trim(),
        bio: bio.trim() || undefined,
        portraitImageId: images[0]?.mediaId,
      }));
    }
    const result = profileSchema.safeParse(input);
    void form.submit(
      () => updateMyShowroom(input),
      (updated) => {
        setValues(profileValues(updated));
        setCover(toMediaInputs(updated.coverImage ? [updated.coverImage] : []));
        setArtisans(artisanValues(updated));
        nextKey.current = updated.artisans.length;
      },
      result.success
        ? {}
        : Object.fromEntries(
            result.error.issues.map(({ path, message }) => [path.join('.'), message]),
          ),
    );
  }

  return (
    <SaveForm form={form} label="Lưu hồ sơ xưởng" onSubmit={submit}>
      <FormField label="Tên hộ" required error={form.fields.name}>
        <Input
          value={values.name}
          maxLength={80}
          onChange={(event) => update('name', event.target.value)}
        />
      </FormField>
      <ShowroomImages
        label="Ảnh bìa"
        fallbackAlt={values.name.trim() || 'Ảnh bìa'}
        max={1}
        value={cover}
        error={form.fields.coverImageId}
        initialImages={showroom.coverImage ? [showroom.coverImage] : []}
        onChange={(images) => {
          setCover(images);
          form.clearField('coverImageId');
        }}
      />
      <FormField
        label="Câu chuyện làm nghề"
        required={published}
        error={form.fields.story}
        hint="50–5.000 ký tự để công khai."
      >
        <Textarea
          value={values.story}
          maxLength={5000}
          onChange={(event) => update('story', event.target.value)}
        />
      </FormField>
      <FormField label="Lịch sử gia đình" error={form.fields.familyHistory}>
        <Textarea
          value={values.familyHistory}
          maxLength={5000}
          onChange={(event) => update('familyHistory', event.target.value)}
        />
      </FormField>
      <FormField
        label="Địa chỉ xưởng"
        required={published}
        error={form.fields.address}
        hint="10–200 ký tự để công khai."
      >
        <Input
          value={values.address}
          maxLength={200}
          onChange={(event) => update('address', event.target.value)}
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Điện thoại liên hệ" required error={form.fields.contactPhone}>
          <Input
            type="tel"
            value={values.contactPhone}
            maxLength={10}
            onChange={(event) => update('contactPhone', event.target.value)}
          />
        </FormField>
        <FormField label="Email liên hệ" error={form.fields.contactEmail}>
          <Input
            type="email"
            value={values.contactEmail}
            maxLength={254}
            onChange={(event) => update('contactEmail', event.target.value)}
          />
        </FormField>
      </div>
      <FormField label="Liên kết khác" error={form.fields.otherLinks}>
        <Input
          value={values.otherLinks}
          maxLength={200}
          onChange={(event) => update('otherLinks', event.target.value)}
        />
      </FormField>
      <FieldGroup label={`Nghệ nhân (${artisans.length}/10)`} error={form.fields.artisans}>
        {artisans.map(({ key, name, bio, images, portrait }, index) => (
          <fieldset
            key={key}
            className="grid min-w-0 gap-3 rounded-card border border-paper-edge p-3"
          >
            <legend className="px-1 text-sm font-medium">Nghệ nhân {index + 1}</legend>
            <FormField label="Tên nghệ nhân" required error={form.fields[`artisans.${index}.name`]}>
              <Input
                value={name}
                maxLength={80}
                onChange={(event) => updateArtisan(index, { name: event.target.value })}
              />
            </FormField>
            <FormField label="Giới thiệu" error={form.fields[`artisans.${index}.bio`]}>
              <Textarea
                value={bio}
                maxLength={500}
                rows={2}
                onChange={(event) => updateArtisan(index, { bio: event.target.value })}
              />
            </FormField>
            <ShowroomImages
              label="Ảnh chân dung"
              fallbackAlt={name.trim() || 'Ảnh chân dung'}
              max={1}
              value={images}
              initialImages={portrait ? [portrait] : []}
              error={form.fields[`artisans.${index}.portraitImageId`]}
              onChange={(value) => updateArtisan(index, { images: value })}
            />
            <div>
              <Button
                variant="danger"
                disabled={form.uploading}
                onClick={() => {
                  setArtisans((previous) => previous.filter((artisan) => artisan.key !== key));
                  form.clearField(
                    ...Object.keys(form.fields).filter((field) => field.startsWith('artisans')),
                  );
                }}
              >
                Xóa nghệ nhân {index + 1}
              </Button>
            </div>
          </fieldset>
        ))}
        <div>
          <Button
            variant="secondary"
            disabled={artisans.length >= 10}
            onClick={() => {
              const key = nextKey.current++;
              setArtisans((previous) => [
                ...previous,
                { key, name: '', bio: '', images: [], portrait: undefined },
              ]);
              form.clearField('artisans');
            }}
          >
            Thêm nghệ nhân
          </Button>
        </div>
      </FieldGroup>
    </SaveForm>
  );
}
