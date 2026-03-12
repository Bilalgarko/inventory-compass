import { supabase } from '@/integrations/supabase/client';
import { CartItem } from '@/types/database';

export type OrderStatus = 'pending' | 'confirmed' | 'fulfilled' | 'cancelled';

export interface ReservedOrder {
  id: string;
  user_id: string;
  customer_name: string;
  customer_phone: string | null;
  customer_email: string | null;
  status: OrderStatus;
  notes: string | null;
  due_date: string | null;
  subtotal: number;
  discount: number;
  tax: number;
  total_amount: number;
  created_at: string;
  updated_at: string;
  reserved_order_items?: ReservedOrderItem[];
}

export interface ReservedOrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  created_at: string;
}

interface CreateReservedOrderData {
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  notes?: string;
  due_date?: string;
  items: CartItem[];
  discount: number;
  taxRate: number;
}

export const reservedOrderService = {
  async getAll(): Promise<ReservedOrder[]> {
    const { data, error } = await supabase
      .from('reserved_orders')
      .select('*, reserved_order_items(*)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []) as unknown as ReservedOrder[];
  },

  async create(orderData: CreateReservedOrderData, userId: string): Promise<ReservedOrder> {
    const subtotal = orderData.items.reduce(
      (sum, item) => sum + item.product.selling_price * item.quantity, 0
    );
    const tax = subtotal * (orderData.taxRate / 100);
    const totalAmount = subtotal - orderData.discount + tax;

    const { data: order, error: orderError } = await supabase
      .from('reserved_orders')
      .insert({
        user_id: userId,
        customer_name: orderData.customer_name,
        customer_phone: orderData.customer_phone || null,
        customer_email: orderData.customer_email || null,
        notes: orderData.notes || null,
        due_date: orderData.due_date || null,
        subtotal,
        discount: orderData.discount,
        tax,
        total_amount: totalAmount,
        status: 'pending' as OrderStatus,
      })
      .select()
      .single();

    if (orderError) throw orderError;

    const items = orderData.items.map(item => ({
      order_id: order.id,
      product_id: item.product.id,
      product_name: item.product.name,
      quantity: item.quantity,
      unit_price: item.product.selling_price,
      subtotal: item.product.selling_price * item.quantity,
    }));

    const { error: itemsError } = await supabase
      .from('reserved_order_items')
      .insert(items);

    if (itemsError) throw itemsError;

    return order as unknown as ReservedOrder;
  },

  async updateStatus(id: string, status: OrderStatus): Promise<void> {
    const { error } = await supabase
      .from('reserved_orders')
      .update({ status })
      .eq('id', id);

    if (error) throw error;
  },

  async update(id: string, updates: Partial<Pick<ReservedOrder, 'customer_name' | 'customer_phone' | 'customer_email' | 'notes' | 'due_date' | 'status'>>): Promise<void> {
    const { error } = await supabase
      .from('reserved_orders')
      .update(updates)
      .eq('id', id);

    if (error) throw error;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('reserved_orders')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },
};
