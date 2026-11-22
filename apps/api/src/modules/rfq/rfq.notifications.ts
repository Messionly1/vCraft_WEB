export const rfqNotificationSummaries = {
  newMatchingRequest(title: string, quantity: number): string {
    return `Có yêu cầu mới phù hợp với xưởng của bạn: ${title}, ${quantity} chiếc`;
  },
  requestExpired(title: string): string {
    return `Yêu cầu ${title} đã hết hạn`;
  },
};
