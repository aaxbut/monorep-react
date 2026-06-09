declare module 'tailwind-merge' {
  /**
   * Merge Tailwind CSS class strings, deduplicating and resolving conflicts.
   * Accepts the same variety of inputs as common class utilities.
   */
  export function twMerge(...classes: Array<string | number | boolean | null | undefined>): string;
  export default twMerge;
}
