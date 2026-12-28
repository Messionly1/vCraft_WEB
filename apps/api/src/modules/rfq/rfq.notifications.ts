const formatQuantity = (quantity: number) => quantity.toLocaleString('vi-VN');

// Workshop names often start with "Xưởng" already, so they are used as is (SRS §8, NTF-11, NTF-12).
export const rfqNotificationSummaries = {
  newMatchingRequest(title: string, quantity: number): string {
    return `Có yêu cầu mới phù hợp với xưởng của bạn: ${title}, ${formatQuantity(quantity)} chiếc`;
  },
  requestExpired(title: string): string {
    return `Yêu cầu ${title} đã hết hạn`;
  },
  requestCancelledByBuyer(title: string): string {
    return `Yêu cầu ${title} đã bị người mua hủy`;
  },
  bidAccepted(title: string, quantity: number): string {
    return `Báo giá của bạn cho ${title} đã được chọn: ${formatQuantity(quantity)} chiếc`;
  },
  bidRejected(title: string): string {
    return `Báo giá của bạn cho ${title} không được chọn`;
  },
  allotmentStarted(showroomName: string, title: string, firstStart: boolean): string {
    return firstStart
      ? `${showroomName} đã bắt đầu sản xuất phần việc của ${title}; yêu cầu đã chuyển sang Đang sản xuất`
      : `${showroomName} đã bắt đầu sản xuất phần việc của ${title}`;
  },
  requestInProduction(title: string): string {
    return `Yêu cầu ${title} đã chuyển sang Đang sản xuất`;
  },
  allotmentHandedOver(showroomName: string, quantity: number, title: string): string {
    return `${showroomName} báo đã bàn giao ${formatQuantity(quantity)} chiếc của ${title}. Vui lòng xác nhận khi nhận hàng`;
  },
  deliveryConfirmed(title: string, requestDelivered: boolean): string {
    return requestDelivered
      ? `Người mua đã xác nhận nhận hàng phần việc của ${title}; yêu cầu đã hoàn tất giao hàng`
      : `Người mua đã xác nhận nhận hàng phần việc của ${title}`;
  },
  requestCancelledByAdmin(title: string, reason: string): string {
    return `Yêu cầu ${title} đã bị Ban quản lý hủy. Lý do: ${reason}`;
  },
  requestDelivered(title: string): string {
    return `Yêu cầu ${title} đã hoàn tất giao hàng`;
  },
};
