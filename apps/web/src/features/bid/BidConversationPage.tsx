import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { WholesaleJourney } from '../../shared/ui/WholesaleJourney';
import { uploadMedia } from '../../shared/api/media';
import { useLoad } from '../../shared/api/useLoad';
import { useLiveNews } from '../../shared/api/useLiveNews';
import { useAuth } from '../../shared/auth/AuthProvider';
import { formatCalendarDate, formatDateTimeVN, formatThousands, formatVnd } from '../../shared/lib/format';
import {
  Button,
  ButtonLink,
  Card,
  CardBody,
  EmptyState,
  ErrorBanner,
  FormField,
  ImageFrame,
  ImageUploader,
  PageHeader,
  SkeletonGrid,
  LiveBadge,
  Textarea,
} from '../../shared/ui';
import type { Schemas } from '../../shared/api/client';
import { getBidForConversation, listBidMessages, sendBidMessage } from './messagingApi';
import { mergeMessages } from './mergeMessages';

export default function BidConversationPage({ buyer = false }: { buyer?: boolean }) {
  const { bidId = '', requestId } = useParams();
  const { user } = useAuth();
  const load = useCallback(async (signal: AbortSignal) => {
    const bid = await getBidForConversation(bidId, signal);
    const page = await listBidMessages(bidId, undefined, signal);
    return { bid, page };
  }, [bidId]);
  // New messages and bid changes arrive without reloading (polling while the tab is visible).
  const { resource, reload, refresh } = useLoad(load, { liveMs: 6000 });
  const [messages, setMessages] = useState<Schemas['Message'][]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [content, setContent] = useState('');
  const [images, setImages] = useState<Schemas['MediaInput'][]>([]);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<unknown>();
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [selectedImage, setSelectedImage] = useState<Schemas['ImageRef']>();
  const dialog = useRef<HTMLDialogElement>(null);

  const seeded = useRef(false);
  useEffect(() => {
    seeded.current = false;
    setMessages([]);
  }, [bidId]);
  useEffect(() => {
    if (resource.status !== 'ready') return;
    const latest = resource.data.page;
    // A background refresh brings the newest page: merge it so "older" pages already loaded stay.
    setMessages((current) => mergeMessages(current, latest.items));
    if (!seeded.current) {
      seeded.current = true;
      setHasMore(latest.hasMore);
    }
  }, [resource]);
  useLiveNews(resource.status === 'ready' ? resource.data : undefined, (before, after) => {
    const seen = new Set(before.page.items.map(({ id }) => id));
    const fresh = after.page.items.filter(({ id, sender }) => !seen.has(id) && sender.id !== user?.id);
    return fresh.length ? [`${fresh[0]!.sender.displayName} vừa nhắn tin mới`] : [];
  });
  useEffect(() => {
    if (selectedImage) dialog.current?.showModal();
  }, [selectedImage]);

  async function loadOlder() {
    const first = messages[0];
    if (!first) return;
    setLoadingOlder(true);
    setError(undefined);
    try {
      const page = await listBidMessages(bidId, first.id);
      setMessages((current) => [...page.items, ...current]);
      setHasMore(page.hasMore);
    } catch (reason) {
      setError(reason);
    } finally {
      setLoadingOlder(false);
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    if (!content.trim() && images.length === 0) {
      setError('Tin nhắn cần có nội dung hoặc ít nhất một ảnh.');
      return;
    }
    setSending(true);
    try {
      await sendBidMessage(bidId, {
        ...(content.trim() ? { content: content.trim() } : {}),
        ...(images.length ? { images } : {}),
      });
      setContent('');
      setImages([]);
      refresh();
    } catch (reason) {
      setError(reason);
    } finally {
      setSending(false);
    }
  }

  const back = buyer ? `/mua-si/yeu-cau/${requestId}` : '/xuong/bao-gia';
  if (resource.status === 'loading') return <section className="mx-auto max-w-page px-4 py-8"><SkeletonGrid count={3} /></section>;
  if (resource.status === 'error') return <section className="mx-auto grid max-w-page gap-4 px-4 py-8"><ErrorBanner error={resource.error} onRetry={reload} /><ButtonLink to={back}>Quay lại</ButtonLink></section>;

  const { bid, page } = resource.data;
  if (buyer && requestId !== bid.quoteRequest.id) return <section className="mx-auto max-w-page px-4 py-8"><EmptyState title="Không tìm thấy báo giá trong yêu cầu này" action={<ButtonLink to={back}>Quay lại yêu cầu</ButtonLink>} /></section>;
  const current = bid.versions.find(({ isCurrent }) => isCurrent) ?? bid.versions[0];
  if (!current) return <section className="mx-auto max-w-page px-4 py-8"><EmptyState title="Báo giá chưa có phiên bản" action={<ButtonLink to={back}>Quay lại</ButtonLink>} /></section>;
  const readonlyReason = page.channel.readOnlyReason;

  return (
    <section className="mx-auto grid w-full max-w-page min-w-0 gap-5 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title={buyer ? 'Bàn bạc báo giá' : 'Báo giá và bàn bạc'}
        description={bid.quoteRequest.title}
        breadcrumbs={[{ label: 'Quay lại', to: back }]}
      />
      <WholesaleJourney
        current="bid"
        links={{ request: buyer ? `/mua-si/yeu-cau/${bid.quoteRequest.id}` : `/san-yeu-cau/${bid.quoteRequest.id}` }}
        note="Báo giá được bàn bạc riêng với hộ làm nghề. Người mua chốt báo giá trên trang quản lý yêu cầu."
      />
      <Card padded>
        <CardBody className="gap-2">
          <p><strong>{formatThousands(current.quantity)}</strong> chiếc · <strong>{formatVnd(current.unitPrice)}</strong> / chiếc · thành tiền {formatVnd(current.totalAmount)}</p>
          <p className="text-sm text-ink-muted">Hoàn thành {formatCalendarDate(current.completionDate)} · phiên bản {current.versionNo}</p>
          <LiveBadge className="w-fit" />
          <p className="text-sm">Trạng thái báo giá: {bid.status === 'SUBMITTED' ? 'Đã gửi' : bid.status === 'WITHDRAWN' ? 'Đã rút' : bid.status === 'ACCEPTED' ? 'Được chọn' : bid.status === 'REJECTED' ? 'Không được chọn' : 'Đã hủy'}</p>
          {bid.status === 'SUBMITTED' && !buyer && <ButtonLink variant="secondary" to={`/xuong/bao-gia/${bid.id}/sua`}>Sửa hoặc rút báo giá</ButtonLink>}
        </CardBody>
      </Card>
      <section className="grid min-w-0 gap-3" aria-label="Kênh bàn bạc">
        <h2 className="font-display text-xl font-semibold">Tin nhắn</h2>
        {hasMore && <Button variant="secondary" disabled={loadingOlder} onClick={() => void loadOlder()}>{loadingOlder ? 'Đang tải…' : 'Tải tin cũ hơn'}</Button>}
        {messages.length ? (
          <ol className="grid min-w-0 gap-3">
            {messages.map((message) => (
              <Card as="li" key={message.id}>
                <CardBody className="gap-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className="font-semibold">{message.sender.id === user?.id ? 'Bạn' : message.sender.displayName}</p>
                    <time className="text-xs text-ink-muted" dateTime={message.createdAt}>{formatDateTimeVN(message.createdAt)}</time>
                  </div>
                  {message.content && <p className="whitespace-pre-wrap break-words">{message.content}</p>}
                  {message.images.length > 0 && <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">{message.images.map((image) => <li key={image.id}><button type="button" className="block h-32 w-full overflow-hidden rounded-control focus-visible:shadow-focus" aria-label="Mở ảnh lớn" onClick={() => setSelectedImage(image)}><ImageFrame image={image} variant="thumb" alt={image.alt ?? 'Ảnh trong tin nhắn'} /></button></li>)}</ul>}
                </CardBody>
              </Card>
            ))}
          </ol>
        ) : <EmptyState title="Chưa có tin nhắn trong kênh này" />}
      </section>
      {error !== undefined && <ErrorBanner error={error} />}
      {page.channel.isOpen ? (
        <form className="grid min-w-0 gap-3" onSubmit={(event) => void send(event)}>
          <FormField label="Tin nhắn" hint="Tối đa 2.000 ký tự; có thể gửi ảnh mà không cần kèm chữ.">
            <Textarea maxLength={2000} value={content} onChange={(event) => setContent(event.target.value)} />
          </FormField>
          <ImageUploader
            label="Ảnh đính kèm"
            context="MESSAGE"
            value={images}
            onChange={setImages}
            onUploadingChange={setUploading}
            upload={uploadMedia}
            max={3}
            fallbackAlt="Ảnh trong kênh bàn bạc"
          />
          <div className="flex flex-wrap gap-2"><Button type="submit" disabled={sending || uploading}>{sending ? 'Đang gửi…' : 'Gửi tin nhắn'}</Button><ButtonLink variant="secondary" to={back}>Quay lại</ButtonLink></div>
        </form>
      ) : (
        <p className="rounded-control bg-paper-dark p-3 text-sm text-ink-muted">Kênh chỉ đọc{readonlyReason ? ` · ${readonlyReason}` : ''}.</p>
      )}
      <dialog ref={dialog} className="m-auto max-h-[90vh] max-w-[min(96vw,64rem)] rounded-card bg-paper p-4 shadow-dialog backdrop:bg-ink/60" onClose={() => setSelectedImage(undefined)}>
        {selectedImage && <div className="grid gap-3"><div className="max-h-[75vh] min-h-40"><ImageFrame image={selectedImage} variant="large" alt={selectedImage.alt ?? 'Ảnh trong tin nhắn'} /></div><Button onClick={() => dialog.current?.close()}>Đóng ảnh</Button></div>}
      </dialog>
    </section>
  );
}
