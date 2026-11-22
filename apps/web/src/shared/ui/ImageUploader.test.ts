import {
  Children,
  isValidElement,
  type ChangeEvent,
  type DragEvent,
  type ElementType,
  type ReactNode,
} from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { Schemas } from '../api/client';
import type { UploadFn } from '../api/media';
import { Button } from './Button';
import { FormField } from './FormField';
import { ImageUploader, type ImageUploaderProps } from './ImageUploader';

const hooks = vi.hoisted(() => ({
  slots: [] as unknown[],
  cursor: 0,
  effects: [] as (() => void)[],
}));

// The web suite runs in Node. Render the component's element tree and invoke its event handlers.
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  useId: () => `id-${hooks.cursor++}`,
  useRef(initial: unknown) {
    const index = hooks.cursor++;
    return (hooks.slots[index] ??= { current: initial });
  },
  useState(initial: unknown) {
    const index = hooks.cursor++;
    if (!(index in hooks.slots))
      hooks.slots[index] = typeof initial === 'function' ? initial() : initial;
    return [hooks.slots[index], (value: unknown) => (hooks.slots[index] = value)];
  },
  useCallback: (callback: unknown) => callback,
  useEffect(effect: () => void, dependencies: unknown[]) {
    const index = hooks.cursor++;
    const previous = hooks.slots[index] as unknown[] | undefined;
    if (
      !previous ||
      dependencies.some((value, position) => !Object.is(value, previous[position]))
    ) {
      hooks.slots[index] = dependencies;
      hooks.effects.push(effect);
    }
  },
}));

interface ElementProps {
  children?: ReactNode;
  label?: string;
  'aria-label'?: string;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  onClick?: () => void;
  onDragStart?: (event: DragEvent) => void;
  onDragOver?: (event: DragEvent) => void;
  onDrop?: (event: DragEvent) => void;
}

function elements(node: ReactNode, type: ElementType): ElementProps[] {
  const result: ElementProps[] = [];
  Children.forEach(node, (child) => {
    if (!isValidElement<ElementProps>(child)) return;
    if (child.type === type) result.push(child.props);
    result.push(...elements(child.props.children, type));
  });
  return result;
}

function setup(overrides: Partial<ImageUploaderProps> = {}) {
  hooks.slots = [];
  const props: ImageUploaderProps = {
    context: 'PRODUCT',
    value: [],
    max: 3,
    onChange: vi.fn(),
    ...overrides,
  };

  function render(changes: Partial<ImageUploaderProps> = {}) {
    Object.assign(props, changes);
    hooks.cursor = 0;
    hooks.effects = [];
    const tree = ImageUploader(props);
    for (const effect of hooks.effects) effect();
    return tree;
  }

  function select(...files: File[]) {
    const input = elements(render(), 'input')[0];
    input?.onChange?.({
      currentTarget: { files, value: '' },
    } as unknown as ChangeEvent<HTMLInputElement>);
  }

  return { render, select };
}

function imageFile(name: string) {
  return new File(['image'], name, { type: 'image/png' });
}

