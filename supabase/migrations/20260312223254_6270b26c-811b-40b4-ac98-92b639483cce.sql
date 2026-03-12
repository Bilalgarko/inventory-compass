
-- Create order status enum
CREATE TYPE public.order_status AS ENUM ('pending', 'confirmed', 'fulfilled', 'cancelled');

-- Create reserved orders table
CREATE TABLE public.reserved_orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  customer_email TEXT,
  status order_status NOT NULL DEFAULT 'pending',
  notes TEXT,
  due_date TIMESTAMP WITH TIME ZONE,
  subtotal NUMERIC NOT NULL DEFAULT 0,
  discount NUMERIC NOT NULL DEFAULT 0,
  tax NUMERIC NOT NULL DEFAULT 0,
  total_amount NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create reserved order items table
CREATE TABLE public.reserved_order_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES public.reserved_orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id),
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price NUMERIC NOT NULL,
  subtotal NUMERIC NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.reserved_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reserved_order_items ENABLE ROW LEVEL SECURITY;

-- RLS policies for reserved_orders
CREATE POLICY "Authenticated users can view reserved_orders" ON public.reserved_orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can create reserved_orders" ON public.reserved_orders FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Staff and admins can update reserved_orders" ON public.reserved_orders FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'staff'::app_role));
CREATE POLICY "Only admins can delete reserved_orders" ON public.reserved_orders FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'staff'::app_role));

-- RLS policies for reserved_order_items
CREATE POLICY "Authenticated users can view reserved_order_items" ON public.reserved_order_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can create reserved_order_items" ON public.reserved_order_items FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM reserved_orders WHERE id = reserved_order_items.order_id AND user_id = auth.uid()));
CREATE POLICY "Staff and admins can update reserved_order_items" ON public.reserved_order_items FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'staff'::app_role));
CREATE POLICY "Staff and admins can delete reserved_order_items" ON public.reserved_order_items FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'staff'::app_role));

-- Add updated_at trigger
CREATE TRIGGER update_reserved_orders_updated_at BEFORE UPDATE ON public.reserved_orders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
