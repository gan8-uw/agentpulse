/** "1 report", "3 reports". Pass `many` for irregular plurals. */
export function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}
