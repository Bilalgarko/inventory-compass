import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productService, categoryService } from '@/services/productService';
import { Product } from '@/types/database';
import { useToast } from '@/hooks/use-toast';

export const useProducts = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const productsQuery = useQuery({
    queryKey: ['products'],
    queryFn: productService.getAll
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: categoryService.getAll
  });

  const lowStockQuery = useQuery({
    queryKey: ['products', 'lowStock'],
    queryFn: productService.getLowStock
  });

  const createMutation = useMutation({
    mutationFn: (product: Omit<Product, 'id' | 'created_at' | 'updated_at' | 'category'>) =>
      productService.create(product),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast({ title: 'Success', description: 'Product created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...product }: Partial<Product> & { id: string }) =>
      productService.update(id, product),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast({ title: 'Success', description: 'Product updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: productService.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast({ title: 'Success', description: 'Product deleted successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  });

  return {
    products: productsQuery.data || [],
    categories: categoriesQuery.data || [],
    lowStockProducts: lowStockQuery.data || [],
    isLoading: productsQuery.isLoading,
    isError: productsQuery.isError,
    createProduct: createMutation.mutate,
    updateProduct: updateMutation.mutate,
    deleteProduct: deleteMutation.mutate,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending
  };
};
