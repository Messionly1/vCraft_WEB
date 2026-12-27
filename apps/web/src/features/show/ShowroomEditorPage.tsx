// First: configures zod before the editor tabs build their schemas.
import './zodSetup';
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiError } from '../../shared/api/client';
import { useLoad } from '../../shared/api/useLoad';
import { RequireRole } from '../../shared/auth/RequireRole';
import {
  Button,
  Card,
  CardBody,
  ErrorBanner,
  PageHeader,
  Skeleton,
  SkeletonText,
  StatusBadge,
  useConfirm,
} from '../../shared/ui';
import { getMyShowroom, publishShowroom } from './api';
import { CertificatesTab } from './CertificatesTab';
import { CustomizeTab } from './CustomizeTab';
import { GalleryTab, SpecialtiesTab } from './GallerySpecialtiesTabs';
import { LocationHoursTab } from './LocationHoursTab';
import { ProfileTab } from './ProfileTab';
import { ReadinessPanel } from './ReadinessPanel';
import { isMissingItem, missingItems } from './helpers';
import { EditorContext, type Showroom } from './showroomForm';

const tabs = [
  { id: 'profile', label: 'Hồ sơ xưởng', Panel: ProfileTab },
  { id: 'certificates', label: 'Chứng nhận', Panel: CertificatesTab },
  { id: 'gallery', label: 'Thư viện ảnh', Panel: GalleryTab },
  { id: 'specialties', label: 'Chuyên môn', Panel: SpecialtiesTab },
  { id: 'location', label: 'Vị trí & giờ mở cửa', Panel: LocationHoursTab },
  { id: 'customize', label: 'Tùy biến', Panel: CustomizeTab },
] as const;