function pendingUpload() {
  let resolve!: (results: Schemas['UploadFileResult'][]) => void;
  const promise = new Promise<Schemas['UploadFileResult'][]>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function dragEvent(files: File[]) {
  const dataTransfer = {
    types: files.length ? ['Files'] : ['text/plain'],
    files,
    dropEffect: 'none',
    setData: vi.fn(),
  };
  const preventDefault = vi.fn();
  return {
    event: { dataTransfer, preventDefault } as unknown as DragEvent,
    dataTransfer,
    preventDefault,
  };
}

describe('ImageUploader', () => {
  it('reports upload and failure count changes without emitting incomplete images', async () => {
    const onStateChange = vi.fn();
    const onChange = vi.fn();
    const result = pendingUpload();
    let progress: Parameters<UploadFn>[2] | undefined;
    const upload: UploadFn = (_files, _context, callback) => {
      progress = callback;
      return result.promise;
    };
    const { render, select } = setup({ upload, onStateChange, onChange });

    select(imageFile('good.png'), imageFile('bad.png'));
    progress?.(50, 100);
    expect(onStateChange.mock.calls).toEqual([[{ uploading: 2, failed: 0 }]]);
    expect(onChange).not.toHaveBeenCalled();

    result.resolve([
      {
        fileName: 'good.png',
        ok: true,
        media: { id: 'good', kind: 'IMAGE', sizeBytes: 5, originalName: 'good.png' },
      },
      { fileName: 'bad.png', ok: false },
    ]);
    await result.promise;
    expect(onChange.mock.calls).toEqual([[[{ mediaId: 'good' }]]]);
    expect(onStateChange).toHaveBeenLastCalledWith({ uploading: 0, failed: 1 });

    const tree = render({ value: [{ mediaId: 'good' }] });
    elements(tree, Button)
      .find((button) => button['aria-label'] === 'Xóa ảnh 2')
      ?.onClick?.();
    expect(onStateChange.mock.calls).toEqual([
      [{ uploading: 2, failed: 0 }],
      [{ uploading: 0, failed: 1 }],
      [{ uploading: 0, failed: 0 }],
    ]);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('allows a replacement for a failed upload while counting saved and uploading images', async () => {
    const firstResult = pendingUpload();
    const replacementResult = pendingUpload();
    const upload = vi
      .fn<UploadFn>()
      .mockReturnValueOnce(firstResult.promise)
      .mockReturnValueOnce(replacementResult.promise);
    const { select } = setup({ upload, max: 2, value: [{ mediaId: 'saved' }] });
    const replacement = imageFile('replacement.png');

    select(imageFile('failed.png'));
    select(replacement);
    expect(upload).toHaveBeenCalledTimes(1);

    firstResult.resolve([{ fileName: 'failed.png', ok: false }]);
    await firstResult.promise;
    select(replacement, imageFile('extra.png'));
    expect(upload).toHaveBeenCalledTimes(2);
    expect(upload.mock.calls[1]?.[0]).toEqual([replacement]);
    replacementResult.resolve([]);
    await replacementResult.promise;
  });

  it('accepts file drops on thumbnails and preserves thumbnail reordering', async () => {
    const onChange = vi.fn();
    const upload = vi.fn<UploadFn>().mockResolvedValue([]);
    const { render } = setup({
      upload,
      onChange,
      value: [{ mediaId: 'first' }, { mediaId: 'second' }],
    });
    const tree = render();
    const [first, second] = elements(tree, 'li');
    const file = imageFile('dropped.png');
    const external = dragEvent([file]);

    first?.onDragOver?.(external.event);
    first?.onDrop?.(external.event);
    expect(external.preventDefault).toHaveBeenCalledTimes(2);
    expect(external.dataTransfer.dropEffect).toBe('copy');
    expect(upload).toHaveBeenCalledExactlyOnceWith(
      [file],
      'PRODUCT',
      expect.any(Function),
      expect.any(AbortSignal),
    );
    expect(onChange).not.toHaveBeenCalled();

    const internal = dragEvent([]);
    elements(first?.children, 'div')[0]?.onDragStart?.(internal.event);
    second?.onDragOver?.(internal.event);
    second?.onDrop?.(internal.event);
    expect(internal.dataTransfer.dropEffect).toBe('move');
    expect(onChange).toHaveBeenCalledExactlyOnceWith([{ mediaId: 'second' }, { mediaId: 'first' }]);
    await upload.mock.results[0]?.value;
  });

  it('keeps an uploading image ahead of a surviving saved image when the parent removes an earlier image', async () => {
    const result = pendingUpload();
    const onChange = vi.fn();
    const { render, select } = setup({
      upload: () => result.promise,
      onChange,
      value: [{ mediaId: 'first' }],
    });
    select(imageFile('uploading.png'));
    render({ value: [{ mediaId: 'first' }, { mediaId: 'last' }] });
    render({ value: [{ mediaId: 'last' }] });

    result.resolve([
      {
        fileName: 'uploading.png',
        ok: true,
        media: { id: 'uploaded', kind: 'IMAGE', sizeBytes: 5, originalName: 'uploading.png' },
      },
    ]);
    await result.promise;
    expect(onChange).toHaveBeenCalledExactlyOnceWith([
      { mediaId: 'uploaded' },
      { mediaId: 'last' },
    ]);
  });

  it('labels each alt field by its current image position', () => {
    const { render } = setup({ value: [{ mediaId: 'first' }, { mediaId: 'second' }] });
    expect(elements(render(), FormField).map(({ label }) => label)).toEqual([
      'Mô tả ảnh 1',
      'Mô tả ảnh 2',
    ]);
  });
});
