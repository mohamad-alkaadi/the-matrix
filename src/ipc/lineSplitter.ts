/** Returns a chunk consumer that calls `onLine` once per newline-terminated line. */
export function createLineSplitter(
  onLine: (line: string) => void,
  maxLength: number,
): (chunk: string) => void {
  let pending = '';
  return (chunk: string): void => {
    pending += chunk;
    let end = pending.indexOf('\n');
    while (end >= 0) {
      if (end <= maxLength) onLine(pending.slice(0, end));
      pending = pending.slice(end + 1);
      end = pending.indexOf('\n');
    }
    if (pending.length > maxLength) pending = '';
  };
}
