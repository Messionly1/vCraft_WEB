export const bidNotificationSummaries = {
  submitted(showroomName: string, requestTitle: string): string {
    return `${showroomName} vừa gửi báo giá cho yêu cầu ${requestTitle}`;
  },
  revised(showroomName: string, versionNo: number, requestTitle: string): string {
    return `${showroomName} đã cập nhật báo giá (phiên bản ${versionNo}) cho ${requestTitle}`;
  },
  withdrawn(showroomName: string, requestTitle: string): string {
    return `${showroomName} đã rút báo giá cho ${requestTitle}`;
  },
  /** NTF-05: "{tên người gửi} gửi tin nhắn về {tiêu đề}" (SRS §NTF) */
  message(senderName: string, requestTitle: string): string {
    return `${senderName} gửi tin nhắn về ${requestTitle}`;
  },
};
