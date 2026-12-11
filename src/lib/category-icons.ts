import {
  Briefcase,
  Car,
  Clapperboard,
  CreditCard,
  FileText,
  Gamepad2,
  Gift,
  GraduationCap,
  Heart,
  HeartPulse,
  Home,
  House,
  Laptop,
  MoreHorizontal,
  PawPrint,
  PiggyBank,
  Plane,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Store,
  TrendingUp,
  UtensilsCrossed,
  Zap,
  type LucideIcon,
} from 'lucide-react';

/**
 * Las claves de ícono que guarda la API (requerimientos-backend.md §7): las de
 * categorías son nombres de Lucide; las de apartados, las del selector de Apartados.
 */
const ICONS: Record<string, LucideIcon> = {
  'utensils-crossed': UtensilsCrossed,
  'shopping-cart': ShoppingCart,
  'shopping-bag': ShoppingBag,
  car: Car,
  zap: Zap,
  house: House,
  'graduation-cap': GraduationCap,
  'heart-pulse': HeartPulse,
  clapperboard: Clapperboard,
  'more-horizontal': MoreHorizontal,
  briefcase: Briefcase,
  store: Store,
  'file-text': FileText,
  'trending-up': TrendingUp,
  'rotate-ccw': RotateCcw,
  'paw-print': PawPrint,
  'credit-card': CreditCard,
  ahorro: PiggyBank,
  home: Home,
  shield: ShieldCheck,
  travel: Plane,
  tech: Laptop,
  leisure: Gamepad2,
  education: GraduationCap,
  health: Heart,
  gift: Gift,
};

/** El ícono de una clave de la API; uno genérico si no la conocemos. */
export function iconFor(key: string | null | undefined, fallback: LucideIcon = MoreHorizontal): LucideIcon {
  return (key && ICONS[key]) || fallback;
}
