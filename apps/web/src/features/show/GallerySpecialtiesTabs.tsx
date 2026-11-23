import { useState } from 'react';
import { z } from 'zod';
import { useLoad } from '../../shared/api/useLoad';
import { EmptyState, ErrorBanner, Skeleton } from '../../shared/ui';
import { listCategories } from '../prod/api';
import { listProcessStages, setShowroomGallery, setShowroomSpecialties } from './api';
import {
  FieldGroup,
  SaveForm,
  ShowroomImages,
  toMediaInputs,
  useSave,
  type Showroom,
} from './showroomForm';

const gallerySchema = z
  .array(
    z.object({
      mediaId: z.uuid(),
      alt: z.string().max(150).optional(),
    }),
  )
  .max(30);

export function GalleryTab({ showroom }: { showroom: Showroom }) {
  const form = useSave();
  const [images, setImages] = useState(() => toMediaInputs(showroom.gallery));

  return (
    <SaveForm
      form={form}
      label="Lưu thư viện ảnh"
      onSubmit={() =>
        void form.submit(
          () => setShowroomGallery({ images }),
          (updated) => setImages(toMediaInputs(updated.gallery)),
          gallerySchema.safeParse(images).success
            ? {}
            : { images: 'Kiểm tra danh sách ảnh và mô tả (tối đa 30 ảnh, 150 ký tự mỗi mô tả).' },
        )
      }
    >
      <ShowroomImages
        label="Ảnh thư viện"
        fallbackAlt={showroom.name}
        max={30}
        value={images}
        initialImages={showroom.gallery}
        hint={`${images.length}/30 ảnh · Dùng các nút mũi tên để thay đổi thứ tự.`}
        error={form.fields.images}
        onChange={(value) => {
          setImages(value);
          form.clearField('images');
        }}
      />
    </SaveForm>
  );
}

async function loadOptions(signal: AbortSignal) {
  const [categories, stages] = await Promise.all([
    listCategories(signal),
    listProcessStages(signal),
  ]);
  return { categories: categories.items, stages: stages.items };
}

type Option = { id: string; name: string };
type Options = Awaited<ReturnType<typeof loadOptions>>;

function SpecialtyChoices({
  label,
  options,
  selected,
  max,
  error,
  onChange,
}: {
  label: string;
  options: Option[];
  selected: Option[];
  max: number;
  error?: string;
  onChange: (value: Option[]) => void;
}) {
  const unavailable = selected.filter(({ id }) => !options.some((option) => option.id === id));
  return (
    <FieldGroup label={`${label} (${selected.length}/${max})`} error={error}>
      {options.length === 0 && unavailable.length === 0 && <EmptyState title="Chưa có lựa chọn." />}
      <div className="grid gap-x-4 sm:grid-cols-2">
        {[...options, ...unavailable].map((option) => {
          const checked = selected.some(({ id }) => id === option.id);
          return (
            <label key={option.id} className="flex min-h-touch items-center gap-3">
              <input
                type="checkbox"
                checked={checked}
                className="min-h-touch min-w-touch shrink-0 cursor-pointer accent-brand"
                disabled={!checked && selected.length >= max}
                onChange={() =>
                  onChange(
                    checked ? selected.filter(({ id }) => id !== option.id) : [...selected, option],
                  )
                }
              />
              <span className="min-w-0 break-words">
                {option.name}
                {unavailable.includes(option) && ' (không còn khả dụng)'}
              </span>
            </label>
          );
        })}
      </div>
    </FieldGroup>
  );
}

const categoryIdsSchema = z.array(z.uuid()).max(6);
const stageIdsSchema = z.array(z.uuid()).max(9);

function SpecialtiesForm({ showroom, options }: { showroom: Showroom; options: Options }) {
  const form = useSave();
  const [categories, setCategories] = useState(showroom.categories);
  const [stages, setStages] = useState(showroom.stages);

  function submit() {
    const categoryIds = categories.map(({ id }) => id);
    const stageIds = stages.map(({ id }) => id);
    const validation: Record<string, string> = {};
    if (!categoryIdsSchema.safeParse(categoryIds).success)
      validation.categoryIds = 'Chọn tối đa 6 danh mục hợp lệ.';
    if (!stageIdsSchema.safeParse(stageIds).success)
      validation.stageIds = 'Chọn tối đa 9 công đoạn hợp lệ.';
    void form.submit(
      () => setShowroomSpecialties({ categoryIds, stageIds }),
      (updated) => {
        setCategories(updated.categories);
        setStages(updated.stages);
      },
      validation,
    );
  }

  return (
    <SaveForm form={form} label="Lưu chuyên môn" onSubmit={submit}>
      <SpecialtyChoices
        label="Danh mục chuyên về"
        max={6}
        options={options.categories}
        selected={categories}
        error={form.fields.categoryIds}
        onChange={(value) => {
          setCategories(value);
          form.clearField('categoryIds');
        }}
      />
      <SpecialtyChoices
        label="Công đoạn chuyên môn"
        max={9}
        options={options.stages}
        selected={stages}
        error={form.fields.stageIds}
        onChange={(value) => {
          setStages(value);
          form.clearField('stageIds');
        }}
      />
    </SaveForm>
  );
}

export function SpecialtiesTab({ showroom }: { showroom: Showroom }) {
  const { resource, reload } = useLoad(loadOptions);
  if (resource.status === 'loading') {
    return (
      <div role="status" aria-label="Đang tải chuyên môn" className="grid gap-4">
        {[0, 1].map((group) => (
          <div key={group} className="grid gap-2">
            <Skeleton className="h-4 w-36" />
            <div className="grid gap-2 sm:grid-cols-2">
              {[0, 1, 2, 3].map((row) => (
                <Skeleton key={row} className="min-h-touch" />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (resource.status === 'error') return <ErrorBanner error={resource.error} onRetry={reload} />;
  return <SpecialtiesForm showroom={showroom} options={resource.data} />;
}