function ShowroomEditor({ initial, reload }: { initial: Showroom; reload: () => void }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const askConfirm = useConfirm();
  const tab = tabs.find(({ id }) => id === params.get('tab')) ?? tabs[0];
  const [showroom, setShowroom] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [uploads, setUploads] = useState<ReadonlySet<string>>(() => new Set());
  const [publishError, setPublishError] = useState<unknown>();
  const saving = useRef(false);
  const dirtyForms = useRef(new Set<string>());

  const trackDirty = useCallback((id: string, dirty: boolean) => {
    if (dirty) dirtyForms.current.add(id);
    else dirtyForms.current.delete(id);
  }, []);

  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (dirtyForms.current.size) event.preventDefault();
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  // Hộp xác nhận không chặn đồng bộ như window.confirm: luôn chặn điều hướng của Link,
  // người dùng đồng ý thì mới chuyển thẻ bằng navigate.
  async function confirmLeaveTab(event: MouseEvent, id: string) {
    if (id === tab.id || !dirtyForms.current.size) return;
    event.preventDefault();
    if (
      await askConfirm({
        message: 'Chuyển thẻ? Các thay đổi chưa lưu ở thẻ này sẽ bị bỏ.',
        confirmLabel: 'Chuyển thẻ',
        tone: 'danger',
      })
    )
      navigate(tabUrl(id));
  }

  const trackUpload = useCallback((id: string, active: boolean) => {
    setUploads((previous) => {
      if (previous.has(id) === active) return previous;
      const next = new Set(previous);
      if (active) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  async function save(request: () => Promise<Showroom>) {
    if (saving.current || uploads.size) return;
    saving.current = true;
    setBusy(true);
    try {
      const updated = await request();
      setShowroom(updated);
      setPublishError(undefined);
      return updated;
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  async function publish() {
    if (missing.length || busy || uploads.size) return;
    setPublishing(true);
    setPublishError(undefined);
    try {
      await save(publishShowroom);
    } catch (error) {
      setPublishError(error);
    } finally {
      setPublishing(false);
    }
  }

  function tabUrl(id: string) {
    const search = new URLSearchParams(params);
    search.set('tab', id);
    return { search: `?${search}` };
  }

  const published = showroom.status === 'PUBLISHED';
  // Danh sách mục còn thiếu do máy chủ tính (BRULE-09), không tự tính lại ở web.
  const missing = showroom.missingForPublish.filter(isMissingItem);
  const serverMissing =
    publishError instanceof ApiError && publishError.code === 'ERR-SHOW-02'
      ? publishError.details?.missing
      : undefined;
  const remaining = Array.isArray(serverMissing) ? serverMissing.filter(isMissingItem) : missing;
  const publicUrl = showroom.slug ? `/showroom/${showroom.slug}` : undefined;

  return (
    <EditorContext.Provider
      value={{ busy, uploading: uploads.size > 0, save, trackUpload, trackDirty, reload }}
    >
      <Card>
        <CardBody className="grid gap-3">
          <div>
            <StatusBadge kind="showroom" status={showroom.status} />
          </div>
          {publicUrl && published ? (
            <p className="break-words">
              <Link
                className="inline-flex min-h-touch min-w-0 max-w-full items-center text-brand underline [overflow-wrap:anywhere]"
                to={publicUrl}
              >
                <span className="min-w-0">{publicUrl}</span>
              </Link>
              {' · Đường dẫn này không bao giờ thay đổi.'}
            </p>
          ) : (
            <p className="break-words text-sm text-ink-muted">
              {publicUrl
                ? `Đường dẫn dự kiến: ${publicUrl}`
                : 'Đường dẫn showroom sẽ được tạo khi công khai.'}
            </p>
          )}
          {!published && (
            <>
              {publishError != null && <ErrorBanner error={publishError} />}
              {/* The readiness fan below lists what is missing; this list only repeats what the server answered on a refused publish. */}
              {Array.isArray(serverMissing) && remaining.length > 0 && (
                <div>
                  <h2 className="text-base font-semibold">Thông tin còn thiếu để công khai</h2>
                  <ul className="flex flex-wrap gap-x-4">
                    {remaining.map((item) => (
                      <li key={item}>
                        <Link
                          className="inline-flex min-h-touch min-w-0 max-w-full items-center text-brand underline [overflow-wrap:anywhere]"
                          to={tabUrl(missingItems[item].tab)}
                          onClick={(event) => void confirmLeaveTab(event, missingItems[item].tab)}
                        >
                          {missingItems[item].label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div>
                <Button
                  loading={publishing}
                  disabled={busy || uploads.size > 0 || remaining.length > 0 || missing.length > 0}
                  onClick={() => void publish()}
                >
                  Công khai
                </Button>
              </div>
            </>
          )}
        </CardBody>
      </Card>
      <Card padded>
        <ReadinessPanel
          showroom={showroom}
          linkFor={(id) => ({
            to: tabUrl(id),
            onClick: (event) => void confirmLeaveTab(event, id),
          })}
        />
      </Card>
      <nav aria-label="Các thẻ quản lý showroom" className="min-w-0 p-1">
        <ul className="grid gap-1 sm:flex sm:flex-wrap">
          {tabs.map(({ id, label }) => (
            <li key={id}>
              <Link
                to={tabUrl(id)}
                onClick={(event) => void confirmLeaveTab(event, id)}
                aria-current={tab.id === id ? 'page' : undefined}
                className={`flex min-h-touch items-center rounded-control px-3 text-sm font-medium motion-safe:transition-colors motion-safe:duration-fast ${tab.id === id ? 'bg-brand-100 text-brand-800' : 'text-ink hover:bg-brand-50'}`}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <Card>
        <CardBody className="grid min-w-0 gap-4 motion-safe:animate-fade-in" key={tab.id}>
          <h2 className="text-xl font-semibold">{tab.label}</h2>
          <tab.Panel showroom={showroom} />
        </CardBody>
      </Card>
    </EditorContext.Provider>
  );
}

function ShowroomPage() {
  const [params] = useSearchParams();
  const tabId = params.get('tab');
  const { resource, reload } = useLoad(getMyShowroom);
  return (
    <section className="mx-auto grid w-full min-w-0 max-w-4xl gap-4 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader title="Quản lý showroom" />
      {resource.status === 'loading' && (
        <div role="status" aria-label="Đang tải showroom" className="grid gap-4">
          <Card padded className="grid gap-3">
            <SkeletonText lines={2} />
            <Skeleton className="min-h-touch w-32" />
          </Card>
          <div className="grid gap-1 px-1 sm:grid-cols-6">
            {tabs.map(({ id }) => (
              <Skeleton key={id} className="min-h-touch" />
            ))}
          </div>
          <Card padded className="grid gap-4">
            <SkeletonText lines={2} />
            {tabId === 'gallery' ? (
              <>
                <Skeleton className="h-24" />
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {[0, 1, 2, 3].map((item) => (
                    <Skeleton key={item} className="aspect-square" />
                  ))}
                </div>
                <Skeleton className="min-h-touch w-36" />
              </>
            ) : tabId === 'certificates' ? (
              <>
                <Skeleton className="min-h-touch w-36" />
                <div className="grid gap-2 rounded-card border border-paper-edge p-3 sm:grid-cols-[auto_1fr]">
                  <Skeleton className="aspect-square w-28" />
                  <SkeletonText lines={3} />
                </div>
              </>
            ) : (
              <>
                <Skeleton className="min-h-touch" />
                <Skeleton className="h-28" />
              </>
            )}
          </Card>
        </div>
      )}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' && <ShowroomEditor initial={resource.data} reload={reload} />}
    </section>
  );
}

export default function ShowroomEditorPage() {
  return (
    <RequireRole roles={['ARTISAN']}>
      <ShowroomPage />
    </RequireRole>
  );
}
