import { useCallback, useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { Schemas } from '../../shared/api/client';
import { fieldErrors } from '../../shared/api/formErrors';
import { useLoad } from '../../shared/api/useLoad';
import { RequireRole } from '../../shared/auth/RequireRole';
import {
  Button,
  ButtonLink,
  Card,
  CardBody,
  EmptyState,
  ErrorBanner,
  FormField,
  ImageUploader,
  Input,
  PageHeader,
  Select,
  Skeleton,
  Textarea,
} from '../../shared/ui';
import { addBatchMilestone, getMyBatch, listProcessStages, updateBatchMilestone } from './api';
import { todayInVietnam } from './BatchForm';
import { ShotGuidePanel } from './shot/ShotGuidePanel';
import { DictationButton } from './voice/DictationButton';
import { buildTally } from './tally/tally';

const custom = 'custom';
type MediaInput = Schemas['MediaInput'];

function MilestoneForm({
  batch,
  stages,
  milestone,
}: {
  batch: Schemas['MyBatchDetail'];
  stages: Schemas['ProcessStage'][];
  milestone?: Schemas['Milestone'];
}) {
  const navigate = useNavigate();
  const path = `/xuong/lo/${batch.id}`;
  // Mốc gắn công đoạn không còn trong danh sách vẫn giữ stageId, không đổi thành tên tự đặt khi lưu
  const ownStageId = milestone?.stageId;
  const stageOptions =
    ownStageId && !stages.some(({ id }) => id === ownStageId)
      ? [
          ...stages,
          { id: ownStageId, name: milestone.stageName, sortOrder: Number.MAX_SAFE_INTEGER },
        ]
      : stages;
  const initialStage = stageOptions.find(({ id }) => id === ownStageId);
  // New milestone: the stage picked on the bamboo tally (?congDoan=), else the next one to log.
  const [params] = useSearchParams();
  const [suggested] = useState(() => {
    if (milestone) return undefined;
    const asked = params.get('congDoan');
    if (asked && stages.some(({ id }) => id === asked)) return asked;
    return buildTally(stages, batch.milestones).next?.id;
  });
  const [stage, setStage] = useState(initialStage?.id ?? (milestone ? custom : (suggested ?? '')));
  const [stageName, setStageName] = useState(initialStage ? '' : (milestone?.stageName ?? ''));
  const [performedDate, setPerformedDate] = useState(milestone?.performedDate ?? todayInVietnam);
  const [description, setDescription] = useState(milestone?.description ?? '');
  const [images, setImages] = useState<MediaInput[]>(() =>
    (milestone?.images ?? []).map(({ id, alt }) => ({ mediaId: id, alt })),
  );
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>();
  const used = new Set(batch.milestones.map(({ stageId }) => stageId));
  const options = [...stageOptions].sort(
    (a, b) => Number(used.has(a.id)) - Number(used.has(b.id)) || a.sortOrder - b.sortOrder,
  );

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving || uploading) return;
    const errors: Record<string, string> = {};
    const name = stageName.trim();
    const notes = description.trim();
    if (!stage) errors.stageId = 'Chọn một công đoạn mẫu hoặc tự đặt tên.';
    if (stage === custom && name.length < 2) errors.stageName = 'Nhập ít nhất 2 ký tự.';
    if (!performedDate || performedDate > todayInVietnam())
      errors.performedDate = 'Chọn ngày thực hiện không ở tương lai.';
    if (notes.length < 10) errors.description = 'Nhập ít nhất 10 ký tự.';
    if (!images.length) errors.images = 'Thêm ít nhất một ảnh minh chứng.';
    setFields(errors);
    setError(undefined);
    if (Object.keys(errors).length) return;
    const body = {
      ...(stage === custom ? { stageName: name } : { stageId: stage }),
      performedDate,
      description: notes,
      images,
    };
    setSaving(true);
    try {
      if (milestone) await updateBatchMilestone(batch.id, milestone.id, body);
      else await addBatchMilestone(batch.id, body);
      navigate(path);
    } catch (caught) {
      setFields(fieldErrors(caught));
      setError(caught);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardBody>
        <form onSubmit={(event) => void submit(event)} noValidate>
          <fieldset disabled={saving} className="grid min-w-0 gap-4">
            {error != null && <ErrorBanner error={error} />}
            <div className="grid min-w-0 gap-4 sm:grid-cols-2">
              <div className="grid min-w-0 content-start gap-4">
                <FormField
                  label="Công đoạn"
                  required
                  error={fields.stageId}
                  hint={
                    suggested && stage === suggested
                      ? 'Đã chọn sẵn công đoạn kế tiếp theo thẻ tre của lô.'
                      : undefined
                  }
                >
                  <Select value={stage} onChange={(event) => setStage(event.target.value)}>
                    <option value="">Chọn công đoạn</option>
                    {options.length === 0 && <option disabled>Chưa có công đoạn mẫu</option>}
                    {options.map(({ id, name }) => (
                      <option value={id} key={id}>
                        {name}
                      </option>
                    ))}
                    <option value={custom}>Tự đặt tên công đoạn</option>
                  </Select>
                </FormField>
                {stage === custom && (
                  <FormField label="Tên công đoạn" required error={fields.stageName}>
                    <Input
                      value={stageName}
                      maxLength={60}
                      onChange={(event) => setStageName(event.target.value)}
                    />
                  </FormField>
                )}
              </div>
              <FormField label="Ngày thực hiện" required error={fields.performedDate}>
                <Input
                  type="date"
                  max={todayInVietnam()}
                  value={performedDate}
                  onChange={(event) => setPerformedDate(event.target.value)}
                />
              </FormField>
            </div>
            <FormField id="milestone-description" label="Mô tả" required error={fields.description}>
              <Textarea
                maxLength={1000}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </FormField>
            <DictationButton
              value={description}
              onChange={setDescription}
              max={1000}
              fieldId="milestone-description"
            />
            <ShotGuidePanel
              stageName={
                stage === custom ? stageName : options.find(({ id }) => id === stage)?.name
              }
            />
            <ImageUploader
              context="MILESTONE"
              fallbackAlt={
                (stage === custom
                  ? stageName.trim()
                  : options.find(({ id }) => id === stage)?.name) || 'Ảnh minh chứng'
              }
              max={10}
              camera
              label="Ảnh minh chứng"
              value={images}
              initialImages={milestone?.images}
              onChange={setImages}
              onUploadingChange={setUploading}
            />
            {fields.images && (
              <p role="alert" className="text-sm text-danger">
                {fields.images}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" loading={saving} disabled={uploading}>
                {uploading ? 'Đang tải ảnh…' : 'Lưu mốc'}
              </Button>
              <ButtonLink to={path} variant="secondary">
                Hủy
              </ButtonLink>
            </div>
          </fieldset>
        </form>
      </CardBody>
    </Card>
  );
}

function MilestoneEditor() {
  const { batchId = '', milestoneId } = useParams();
  const load = useCallback(
    async (signal: AbortSignal) => {
      const [batch, stages] = await Promise.all([
        getMyBatch(batchId, signal),
        listProcessStages(signal),
      ]);
      return { batch, stages: stages.items };
    },
    [batchId],
  );
  const { resource, reload } = useLoad(load);
  const path = `/xuong/lo/${encodeURIComponent(batchId)}`;
  const batch = resource.status === 'ready' ? resource.data.batch : undefined;
  const milestone = batch?.milestones.find(({ id }) => id === milestoneId);
  return (
    <section className="mx-auto w-full max-w-3xl min-w-0 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title={milestoneId ? 'Sửa mốc nhật ký' : 'Thêm mốc nhật ký'}
        breadcrumbs={[
          { label: 'Lô của tôi', to: '/xuong/lo' },
          { label: batch?.code ?? 'Chi tiết lô', to: path },
        ]}
      />
      {resource.status === 'loading' && (
        <Card
          padded
          role="status"
          aria-label="Đang tải biểu mẫu mốc nhật ký"
          className="grid gap-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
          <Skeleton className="h-32" />
          <Skeleton className="h-24" />
          {milestoneId && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {[0, 1, 2, 3].map((item) => (
                <Skeleton key={item} className="aspect-square" />
              ))}
            </div>
          )}
          <Skeleton className="min-h-touch w-24" />
        </Card>
      )}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' &&
        (milestoneId && !milestone ? (
          <EmptyState
            title="Không tìm thấy mốc nhật ký"
            action={<ButtonLink to={path}>Về chi tiết lô</ButtonLink>}
          />
        ) : resource.data.batch.status === 'COMPLETED' ? (
          <EmptyState
            title="Nhật ký của lô đã khóa"
            action={<ButtonLink to={path}>Về chi tiết lô</ButtonLink>}
          />
        ) : (
          <MilestoneForm key={milestoneId ?? 'new'} {...resource.data} milestone={milestone} />
        ))}
    </section>
  );
}

export default function MilestoneEditorPage() {
  return (
    <RequireRole roles={['ARTISAN']}>
      <MilestoneEditor />
    </RequireRole>
  );
}
