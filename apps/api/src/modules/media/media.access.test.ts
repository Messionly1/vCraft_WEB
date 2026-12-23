import { randomUUID } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import type { AccessResolver } from './index';
import { decideMediaAccess } from './media.access';

const params = { mediaId: randomUUID(), variant: 'thumb' };
const uploader = { id: randomUUID(), role: 'BUYER' };
const admin = { id: randomUUID(), role: 'ADMIN' };
const quote = { ownerType: 'QUOTE_REQUEST', ownerId: randomUUID() } as const;
const news = { ownerType: 'NEWS', ownerId: randomUUID() } as const;
const image = {
  kind: 'IMAGE',
  visibility: 'PRIVATE',
  uploaderId: uploader.id,
  hasForeignKeyReference: false,
  attachments: [],
} as const;

describe('decideMediaAccess', () => {
  it.each([{ mediaId: 'invalid' }, { variant: 'original' }])(
    'denies malformed path params %o before looking up the asset',
    async (invalid) => {
      const findAsset = vi.fn(async () => null);
      await expect(
        decideMediaAccess({ ...params, ...invalid }, uploader, findAsset),
      ).resolves.toBeNull();
      expect(findAsset).not.toHaveBeenCalled();
    },
  );

  it('denies a missing asset', async () => {
    await expect(decideMediaAccess(params, uploader, async () => null)).resolves.toBeNull();
  });

  it.each([
    ['IMAGE', 'file'],
    ['PDF', 'thumb'],
    ['PDF', 'medium'],
    ['PDF', 'large'],
  ] as const)('denies a %s requested as %s even when it is public', async (kind, variant) => {
    await expect(
      decideMediaAccess({ ...params, variant }, undefined, async () => ({
        ...image,
        kind,
        visibility: 'PUBLIC',
      })),
    ).resolves.toBeNull();
  });

  it('allows a public image with shared caching without consulting its owner', async () => {
    const lookup = vi.fn(() => undefined);
    const asset = { ...image, visibility: 'PUBLIC' as const, attachments: [quote] };
    await expect(
      decideMediaAccess(params, undefined, async () => asset, lookup),
    ).resolves.toMatchObject({
      publicCache: true,
    });
    expect(lookup).not.toHaveBeenCalled();
  });

  it('allows only the uploader to read an unreferenced private asset', async () => {
    const findAsset = async () => image;
    await expect(decideMediaAccess(params, uploader, findAsset)).resolves.toMatchObject({
      publicCache: false,
    });
    await expect(decideMediaAccess(params, admin, findAsset)).resolves.toBeNull();
    await expect(decideMediaAccess(params, undefined, findAsset)).resolves.toBeNull();
  });

  it('denies the uploader when the asset only has a foreign key reference', async () => {
    const findAsset = async () => ({ ...image, hasForeignKeyReference: true });
    await expect(decideMediaAccess(params, uploader, findAsset)).resolves.toBeNull();
  });

  it('allows any matching owner resolver and does not grant the uploader a bypass', async () => {
    const reject = vi.fn<AccessResolver>(async () => false);
    const allowAdmin = vi.fn<AccessResolver>(async (viewer) => viewer?.role === 'ADMIN');
    const lookup = vi.fn((ownerType: string) =>
      ownerType === 'QUOTE_REQUEST' ? reject : allowAdmin,
    );
    const findAsset = async () => ({ ...image, attachments: [quote, news] });

    await expect(decideMediaAccess(params, admin, findAsset, lookup)).resolves.toMatchObject({
      publicCache: false,
    });
    expect(reject).toHaveBeenCalledWith(admin, quote.ownerId);
    expect(allowAdmin).toHaveBeenCalledWith(admin, news.ownerId);
    await expect(decideMediaAccess(params, uploader, findAsset, lookup)).resolves.toBeNull();
  });

  it('denies access when the attachment has no registered resolver', async () => {
    const findAsset = async () => ({ ...image, attachments: [quote] });
    await expect(
      decideMediaAccess(params, uploader, findAsset, () => undefined),
    ).resolves.toBeNull();
  });

  it('denies a failing resolver and continues to the next attachment', async () => {
    const failingResolver = vi.fn<AccessResolver>().mockRejectedValue(new Error('Unavailable'));
    const allow = vi.fn<AccessResolver>().mockResolvedValue(true);
    const lookup = (ownerType: string) => (ownerType === 'NEWS' ? allow : failingResolver);

    await expect(
      decideMediaAccess(params, admin, async () => ({ ...image, attachments: [quote] }), lookup),
    ).resolves.toBeNull();
    await expect(
      decideMediaAccess(
        params,
        admin,
        async () => ({ ...image, attachments: [quote, news] }),
        lookup,
      ),
    ).resolves.toMatchObject({ publicCache: true });
    expect(allow).toHaveBeenCalledWith(admin, news.ownerId);
  });

  it('keeps an authorized news image private when the anonymous resolver fails', async () => {
    const resolver = vi.fn<AccessResolver>(async (viewer) => {
      if (!viewer) throw new Error('Unavailable');
      return true;
    });
    const findAsset = async () => ({ ...image, attachments: [news] });

    await expect(
      decideMediaAccess(params, admin, findAsset, () => resolver),
    ).resolves.toMatchObject({
      publicCache: false,
    });
    expect(resolver).toHaveBeenCalledWith(undefined, news.ownerId);
  });

  it('does not recheck a private attachment for anonymous caching', async () => {
    const resolver = vi.fn<AccessResolver>(async (viewer) => viewer?.role === 'ADMIN');
    const findAsset = async () => ({ ...image, attachments: [quote] });

    await expect(
      decideMediaAccess(params, admin, findAsset, () => resolver),
    ).resolves.toMatchObject({
      publicCache: false,
    });
    expect(resolver).toHaveBeenCalledExactlyOnceWith(admin, quote.ownerId);
  });

  it('allows shared caching when a resolver also grants anonymous access', async () => {
    const resolver = vi.fn<AccessResolver>(async () => true);
    const findAsset = async () => ({ ...image, attachments: [news] });
    await expect(
      decideMediaAccess(params, admin, findAsset, () => resolver),
    ).resolves.toMatchObject({ publicCache: true });
    expect(resolver).toHaveBeenCalledWith(undefined, news.ownerId);
  });
});
