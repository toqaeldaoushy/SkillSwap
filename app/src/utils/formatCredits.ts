export const formatCredits = (value: number | null | undefined): string => {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return '0';
  return num.toLocaleString('en-US');
};
