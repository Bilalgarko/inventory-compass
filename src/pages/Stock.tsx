import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpCircle, ArrowDownCircle, History } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/components/DataTable';
import { StockModal } from '@/components/StockModal';
import { useProducts } from '@/hooks/useProducts';
import { useStock } from '@/hooks/useStock';
import { StockMovement } from '@/types/database';
import { formatDateTime } from '@/utils/formatters';

const Stock: React.FC = () => {
  const { products } = useProducts();
  const { movements, isLoading, createMovement, isCreating, inventoryValue } = useStock();
  const [stockInOpen, setStockInOpen] = useState(false);
  const [stockOutOpen, setStockOutOpen] = useState(false);

  const handleStockIn = (data: { productId: string; type: 'IN' | 'OUT'; quantity: number; notes?: string }) => {
    createMovement(data);
  };

  const handleStockOut = (data: { productId: string; type: 'IN' | 'OUT'; quantity: number; notes?: string }) => {
    createMovement(data);
  };

  const columns = [
    {
      key: 'product',
      header: 'Product',
      render: (movement: StockMovement) => (
        <div>
          <p className="font-medium">{movement.product?.name || 'Unknown'}</p>
          <p className="text-xs text-muted-foreground">
            SKU: {movement.product?.sku || 'N/A'}
          </p>
        </div>
      )
    },
    {
      key: 'type',
      header: 'Type',
      render: (movement: StockMovement) => (
        <Badge
          variant={
            movement.type === 'IN'
              ? 'default'
              : movement.type === 'SALE'
              ? 'secondary'
              : 'destructive'
          }
        >
          {movement.type === 'IN' && <ArrowUpCircle className="h-3 w-3 mr-1" />}
          {movement.type === 'OUT' && <ArrowDownCircle className="h-3 w-3 mr-1" />}
          {movement.type === 'SALE' && <ArrowDownCircle className="h-3 w-3 mr-1" />}
          {movement.type}
        </Badge>
      )
    },
    {
      key: 'quantity',
      header: 'Quantity',
      render: (movement: StockMovement) => (
        <span className={`font-semibold ${
          movement.type === 'IN' ? 'text-secondary-foreground' : 'text-destructive'
        }`}>
          {movement.type === 'IN' ? '+' : '-'}{movement.quantity}
        </span>
      )
    },
    {
      key: 'notes',
      header: 'Notes',
      render: (movement: StockMovement) => (
        <span className="text-muted-foreground">
          {movement.notes || '-'}
        </span>
      )
    },
    {
      key: 'created_at',
      header: 'Date/Time',
      render: (movement: StockMovement) => formatDateTime(movement.created_at)
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Stock Management</h1>
          <p className="text-muted-foreground">Track and manage your inventory</p>
        </div>
        <div className="flex gap-2">
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Button onClick={() => setStockInOpen(true)} variant="default">
              <ArrowUpCircle className="h-4 w-4 mr-2" />
              Stock In
            </Button>
          </motion.div>
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Button onClick={() => setStockOutOpen(true)} variant="outline">
              <ArrowDownCircle className="h-4 w-4 mr-2" />
              Stock Out
            </Button>
          </motion.div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-primary/10">
                <ArrowUpCircle className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Stock In (Today)</p>
                <p className="text-2xl font-bold">
                  {movements.filter(m => m.type === 'IN').reduce((sum, m) => sum + m.quantity, 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-destructive/10">
                <ArrowDownCircle className="h-6 w-6 text-destructive" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Stock Out (Today)</p>
                <p className="text-2xl font-bold">
                  {movements.filter(m => m.type === 'OUT' || m.type === 'SALE').reduce((sum, m) => sum + m.quantity, 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-secondary">
                <History className="h-6 w-6 text-secondary-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Movements</p>
                <p className="text-2xl font-bold">{movements.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Stock Movement History</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={movements}
            isLoading={isLoading}
            emptyMessage="No stock movements recorded yet"
          />
        </CardContent>
      </Card>

      <StockModal
        open={stockInOpen}
        onOpenChange={setStockInOpen}
        products={products}
        onSubmit={handleStockIn}
        isSubmitting={isCreating}
        defaultType="IN"
      />

      <StockModal
        open={stockOutOpen}
        onOpenChange={setStockOutOpen}
        products={products}
        onSubmit={handleStockOut}
        isSubmitting={isCreating}
        defaultType="OUT"
      />
    </div>
  );
};

export default Stock;
