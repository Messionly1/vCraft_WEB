import { lazy, Suspense, useId, useState } from 'react';
import type { LatLngTuple } from 'leaflet';
import { z } from 'zod';
import { ApiError } from '../../shared/api/client';
import { FormField, Input, Select, Skeleton } from '../../shared/ui';
import { setShowroomLocation, setShowroomOpeningHours } from './api';
import { openingDays, toOpeningHours, validateOpeningDay, weekdays, type Day } from './helpers';
import { FieldGroup, SaveForm, useSave, type Fields, type Showroom } from './showroomForm';

const LocationMap = lazy(() => import('./LocationMap'));
const latitudeInput = z.number().min(-90).max(90);
const longitudeInput = z.number().min(-180).max(180);

function coordinate(value: string): number | null {
  if (!value.trim()) return null;
  const decimal = value.trim().replace(',', '.');
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(decimal) ? Number(decimal) : NaN;
}

function LocationForm({ showroom }: { showroom: Showroom }) {
  const form = useSave();
  const locationErrorId = useId();
  const [latitude, setLatitude] = useState(showroom.latitude?.toString() ?? '');
  const [longitude, setLongitude] = useState(showroom.longitude?.toString() ?? '');
  const lat = coordinate(latitude);
  const lng = coordinate(longitude);
  const validLat = latitudeInput.safeParse(lat);
  const validLng = longitudeInput.safeParse(lng);
  const mapError =
    form.error instanceof ApiError && form.error.code === 'ERR-SHOW-03'
      ? form.error.message
      : undefined;
  const point: LatLngTuple | undefined =
    validLat.success && validLng.success ? [validLat.data, validLng.data] : undefined;

  function submit() {
    const validation: Fields = {};
    if (lat !== null || lng !== null) {
      if (!validLat.success) validation.latitude = 'Nhập vĩ độ từ −90 đến 90.';
      if (!validLng.success) validation.longitude = 'Nhập kinh độ từ −180 đến 180.';
    }
    void form.submit(
      () =>
        setShowroomLocation({
          latitude: lat === null ? null : Number(lat.toFixed(6)),
          longitude: lng === null ? null : Number(lng.toFixed(6)),
        }),
      (updated) => {
        setLatitude(updated.latitude?.toString() ?? '');
        setLongitude(updated.longitude?.toString() ?? '');
      },
      validation,
    );
  }

  return (
    <SaveForm form={form} label="Lưu vị trí" onSubmit={submit} inlineError="ERR-SHOW-03">
      <p className="text-sm text-ink-muted">
        Bấm trên bản đồ hoặc nhập tọa độ bên dưới. Vị trí xưởng phải nằm trong bán kính 5 km quanh
        làng Chàng Sơn.
      </p>
      <div
        role="group"
        aria-label="Chọn tọa độ xưởng"
        aria-describedby={mapError ? locationErrorId : undefined}
        className="grid min-w-0 gap-3"
      >
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <LocationMap
            point={point}
            onPick={([nextLat, nextLng]) => {
              if (form.busy) return;
              setLatitude(nextLat.toFixed(6));
              setLongitude(nextLng.toFixed(6));
              form.clearField('latitude', 'longitude');
            }}
          />
        </Suspense>
        {mapError && (
          <p id={locationErrorId} role="alert" className="text-sm text-danger">
            {mapError}
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Vĩ độ" error={form.fields.latitude}>
            <Input
              inputMode="decimal"
              value={latitude}
              onChange={(event) => {
                setLatitude(event.target.value);
                form.clearField('latitude');
              }}
            />
          </FormField>
          <FormField label="Kinh độ" error={form.fields.longitude}>
            <Input
              inputMode="decimal"
              value={longitude}
              onChange={(event) => {
                setLongitude(event.target.value);
                form.clearField('longitude');
              }}
            />
          </FormField>
        </div>
      </div>
    </SaveForm>
  );
}

function OpeningHoursForm({ showroom }: { showroom: Showroom }) {
  const form = useSave();
  const [days, setDays] = useState(() => openingDays(showroom.openingHours));
  const [acceptsVisitors, setAcceptsVisitors] = useState(showroom.acceptsVisitors);
  const hours = toOpeningHours(days);

  function update(index: number, patch: Partial<Day>) {
    setDays((previous) =>
      previous.map((day, position) => (position === index ? { ...day, ...patch } : day)),
    );
    form.clearField(
      ...Object.keys(form.fields).filter((key) => key === 'hours' || key.startsWith('hours.')),
      `day.${index}.openTime`,
      `day.${index}.closeTime`,
    );
  }

  function submit() {
    const validation: Fields = {};
    days.forEach((day, index) => {
      for (const [field, message] of Object.entries(validateOpeningDay(day))) {
        validation[`day.${index}.${field}`] = message;
      }
    });
    void form.submit(
      () => setShowroomOpeningHours({ hours, acceptsVisitors }),
      (updated) => {
        setDays(openingDays(updated.openingHours));
        setAcceptsVisitors(updated.acceptsVisitors);
      },
      validation,
    );
  }

  return (
    <SaveForm form={form} label="Lưu giờ mở cửa" onSubmit={submit}>
      <FieldGroup label="Giờ mở cửa theo ngày" error={form.fields.hours}>
        {days.map((day, index) => {
          const hourIndex = hours.findIndex(({ weekday }) => weekday === day.weekday);
          const openError =
            form.fields[`day.${index}.openTime`] ?? form.fields[`hours.${hourIndex}.openTime`];
          const closeError =
            form.fields[`day.${index}.closeTime`] ?? form.fields[`hours.${hourIndex}.closeTime`];
          return (
            <div
              key={day.weekday}
              className="grid gap-2 border-b border-paper-edge pb-2 md:grid-cols-3"
            >
              <FormField label={weekdays[index]}>
                <Select
                  value={day.status}
                  onChange={(event) => {
                    const status = event.currentTarget.value as Day['status'];
                    update(index, {
                      status,
                      ...(status !== 'open' ? { openTime: '', closeTime: '' } : {}),
                    });
                  }}
                >
                  <option value="unset">Chưa cập nhật</option>
                  <option value="closed">Nghỉ</option>
                  <option value="open">Mở cửa</option>
                </Select>
              </FormField>
              {day.status === 'open' && (
                <>
                  <FormField label={`Giờ mở cửa · ${weekdays[index]}`} required error={openError}>
                    <Input
                      type="time"
                      value={day.openTime}
                      onChange={(event) => update(index, { openTime: event.target.value })}
                    />
                  </FormField>
                  <FormField
                    label={`Giờ đóng cửa · ${weekdays[index]}`}
                    required
                    error={closeError}
                  >
                    <Input
                      type="time"
                      value={day.closeTime}
                      onChange={(event) => update(index, { closeTime: event.target.value })}
                    />
                  </FormField>
                </>
              )}
            </div>
          );
        })}
      </FieldGroup>
      <FormField
        label="Nhận khách tham quan hoặc trải nghiệm"
        error={form.fields.acceptsVisitors}
        className="[&>label]:flex [&>label]:min-h-touch [&>label]:items-center"
      >
        <Input
          type="checkbox"
          checked={acceptsVisitors}
          className="min-h-touch min-w-touch !w-auto justify-self-start self-start cursor-pointer accent-brand"
          onChange={(event) => {
            setAcceptsVisitors(event.target.checked);
            form.clearField('acceptsVisitors');
          }}
        />
      </FormField>
    </SaveForm>
  );
}

export function LocationHoursTab({ showroom }: { showroom: Showroom }) {
  return (
    <>
      <section className="grid gap-3">
        <h3 className="font-semibold">Vị trí xưởng</h3>
        <LocationForm showroom={showroom} />
      </section>
      <section className="grid gap-3 border-t border-paper-edge pt-4">
        <h3 className="font-semibold">Giờ mở cửa và đón khách</h3>
        <OpeningHoursForm showroom={showroom} />
      </section>
    </>
  );
}
