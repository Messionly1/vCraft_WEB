import { useCallback, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ApiError, type Schemas } from '../../shared/api/client';
import { fieldErrors } from '../../shared/api/formErrors';
import { useLoad } from '../../shared/api/useLoad';
import {
  Button,
  ButtonLink,
  Card,
  ErrorBanner,
  FormField,
  ImageUploader,
  Input,
  PageHeader,
  Select,
  SkeletonGrid,
  Textarea,
  useConfirm,
} from '../../shared/ui';
import { adminPath, createNews, getNewsAdmin, types, updateNews } from './api';

function Form({ item, reload }: { item: Schemas['NewsAdminItem'] | null; reload(): void }) {
  const askConfirm = useConfirm();
  const navigate = useNavigate();
  const [title, setTitle] = useState(item?.title ?? '');
  const [type, setType] = useState<Schemas['NewsType'] | ''>(item?.type ?? '');
  const [content, setContent] = useState(item?.content ?? '');
  const [images, setImages] = useState<Schemas['MediaInput'][]>(() =>
    (item?.images ?? []).map(({ id, alt }) => ({ mediaId: id, alt })),
  );
  const [error, setError] = useState<unknown>();
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fields = fieldErrors(error);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || uploading) return;
    const button = (event.nativeEvent as SubmitEvent).submitter;
    const status =
      button instanceof HTMLButtonElement && button.value === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
    const body: Schemas['NewsInput'] = {
      title: title.trim(),
      type: type || undefined,
      content: content.trim() || undefined,
      images,
      status,
      version: item?.version,
    };
    setSaving(true);
    setError(undefined);
    try {
      if (item) await updateNews(item.id, body);
      else await createNews(body);
      navigate(adminPath);
    } catch (caught) {
      setError(caught);
    } finally {
      setSaving(false);
    }
  }
  return (
    <section className="mx-auto grid w-full max-w-3xl min-w-0 gap-5 px-4 py-8 sm:px-6 sm:py-12">
      <PageHeader
        title={item ? 'Sửa tin tức' : 'Tạo tin tức'}
        breadcrumbs={[{ label: 'Quản lý tin tức', to: adminPath }]}
      />
      <Card padded>
        <form noValidate onSubmit={submit}>
          <fieldset className="grid gap-5" disabled={saving}>
            {error != null && <ErrorBanner error={error} />}
            {error instanceof ApiError && error.status === 409 && (
              <Button
                variant="secondary"
                onClick={async () => {
                  if (
                    await askConfirm({
                      message: 'Bỏ thay đổi chưa lưu và tải lại tin?',
                      confirmLabel: 'Tải lại',
                      tone: 'danger',
                    })
                  )
                    reload();
                }}
              >
                Tải lại tin
              </Button>
            )}
            <FormField label="Tiêu đề" required error={fields.title}>
              <Input maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
            </FormField>
            <FormField label="Loại tin" error={fields.type}>
              <Select value={type} onChange={(e) => setType(e.target.value as typeof type)}>
                <option value="">Chọn loại tin</option>
                {Object.entries(types).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Nội dung" error={fields.content}>
              <Textarea
                rows={10}
                maxLength={20000}
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            </FormField>
            <ImageUploader
              label="Ảnh tin tức"
              fallbackAlt={title || 'Ảnh tin tức'}
              context="NEWS"
              max={10}
              value={images}
              initialImages={item?.images}
              onChange={setImages}
              onUploadingChange={setUploading}
            />
            {fields.images && (
              <p role="alert" className="text-danger">
                {fields.images}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                value="DRAFT"
                variant="secondary"
                disabled={uploading || saving}
              >
                Lưu nháp
              </Button>
              <Button type="submit" value="PUBLISHED" disabled={uploading || saving}>
                Đăng tin
              </Button>
              <ButtonLink to={adminPath} variant="ghost">
                Hủy
              </ButtonLink>
            </div>
          </fieldset>
        </form>
      </Card>
    </section>
  );
}
export default function NewsEditor() {
  const { newsId } = useParams();
  const { resource, reload } = useLoad(
    useCallback(
      (signal: AbortSignal) => (newsId ? getNewsAdmin(newsId, signal) : Promise.resolve(null)),
      [newsId],
    ),
  );
  if (resource.status === 'loading') return <SkeletonGrid count={1} />;
  if (resource.status === 'error') return <ErrorBanner error={resource.error} onRetry={reload} />;
  return <Form key={resource.data?.id ?? 'new'} item={resource.data} reload={reload} />;
}
