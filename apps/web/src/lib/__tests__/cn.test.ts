import { describe, it, expect } from 'vitest';
import { cn } from '../cn';

describe('cn utility', () => {
  it('joins simple class names', () => {
    expect(cn('a', 'b')).toBe('a b');
  });

  it('deduplicates and merges Tailwind classes', () => {
    // twMerge should resolve conflicting spacing utilities
    const result = cn('p-2 p-4', 'text-center');
    expect(result).toBe('p-4 text-center');
  });

  it('ignores falsy values and arrays', () => {
    expect(cn('a', false && 'b', ['c', null])).toBe('a c');
  });
});
