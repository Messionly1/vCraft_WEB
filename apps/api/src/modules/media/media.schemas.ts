import { MediaContext } from '@prisma/client';
import { z } from 'zod';

export const uploadSchema = z.object({
  context: z.enum(MediaContext, { error: 'Ngữ cảnh tải tệp không hợp lệ.' }),
  files: z.array(z.custom<Express.Multer.File>()).min(1, 'Vui lòng chọn ít nhất một tệp.'),
});
