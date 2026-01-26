import { supabase } from '@/integrations/supabase/client';
import { Sale, SaleItem, CartItem, PaymentMethod } from '@/types/database';

interface CreateSaleData {
  items: CartItem[];
  discount: number;
  taxRate: number;
  paymentMethod: PaymentMethod;
  notes?: string;
}

export const salesService = {
  async getAll(startDate?: string, endDate?: string): Promise<Sale[]> {
    let query = supabase
      .from('sales')
      .select('*, sale_items(*)')
      .order('created_at', { ascending: false });
    
    if (startDate) {
      query = query.gte('created_at', startDate);
    }
    if (endDate) {
      query = query.lte('created_at', endDate);
    }
    
    const { data, error } = await query;
    
    if (error) throw error;
    return (data || []) as Sale[];
  },

  async getById(id: string): Promise<Sale | null> {
    const { data, error } = await supabase
      .from('sales')
      .select('*, sale_items(*)')
      .eq('id', id)
      .maybeSingle();
    
    if (error) throw error;
    return data as Sale | null;
  },

  async getTodaySales(): Promise<Sale[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const { data, error } = await supabase
      .from('sales')
      .select('*, sale_items(*)')
      .gte('created_at', today.toISOString())
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return (data || []) as Sale[];
  },

  async create(saleData: CreateSaleData, userId: string): Promise<Sale> {
    const subtotal = saleData.items.reduce(
      (sum, item) => sum + item.product.selling_price * item.quantity,
      0
    );
    const tax = subtotal * (saleData.taxRate / 100);
    const totalAmount = subtotal - saleData.discount + tax;
    
    // Generate receipt number
    const receiptNumber = `RCP-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
    
    // Create sale
    const { data: sale, error: saleError } = await supabase
      .from('sales')
      .insert({
        user_id: userId,
        subtotal,
        discount: saleData.discount,
        tax,
        total_amount: totalAmount,
        payment_method: saleData.paymentMethod,
        notes: saleData.notes || null,
        receipt_number: receiptNumber
      })
      .select()
      .single();
    
    if (saleError) throw saleError;
    
    // Create sale items
    const saleItems = saleData.items.map(item => ({
      sale_id: sale.id,
      product_id: item.product.id,
      product_name: item.product.name,
      quantity: item.quantity,
      unit_price: item.product.selling_price,
      subtotal: item.product.selling_price * item.quantity
    }));
    
    const { error: itemsError } = await supabase
      .from('sale_items')
      .insert(saleItems);
    
    if (itemsError) throw itemsError;
    
    // Update product quantities and create stock movements
    for (const item of saleData.items) {
      // Update quantity
      const { error: updateError } = await supabase
        .from('products')
        .update({ quantity: item.product.quantity - item.quantity })
        .eq('id', item.product.id);
      
      if (updateError) throw updateError;
      
      // Create stock movement
      const { error: movementError } = await supabase
        .from('stock_movements')
        .insert({
          product_id: item.product.id,
          type: 'SALE',
          quantity: item.quantity,
          reference_id: sale.id,
          user_id: userId,
          notes: `Sale: ${receiptNumber}`
        });
      
      if (movementError) throw movementError;
    }
    
    return sale as Sale;
  },

  async getSalesStats(startDate?: string, endDate?: string) {
    const sales = await this.getAll(startDate, endDate);
    
    const totalSales = sales.reduce((sum, sale) => sum + Number(sale.total_amount), 0);
    const totalTransactions = sales.length;
    const averageOrderValue = totalTransactions > 0 ? totalSales / totalTransactions : 0;
    
    return {
      totalSales,
      totalTransactions,
      averageOrderValue
    };
  }
};
