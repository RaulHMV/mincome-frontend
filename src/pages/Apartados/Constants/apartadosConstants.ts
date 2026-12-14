import {
  Car,
  Gamepad2,
  Gift,
  GraduationCap,
  Heart,
  Home,
  Laptop,
  PiggyBank,
  Plane,
  ShieldCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { GoalIcon } from '../../../types';
import type { GoalIconOption } from '../types/apartados.types';

export const MAX_GOALS = 10;
export const MAX_GOAL_NAME_LENGTH = 60;

export const GOAL_ICON_MAP: Record<GoalIcon, LucideIcon> = {
  ahorro: PiggyBank,
  home: Home,
  shield: ShieldCheck,
  travel: Plane,
  plane: Plane,
  car: Car,
  tech: Laptop,
  laptop: Laptop,
  leisure: Gamepad2,
  education: GraduationCap,
  health: Heart,
  gift: Gift,
  heart: Heart,
};

export const AVAILABLE_GOAL_ICONS: GoalIconOption[] = [
  { id: 'ahorro', labelKey: 'icons.ahorro', icon: PiggyBank },
  { id: 'home', labelKey: 'icons.home', icon: Home },
  { id: 'shield', labelKey: 'icons.shield', icon: ShieldCheck },
  { id: 'travel', labelKey: 'icons.travel', icon: Plane },
  { id: 'car', labelKey: 'icons.car', icon: Car },
  { id: 'tech', labelKey: 'icons.tech', icon: Laptop },
  { id: 'leisure', labelKey: 'icons.leisure', icon: Gamepad2 },
  { id: 'education', labelKey: 'icons.education', icon: GraduationCap },
  { id: 'health', labelKey: 'icons.health', icon: Heart },
  { id: 'gift', labelKey: 'icons.gift', icon: Gift },
];
