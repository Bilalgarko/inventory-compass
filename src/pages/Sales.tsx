import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Plus, Minus, Trash2, ShoppingCart, Receipt, BookmarkPlus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { useProducts } from '@/hooks/useProducts';
import { useSales } from '@/hooks/useSales';
import { useReservedOrders } from '@/hooks/useReservedOrders';
import { Product, CartItem, PaymentMethod } from '@/types/database';
import { formatCurrency } from '@/utils/formatters';
import { useToast } from '@/hooks/use-toast';
import { ReceiptModal } from '@/components/ReceiptModal';
import { ReservedOrderModal } from '@/components/ReservedOrderModal';
import { ReservedOrdersList } from '@/components/ReservedOrdersList';
import { ReservedOrder } from '@/services/reservedOrderService';

const Sales: React.FC = () => {
  const { products, isLoading } = useProducts();
  const { createSale, isCreating } = useSales();
  const { orders, isLoading: ordersLoading, createOrder, isCreating: isCreatingOrder, updateStatus, updateOrder, deleteOrder } = useReservedOrders();
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [taxRate, setTaxRate] = useState(0.0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [reserveModalOpen, setReserveModalOpen] = useState(false);
  const [lastSale, setLastSale] = useState<any>(null);

  const filteredProducts = useMemo(() => {
    if (!searchQuery) return products.filter(p => p.quantity > 0);
    return products.filter(
      (product) =>
        product.quantity > 0 &&
        (product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.barcode?.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [products, searchQuery]);

  const [quantityInput, setQuantityInput] = useState<number>(1);

  const addToCart = (product: Product, qty: number = quantityInput) => {
    const quantity = Math.max(1, qty);
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      const currentQty = existing?.quantity || 0;
      const newQty = currentQty + quantity;

      if (newQty > product.quantity) {
        toast({
          title: 'Not enough stock',
          description: `Only ${product.quantity} items available (${currentQty} already in cart)`,
          variant: 'destructive',
        });
        return prev;
      }

      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: newQty } : item
        );
      }
      return [...prev, { product, quantity }];
    });
    setQuantityInput(1);
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
            const newQuantity = item.quantity + delta;
            if (newQuantity > item.product.quantity) {
              toast({
                title: 'Not enough stock',
                description: `Only ${item.product.quantity} items available`,
                variant: 'destructive',
              });
              return item;
            }
            return { ...item, quantity: Math.max(0, newQuantity) };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const subtotal = cart.reduce((sum, item) => sum + item.product.selling_price * item.quantity, 0);
  const tax = subtotal * (taxRate / 100);
  const total = subtotal - discount + tax;

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast({ title: 'Cart is empty', description: 'Add products to cart before checkout', variant: 'destructive' });
      return;
    }
    try {
      const sale = await createSale({ items: cart, discount, taxRate, paymentMethod });
      setLastSale({ ...sale, items: cart, subtotal, discount, tax, total });
      setReceiptModalOpen(true);
      setCart([]);
      setDiscount(0);
    } catch (error) {
      console.error('Checkout failed:', error);
    }
  };

  const handleReserveOrder = async (data: { customer_name: string; customer_phone?: string; customer_email?: string; notes?: string; due_date?: string }) => {
    if (cart.length === 0) {
      toast({ title: 'Cart is empty', description: 'Add products to cart before reserving', variant: 'destructive' });
      return;
    }
    try {
      await createOrder({ ...data, items: cart, discount, taxRate });
      setReserveModalOpen(false);
      setCart([]);
      setDiscount(0);
    } catch (error) {
      console.error('Reserve failed:', error);
    }
  };

  const handleFulfillOrder = async (order: ReservedOrder) => {
    // Load order items into cart for checkout
    if (!order.reserved_order_items) return;
    const newCart: CartItem[] = [];
    for (const item of order.reserved_order_items) {
      const product = products.find(p => p.id === item.product_id);
      if (product) {
        newCart.push({ product, quantity: item.quantity });
      }
    }
    setCart(newCart);
    setDiscount(Number(order.discount));
    toast({ title: 'Order loaded', description: `${order.customer_name}'s order loaded into cart. Complete the sale to fulfill.` });
    // Mark as fulfilled
    await updateStatus({ id: order.id, status: 'fulfilled' });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Sales (POS)</h1>
        <p className="text-muted-foreground">Create new sales, manage transactions and reservations</p>
      </div>

      <Tabs defaultValue="pos" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pos">Point of Sale</TabsTrigger>
          <TabsTrigger value="reservations">
            Reserved Orders
            {orders.filter(o => o.status === 'pending' || o.status === 'confirmed').length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {orders.filter(o => o.status === 'pending' || o.status === 'confirmed').length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pos">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Product Selection */}
            <div className="lg:col-span-2 space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <CardTitle>Products</CardTitle>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground whitespace-nowrap">Qty:</span>
                        <Input
                          type="number"
                          min={1}
                          value={quantityInput}
                          onChange={(e) => setQuantityInput(Math.max(1, Number(e.target.value)))}
                          className="w-20 h-9"
                        />
                      </div>
                      <div className="relative w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search or scan barcode..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-9"
                        />
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 max-h-[500px] overflow-y-auto">
                    <AnimatePresence>
                      {filteredProducts.map((product) => (
                        <motion.div
                          key={product.id}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                        >
                          <Card
                            className="cursor-pointer hover:border-primary transition-colors"
                            onClick={() => addToCart(product)}
                          >
                            <CardContent className="p-4">
                              <div className="flex flex-col gap-2">
                                <p className="font-medium truncate">{product.name}</p>
                                <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-primary">{formatCurrency(product.selling_price)}</span>
                                  <Badge variant={product.quantity <= product.low_stock_threshold ? 'destructive' : 'secondary'}>
                                    {product.quantity}
                                  </Badge>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                    {filteredProducts.length === 0 && (
                      <div className="col-span-full text-center py-8 text-muted-foreground">No products found</div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Cart */}
            <div>
              <Card className="sticky top-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShoppingCart className="h-5 w-5" />
                    Cart ({cart.reduce((sum, item) => sum + item.quantity, 0)})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {cart.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">Cart is empty</div>
                  ) : (
                    <div className="space-y-3 max-h-[300px] overflow-y-auto">
                      <AnimatePresence>
                        {cart.map((item) => (
                          <motion.div
                            key={item.product.id}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                          >
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">{item.product.name}</p>
                              <p className="text-sm text-muted-foreground">
                                {formatCurrency(item.product.selling_price)} × {item.quantity}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => updateQuantity(item.product.id, -1)}>
                                <Minus className="h-3 w-3" />
                              </Button>
                              <span className="w-8 text-center font-medium">{item.quantity}</span>
                              <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => updateQuantity(item.product.id, 1)}>
                                <Plus className="h-3 w-3" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeFromCart(item.product.id)}>
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  )}

                  <Separator />

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span>{formatCurrency(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-sm items-center">
                      <span className="text-muted-foreground">Discount</span>
                      <Input
                        type="number"
                        min={0}
                        value={discount}
                        onChange={(e) => setDiscount(Number(e.target.value))}
                        className="w-24 h-8 text-right"
                      />
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Tax ({taxRate}%)</span>
                      <span>{formatCurrency(tax)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-bold text-lg">
                      <span>Total</span>
                      <span className="text-primary">{formatCurrency(total)}</span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Select value={paymentMethod} onValueChange={(value) => setPaymentMethod(value as PaymentMethod)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Payment Method" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cash">Cash</SelectItem>
                        <SelectItem value="transfer">Bank Transfer</SelectItem>
                        <SelectItem value="pos">POS Card</SelectItem>
                      </SelectContent>
                    </Select>

                    <Button className="w-full" size="lg" onClick={handleCheckout} disabled={cart.length === 0 || isCreating}>
                      <Receipt className="h-4 w-4 mr-2" />
                      {isCreating ? 'Processing...' : 'Complete Sale'}
                    </Button>

                    <Button
                      className="w-full"
                      size="lg"
                      variant="outline"
                      onClick={() => setReserveModalOpen(true)}
                      disabled={cart.length === 0 || isCreatingOrder}
                    >
                      <BookmarkPlus className="h-4 w-4 mr-2" />
                      Reserve Order
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="reservations">
          <ReservedOrdersList
            orders={orders}
            isLoading={ordersLoading}
            onUpdateStatus={updateStatus}
            onUpdate={updateOrder}
            onDelete={deleteOrder}
            onFulfill={handleFulfillOrder}
          />
        </TabsContent>
      </Tabs>

      <ReceiptModal open={receiptModalOpen} onOpenChange={setReceiptModalOpen} sale={lastSale} />
      <ReservedOrderModal
        open={reserveModalOpen}
        onOpenChange={setReserveModalOpen}
        cart={cart}
        discount={discount}
        taxRate={taxRate}
        onSubmit={handleReserveOrder}
        isSubmitting={isCreatingOrder}
      />
    </div>
  );
};

export default Sales;
