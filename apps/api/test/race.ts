/**
 * Chạy hai thao tác đồng thời, lặp tuần tự `n` lần để tái hiện race ổn định mà không làm cạn pool DB.
 * Mỗi phần tử kết quả ứng với một lần đua `[opA, opB]`.
 */
export async function race<A, B>(
  n: number,
  opA: (iteration: number) => Promise<A>,
  opB: (iteration: number) => Promise<B>,
): Promise<Array<readonly [A, B]>> {
  if (!Number.isInteger(n) || n < 1) throw new RangeError('n must be a positive integer');
  const results: Array<readonly [A, B]> = [];
  for (let iteration = 0; iteration < n; iteration++) {
    results.push(await Promise.all([opA(iteration), opB(iteration)]));
  }
  return results;
}
