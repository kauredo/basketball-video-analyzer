/**
 * The menu item a key moves focus to: up and down wrap, Home and End jump.
 * `index` is -1 when focus is on none of the items. Null means the key is not
 * a menu key, or there is nothing to focus.
 */
export function nextMenuIndex(key: string, index: number, length: number): number | null {
  if (length <= 0) return null;
  switch (key) {
    case "ArrowDown":
      return index < 0 ? 0 : (index + 1) % length;
    case "ArrowUp":
      return index < 0 ? length - 1 : (index - 1 + length) % length;
    case "Home":
      return 0;
    case "End":
      return length - 1;
    default:
      return null;
  }
}
