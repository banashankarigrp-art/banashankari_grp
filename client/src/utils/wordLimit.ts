export const MAX_REQUIREMENTS_WORDS = 500;

export const countWords = (text: string): number => {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
};

export const enforceWordLimit = (
  text: string,
  maxWords: number = MAX_REQUIREMENTS_WORDS
): string => {
  const trimmed = text.trim();
  if (!trimmed) return text;
  const words = trimmed.split(/\s+/);
  if (words.length <= maxWords) return text;
  return words.slice(0, maxWords).join(' ');
};
