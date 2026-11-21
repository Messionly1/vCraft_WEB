import { describe, expect, it } from 'vitest';
import { toCurrentUser, type UserForResponse } from './auth.mapper';

const user: UserForResponse = {
  id: 'owner',
  email: 'artisan@example.test',
  phone: null,
  displayName: 'Artisan',
  role: 'ARTISAN',
  mustChangePassword: false,
  status: 'ACTIVE',
  artisanProfile: null,
  showroom: { id: 'showroom', slug: 'fans' },
};

describe('CurrentUser artisan fields', () => {
  it('omits artisan fields for a missing profile and showroom fields for unapproved artisans', () => {
    expect(toCurrentUser(user)).not.toHaveProperty('artisanProfileStatus');
    for (const status of ['PENDING', 'REJECTED'] as const) {
      const dto = toCurrentUser({ ...user, artisanProfile: { status } });
      expect(dto.artisanProfileStatus).toBe(status);
      expect(dto).not.toHaveProperty('showroomId');
      expect(dto).not.toHaveProperty('showroomSlug');
    }
  });

  it('exposes the approved showroom ID and its slug only when present', () => {
    const approved = { ...user, artisanProfile: { status: 'APPROVED' as const } };
    expect(toCurrentUser({ ...approved, showroom: null })).not.toHaveProperty('showroomId');
    const draft = toCurrentUser({ ...approved, showroom: { id: 'showroom', slug: null } });
    expect(draft.showroomId).toBe('showroom');
    expect(draft).not.toHaveProperty('showroomSlug');
    expect(toCurrentUser(approved)).toMatchObject({ showroomId: 'showroom', showroomSlug: 'fans' });
  });
});
