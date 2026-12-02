import React from 'react';
import {
  Briefcase,
  Car,
  Film,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  MoreHorizontal,
  Receipt,
  ShoppingBag,
  Utensils,
  Wallet,
} from 'lucide-react';
import { CATEGORY_MAP } from '../../constants/categories';
import { CategoryName } from '../../types/finance';

const ICON_MAP: Record<CategoryName, React.FC<{ className?: string }>> = {
  Food: Utensils,
  Travel: Car,
  Shopping: ShoppingBag,
  Bills: Receipt,
  Education: GraduationCap,
  Entertainment: Film,
  Health: HeartPulse,
  Rent: Home,
  Salary: Wallet,
  Freelance: Laptop,
  Business: Briefcase,
  Other: MoreHorizontal,
};

interface CategoryBadgeProps {
  category: CategoryName;
  size?: 'sm' | 'md';
  showLabel?: boolean;
}

export const CategoryIcon: React.FC<CategoryBadgeProps> = ({
  category,
  size = 'md',
  showLabel = false,
}) => {
  const meta = CATEGORY_MAP[category] ?? CATEGORY_MAP.Other;
  const Icon = ICON_MAP[category] ?? MoreHorizontal;
  const boxSize = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-10 w-10 rounded-xl';
  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  if (showLabel) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${meta.bgClass} ${meta.textClass}`}
      >
        <Icon className="h-3.5 w-3.5" />
        {category}
      </span>
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center ${boxSize} ${meta.bgClass} ${meta.textClass}`}
      aria-hidden="true"
    >
      <Icon className={iconSize} />
    </div>
  );
};
