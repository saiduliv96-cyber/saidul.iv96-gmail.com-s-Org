/**
 * Formats a customer name in Title Case as the user types:
 * - First character of the input and after every space becomes uppercase
 * - Subsequent characters within each word become lowercase
 * - Preserves spaces (including trailing spaces while typing) and non-Latin characters (e.g. Bengali)
 */
export function formatCustomerNameTitleCase(value: string): string {
  if (!value) return '';
  return value.replace(/(\S+)/g, (word) => {
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  });
}

export function applyTitleCaseOnInput(
  target: HTMLInputElement,
  setter: (formatted: string) => void
): void {
  const raw = target.value;
  const start = target.selectionStart;
  const end = target.selectionEnd;
  const formatted = formatCustomerNameTitleCase(raw);
  setter(formatted);

  if (
    start !== null &&
    end !== null &&
    formatted.length === raw.length
  ) {
    requestAnimationFrame(() => {
      if (document.activeElement === target) {
        try {
          target.setSelectionRange(start, end);
        } catch {
          // ignore selection errors
        }
      }
    });
  }
}
