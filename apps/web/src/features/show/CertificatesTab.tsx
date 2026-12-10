import { useState } from 'react';
import { z } from 'zod';
import type { Schemas } from '../../shared/api/client';
import {
  Button,
  EmptyState,
  ErrorBanner,
  FormField,
  ImageFrame,
  Input,
  useConfirm,
} from '../../shared/ui';
import {
  addShowroomCertificate,
  deleteShowroomCertificate,
  getMyShowroom,
  updateShowroomCertificate,
} from './api';
import { SaveForm, ShowroomImages, toMediaInputs, useSave, type Showroom } from './showroomForm';

type Certificate = Schemas['Certificate'];

function CertificateEditor({
  certificate,
  onClose,
  onSaved,
  refresh,
}: {
  certificate?: Certificate;
  onClose: () => void;
  onSaved: () => void;
  refresh: () => Promise<Showroom>;
}) {
  const form = useSave();
  const [name, setName] = useState(certificate?.name ?? '');
  const [issuer, setIssuer] = useState(certificate?.issuer ?? '');
  const [year, setYear] = useState(certificate?.issuedYear?.toString() ?? '');
  const [images, setImages] = useState(() =>
    toMediaInputs(certificate?.image ? [certificate.image] : []),
  );
  const currentYear = new Date().getFullYear();

  function submit() {
    const body: Schemas['CertificateInput'] = {
      name: name.trim(),
      issuer: issuer.trim() || undefined,
      issuedYear: year.trim() ? Number(year) : undefined,
      imageId: images[0]?.mediaId,
    };
    const result = z
      .object({
        name: z
          .string()
          .min(3, 'Nhập tên chứng nhận từ 3 đến 120 ký tự.')
          .max(120, 'Tên chứng nhận tối đa 120 ký tự.'),
        issuer: z.string().max(120, 'Tên đơn vị cấp tối đa 120 ký tự.').optional(),
        issuedYear: z.int().min(1900).max(currentYear).optional(),
        imageId: z.uuid('Chọn ảnh chứng nhận hợp lệ.').optional(),
      })
      .safeParse(body);
    const validation = result.success
      ? {}
      : Object.fromEntries(
          result.error.issues.map(({ path, message }) => [
            path.join('.'),
            path[0] === 'issuedYear' ? `Nhập năm cấp từ 1900 đến ${currentYear}.` : message,
          ]),
        );
    void form.submit(
      async () => {
        if (certificate) await updateShowroomCertificate(certificate.id, body);
        else await addShowroomCertificate(body);
        return refresh();
      },
      onSaved,
      validation,
    );
  }

  return (
    <SaveForm form={form} label="Lưu chứng nhận" onSubmit={submit}>
      <FormField label="Tên chứng nhận" required error={form.fields.name}>
        <Input
          value={name}
          maxLength={120}
          onChange={(event) => {
            setName(event.target.value);
            form.clearField('name');
          }}
        />
      </FormField>
      <FormField label="Đơn vị cấp" error={form.fields.issuer}>
        <Input
          value={issuer}
          maxLength={120}
          onChange={(event) => {
            setIssuer(event.target.value);
            form.clearField('issuer');
          }}
        />
      </FormField>
      <FormField label="Năm cấp" error={form.fields.issuedYear}>
        <Input
          type="number"
          inputMode="numeric"
          min={1900}
          max={currentYear}
          value={year}
          onChange={(event) => {
            setYear(event.target.value);
            form.clearField('issuedYear');
          }}
        />
      </FormField>
      <ShowroomImages
        label="Ảnh chứng nhận"
        fallbackAlt={name.trim() || 'Ảnh chứng nhận'}
        max={1}
        value={images}
        error={form.fields.imageId}
        initialImages={certificate?.image ? [certificate.image] : []}
        onChange={(value) => {
          setImages(value);
          form.clearField('imageId');
        }}
      />
      <div>
        <Button variant="secondary" onClick={onClose}>
          Hủy
        </Button>
      </div>
    </SaveForm>
  );
}

export function CertificatesTab({ showroom }: { showroom: Showroom }) {
  const askConfirm = useConfirm();
  const [editing, setEditing] = useState<Certificate | 'new'>();
  const [notice, setNotice] = useState<string>();
  const actions = useSave();

  async function refresh() {
    try {
      return await getMyShowroom();
    } catch (error) {
      // Lệnh ghi đã thành công. Tải lại dữ liệu để tránh gửi lại lệnh ghi.
      actions.reload();
      throw error;
    }
  }

  async function remove(certificate: Certificate) {
    if (
      !(await askConfirm({
        message: `Xóa chứng nhận “${certificate.name}”?`,
        confirmLabel: 'Xóa',
        tone: 'danger',
      }))
    )
      return;
    setNotice(undefined);
    void actions.submit(
      async () => {
        await deleteShowroomCertificate(certificate.id);
        return refresh();
      },
      () => setNotice('Đã xóa chứng nhận.'),
    );
  }

  if (editing) {
    return (
      <CertificateEditor
        certificate={editing === 'new' ? undefined : editing}
        onClose={() => setEditing(undefined)}
        onSaved={() => {
          setEditing(undefined);
          setNotice('Đã lưu chứng nhận.');
        }}
        refresh={refresh}
      />
    );
  }

  return (
    <>
      {actions.error != null && <ErrorBanner error={actions.error} />}
      {notice && (
        <p role="status" className="rounded-control bg-success-soft px-3 py-2 text-sm text-success">
          {notice}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          disabled={actions.busy || showroom.certificates.length >= 10}
          onClick={() => setEditing('new')}
        >
          Thêm chứng nhận
        </Button>
        <p className="text-sm text-ink-muted">{showroom.certificates.length}/10 chứng nhận</p>
      </div>
      {showroom.certificates.length === 0 && <EmptyState title="Chưa có chứng nhận" />}
      <ul className="grid gap-3">
        {showroom.certificates.map((certificate) => (
          <li
            key={certificate.id}
            className="grid min-w-0 gap-2 rounded-card border border-paper-edge p-3 sm:grid-cols-[auto_1fr]"
          >
            <ImageFrame
              image={certificate.image}
              alt={certificate.name}
              variant="thumb"
              ratio="1/1"
              fit="contain"
              className="w-28"
            />
            <div className="grid min-w-0 content-start gap-2">
              <h3 className="break-words font-semibold">{certificate.name}</h3>
              {(certificate.issuer || certificate.issuedYear) && (
                <p className="break-words text-sm text-ink-muted">
                  {[certificate.issuer, certificate.issuedYear].filter(Boolean).join(' · ')}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  disabled={actions.busy}
                  aria-label={`Sửa chứng nhận ${certificate.name}`}
                  onClick={() => setEditing(certificate)}
                >
                  Sửa
                </Button>
                <Button
                  variant="danger"
                  disabled={actions.busy}
                  aria-label={`Xóa chứng nhận ${certificate.name}`}
                  onClick={() => remove(certificate)}
                >
                  Xóa
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
