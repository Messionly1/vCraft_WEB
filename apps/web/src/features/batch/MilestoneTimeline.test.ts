import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { Schemas } from '../../shared/api/client';
import { MilestoneTimeline } from './MilestoneTimeline';

const milestone: Schemas['Milestone'] = {
  id: 'milestone',
  stageName: 'Chẻ nan',
  performedDate: '2026-11-23',
  description: 'Chẻ tre để làm nan quạt.',
  images: [],
  createdAt: '2026-11-23T10:00:00Z',
};

describe('MilestoneTimeline', () => {
  it('reserves a square fallback when evidence is missing', () => {
    const markup = renderToStaticMarkup(
      createElement(MilestoneTimeline, { milestones: [milestone] }),
    );

    expect(markup).toContain('aspect-square');
    expect(markup).toContain('Không tải được ảnh');
  });

  it('lazy-loads medium evidence and links to the large variant', () => {
    const image = {
      id: 'evidence',
      isPrivate: false,
      urls: {
        thumb: '/evidence-thumb.webp',
        medium: '/evidence-medium.webp',
        large: '/evidence-large.webp',
      },
    };
    const markup = renderToStaticMarkup(
      createElement(MilestoneTimeline, { milestones: [{ ...milestone, images: [image] }] }),
    );

    expect(markup).toContain('src="/evidence-medium.webp"');
    expect(markup).toContain('loading="lazy"');
    expect(markup).toContain('href="/evidence-large.webp"');
  });
});
