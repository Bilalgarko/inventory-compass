import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, Edit, CheckCircle, XCircle, Clock, Package, ChevronDown, ChevronUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { ReservedOrder, OrderStatus } from '@/services/reservedOrderService';
import { formatCurrency, formatDateTime } from '@/utils/formatters';
import { Separator } from '@/components/ui/separator';

interface ReservedOrdersListProps {
  orders: ReservedOrder[];
  isLoading: boolean;
  onUpdateStatus: (params: { id: string; status: OrderStatus }) => Promise<void>;
  onUpdate: (params: { id: string; updates: any }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onFulfill: (order: ReservedOrder) => void;
}

const statusConfig: Record<OrderStatus, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: React.ElementType }> = {
  pending: { label: 'Pending', variant: 'secondary', icon: Clock },
  confirmed: { label: 'Confirmed', variant: 'default', icon: CheckCircle },
  fulfilled: { label: 'Fulfilled', variant: 'outline', icon: Package },
  cancelled: { label: 'Cancelled', variant: 'destructive', icon: XCircle },
};

export const ReservedOrdersList: React.FC<ReservedOrdersListProps> = ({
  orders,
  isLoading,
  onUpdateStatus,
  onUpdate,
  onDelete,
  onFulfill,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ customer_name: '', customer_phone: '', customer_email: '', notes: '' });

  const startEdit = (order: ReservedOrder) => {
    setEditingId(order.id);
    setEditForm({
      customer_name: order.customer_name,
      customer_phone: order.customer_phone || '',
      customer_email: order.customer_email || '',
      notes: order.notes || '',
    });
  };

  const saveEdit = async (id: string) => {
    await onUpdate({
      id,
      updates: {
        customer_name: editForm.customer_name,
        customer_phone: editForm.customer_phone || null,
        customer_email: editForm.customer_email || null,
        notes: editForm.notes || null,
      },
    });
    setEditingId(null);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">Loading orders...</CardContent>
      </Card>
    );
  }

  if (orders.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          No reserved orders yet. Add items to cart and click "Reserve Order" to create one.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <AnimatePresence>
        {orders.map((order) => {
          const config = statusConfig[order.status as OrderStatus] || statusConfig.pending;
          const StatusIcon = config.icon;
          const isExpanded = expandedId === order.id;
          const isEditing = editingId === order.id;

          return (
            <motion.div
              key={order.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      {isEditing ? (
                        <div className="space-y-2">
                          <Input
                            value={editForm.customer_name}
                            onChange={(e) => setEditForm(f => ({ ...f, customer_name: e.target.value }))}
                            placeholder="Customer name"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <Input
                              value={editForm.customer_phone}
                              onChange={(e) => setEditForm(f => ({ ...f, customer_phone: e.target.value }))}
                              placeholder="Phone"
                            />
                            <Input
                              value={editForm.customer_email}
                              onChange={(e) => setEditForm(f => ({ ...f, customer_email: e.target.value }))}
                              placeholder="Email"
                            />
                          </div>
                          <Textarea
                            value={editForm.notes}
                            onChange={(e) => setEditForm(f => ({ ...f, notes: e.target.value }))}
                            placeholder="Notes"
                            rows={2}
                          />
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => saveEdit(order.id)}>Save</Button>
                            <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>Cancel</Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold truncate">{order.customer_name}</p>
                            <Badge variant={config.variant}>
                              <StatusIcon className="h-3 w-3 mr-1" />
                              {config.label}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {formatDateTime(order.created_at)}
                            {order.due_date && ` · Due: ${formatDateTime(order.due_date)}`}
                          </p>
                          {order.customer_phone && (
                            <p className="text-xs text-muted-foreground">📞 {order.customer_phone}</p>
                          )}
                          {order.notes && (
                            <p className="text-xs text-muted-foreground mt-1">📝 {order.notes}</p>
                          )}
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <span className="font-bold text-primary mr-2">{formatCurrency(Number(order.total_amount))}</span>
                      
                      {order.status !== 'fulfilled' && order.status !== 'cancelled' && (
                        <Select
                          value={order.status}
                          onValueChange={(value) => onUpdateStatus({ id: order.id, status: value as OrderStatus })}
                        >
                          <SelectTrigger className="w-[120px] h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="confirmed">Confirmed</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                      )}

                      {order.status === 'confirmed' && (
                        <Button size="sm" variant="default" onClick={() => onFulfill(order)} className="h-8">
                          <Package className="h-3 w-3 mr-1" />
                          Fulfill
                        </Button>
                      )}

                      <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => startEdit(order)}>
                        <Edit className="h-3 w-3" />
                      </Button>

                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Order?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently delete the reserved order for {order.customer_name}.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => onDelete(order.id)}>Delete</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>

                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => setExpandedId(isExpanded ? null : order.id)}
                      >
                        {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                      </Button>
                    </div>
                  </div>

                  <AnimatePresence>
                    {isExpanded && order.reserved_order_items && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <Separator className="my-3" />
                        <div className="space-y-2">
                          {order.reserved_order_items.map((item) => (
                            <div key={item.id} className="flex justify-between text-sm">
                              <span>{item.product_name} × {item.quantity}</span>
                              <span>{formatCurrency(Number(item.subtotal))}</span>
                            </div>
                          ))}
                          <Separator />
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Subtotal</span>
                            <span>{formatCurrency(Number(order.subtotal))}</span>
                          </div>
                          {Number(order.discount) > 0 && (
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Discount</span>
                              <span>-{formatCurrency(Number(order.discount))}</span>
                            </div>
                          )}
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Tax</span>
                            <span>{formatCurrency(Number(order.tax))}</span>
                          </div>
                          <div className="flex justify-between font-bold">
                            <span>Total</span>
                            <span>{formatCurrency(Number(order.total_amount))}</span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
