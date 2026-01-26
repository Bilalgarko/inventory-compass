import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { stockService } from '@/services/stockService';
import { StockMovementType } from '@/types/database';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';

interface CreateMovementParams {
  productId: string;
  type: StockMovementType;
  quantity: number;
  notes?: string;
}

export const useStock = (productId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const movementsQuery = useQuery({
    queryKey: ['stockMovements', productId],
    queryFn: () => stockService.getMovements(productId)
  });

  const inventoryValueQuery = useQuery({
    queryKey: ['inventoryValue'],
    queryFn: stockService.getInventoryValue
  });

  const createMovementMutation = useMutation({
    mutationFn: (params: CreateMovementParams) => {
      if (!user) throw new Error('User not authenticated');
      return stockService.createMovement(params, user.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stockMovements'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['inventoryValue'] });
      toast({ title: 'Success', description: 'Stock updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  });

  return {
    movements: movementsQuery.data || [],
    inventoryValue: inventoryValueQuery.data || 0,
    isLoading: movementsQuery.isLoading,
    createMovement: createMovementMutation.mutate,
    isCreating: createMovementMutation.isPending
  };
};
