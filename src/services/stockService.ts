import { supabase } from '@/integrations/supabase/client';
import { StockMovement, StockMovementType } from '@/types/database';

interface CreateMovementData {
  productId: string;
  type: StockMovementType;
  quantity: number;
  notes?: string;
}

export const stockService = {
  async getMovements(productId?: string): Promise<StockMovement[]> {
    let query = supabase
      .from('stock_movements')
      .select('*, product:products(*)')
      .order('created_at', { ascending: false });
    
    if (productId) {
      query = query.eq('product_id', productId);
    }
    
    const { data, error } = await query;
    
    if (error) throw error;
    return (data || []) as unknown as StockMovement[];
  },

  async createMovement(data: CreateMovementData, userId: string): Promise<StockMovement> {
    // Get current product quantity
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('quantity')
      .eq('id', data.productId)
      .single();
    
    if (productError) throw productError;
    
    const currentQuantity = product.quantity;
    let newQuantity: number;
    
    if (data.type === 'IN') {
      newQuantity = currentQuantity + data.quantity;
    } else {
      newQuantity = currentQuantity - data.quantity;
      if (newQuantity < 0) {
        throw new Error('Cannot reduce stock below zero');
      }
    }
    
    // Update product quantity
    const { error: updateError } = await supabase
      .from('products')
      .update({ quantity: newQuantity })
      .eq('id', data.productId);
    
    if (updateError) throw updateError;
    
    // Create stock movement record
    const { data: movement, error: movementError } = await supabase
      .from('stock_movements')
      .insert({
        product_id: data.productId,
        type: data.type,
        quantity: data.quantity,
        notes: data.notes || null,
        user_id: userId
      })
      .select()
      .single();
    
    if (movementError) throw movementError;
    
    return movement as unknown as StockMovement;
  },

  async getInventoryValue(): Promise<number> {
    const { data, error } = await supabase
      .from('products')
      .select('quantity, cost_price');
    
    if (error) throw error;
    
    return (data || []).reduce(
      (sum, product) => sum + Number(product.quantity) * Number(product.cost_price),
      0
    );
  }
};
