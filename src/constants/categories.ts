import type { IconName } from '@/components/icon';
import type { Category } from '@/data/types';

/** How each trip category looks in the app (the API only knows the ids). */
export const CATEGORIES: { id: Category; label: string; icon: IconName; color: string; tint: string }[] = [
  { id: 'trek', label: 'Treks', icon: 'mountain', color: '#1F5EFF', tint: '#E8EEFF' },
  { id: 'weekend', label: 'Weekend', icon: 'calendar', color: '#E8590C', tint: '#FFF0E6' },
  { id: 'snow', label: 'Snow', icon: 'snowflake', color: '#0B7DB8', tint: '#E3F4FC' },
  { id: 'women', label: 'Women', icon: 'venus', color: '#C2255C', tint: '#FCE8F1' },
  { id: 'backpack', label: 'Backpack', icon: 'backpack', color: '#067A55', tint: '#E6F4EE' },
];
