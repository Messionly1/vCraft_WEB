// Quyền xem ảnh hồ sơ xét duyệt (ảnh xưởng, giấy chứng nhận): chủ hồ sơ và Admin
// (FR-MEDIA-08, BRULE-06, design §7.5). Ảnh gắn với một lần nộp (`ArtisanProfileSubmission`),
// nên chủ hồ sơ xem được ảnh của mọi lần nộp của mình. Nạp file này là đăng ký resolver.
import { registerAccessResolver, type AccessResolver } from '../media';
import { findSubmissionOwnerId } from './adm.repository';

export const canViewProfileImage: AccessResolver = async (viewer, submissionId) => {
  if (!viewer) return false;
  if (viewer.role === 'ADMIN') return true;
  return (await findSubmissionOwnerId(submissionId)) === viewer.id;
};

registerAccessResolver('PROFILE_WORKSHOP', canViewProfileImage);
registerAccessResolver('PROFILE_CERTIFICATE', canViewProfileImage);
