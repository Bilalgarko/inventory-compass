import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { salesService } from '@/services/salesService';
import { CartItem, PaymentMethod } from '@/types/database';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';

interface CreateSaleParams {
  items: CartItem[];
  discount: number;
  taxRate: number;
  paymentMethod: PaymentMethod;
  notes?: string;
}

export const useSales = (startDate?: string, endDate?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const salesQuery = useQuery({
    queryKey: ['sales', startDate, endDate],
    queryFn: () => salesService.getAll(startDate, endDate)
  });

  const todaySalesQuery = useQuery({
    queryKey: ['sales', 'today'],
    queryFn: salesService.getTodaySales
  });

  const statsQuery = useQuery({
    queryKey: ['sales', 'stats', startDate, endDate],
    queryFn: () => salesService.getSalesStats(startDate, endDate)
  });

  const createMutation = useMutation({
    mutationFn: (params: CreateSaleParams) => {
      if (!user) throw new Error('User not authenticated');
      return salesService.create(params, user.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast({ title: 'Success', description: 'Sale completed successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  });

  return {
    sales: salesQuery.data || [],
    todaySales: todaySalesQuery.data || [],
    stats: statsQuery.data,
    isLoading: salesQuery.isLoading,
    createSale: createMutation.mutateAsync,
    isCreating: createMutation.isPending
  };
};
