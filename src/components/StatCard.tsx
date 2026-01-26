import React from 'react';
import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cardHover, staggerItem } from '@/animations/variants';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
  variant?: 'default' | 'warning' | 'success' | 'danger';
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon: Icon,
  trend,
  className,
  variant = 'default'
}) => {
  const variantStyles = {
    default: 'bg-primary/10 text-primary',
    warning: 'bg-accent text-accent-foreground',
    success: 'bg-secondary text-secondary-foreground',
    danger: 'bg-destructive/10 text-destructive'
  };

  return (
    <motion.div
      variants={staggerItem}
      whileHover={cardHover}
      className={className}
    >
      <Card className="overflow-hidden">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">{title}</p>
              <p className="text-2xl font-bold mt-1">{value}</p>
              {trend && (
                <p className={cn(
                  'text-xs mt-1',
                  trend.isPositive ? 'text-secondary-foreground' : 'text-destructive'
                )}>
                  {trend.isPositive ? '+' : ''}{trend.value}% from last period
                </p>
              )}
            </div>
            <div className={cn('p-3 rounded-full', variantStyles[variant])}>
              <Icon className="h-6 w-6" />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};
