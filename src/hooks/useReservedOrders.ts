import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reservedOrderService, OrderStatus } from '@/services/reservedOrderService';
import { CartItem } from '@/types/database';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';

interface CreateOrderParams {
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  notes?: string;
  due_date?: string;
  items: CartItem[];
  discount: number;
  taxRate: number;
}

export const useReservedOrders = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const ordersQuery = useQuery({
    queryKey: ['reserved_orders'],
    queryFn: reservedOrderService.getAll,
  });

  const createMutation = useMutation({
    mutationFn: (params: CreateOrderParams) => {
      if (!user) throw new Error('User not authenticated');
      return reservedOrderService.create(params, user.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reserved_orders'] });
      toast({ title: 'Success', description: 'Order reserved successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      reservedOrderService.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reserved_orders'] });
      toast({ title: 'Success', description: 'Order status updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: any }) =>
      reservedOrderService.update(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reserved_orders'] });
      toast({ title: 'Success', description: 'Order updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => reservedOrderService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reserved_orders'] });
      toast({ title: 'Success', description: 'Order deleted' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  return {
    orders: ordersQuery.data || [],
    isLoading: ordersQuery.isLoading,
    createOrder: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateStatus: updateStatusMutation.mutateAsync,
    updateOrder: updateMutation.mutateAsync,
    deleteOrder: deleteMutation.mutateAsync,
  };
};
