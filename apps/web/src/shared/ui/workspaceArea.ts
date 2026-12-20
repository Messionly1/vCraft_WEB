// Khu làm việc của trang hiện tại (05-ui-spec §2.6), do AppLayout cung cấp. PageHeader dùng để
// thêm nhãn khu và triện màu; thẻ và nút lấy màu khu qua CSS (`[data-area]`, workspaceArea.css).
import { createContext, useContext } from 'react';

export type WorkspaceArea = 'xuong' | 'muasi' | 'dinh';

export const AREA_LABEL: Record<WorkspaceArea, string> = {
  xuong: 'Bàn xưởng · Khu nghệ nhân',
  muasi: 'Quầy buôn · Khu mua sỉ',
  dinh: 'Đình làng · Khu quản trị',
};

export const WorkspaceAreaContext = createContext<WorkspaceArea | undefined>(undefined);

export function useWorkspaceArea() {
  return useContext(WorkspaceAreaContext);
}
