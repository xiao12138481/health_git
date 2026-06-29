import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  /*合并条件类名并去重 Tailwind 冲突样式*/
  return twMerge(clsx(inputs));
}
