import React from 'react';
import { motion } from 'framer-motion';
import { Package, DollarSign, ShoppingCart, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/StatCard';
import { DataTable } from '@/components/DataTable';
import { useProducts } from '@/hooks/useProducts';
import { useSales } from '@/hooks/useSales';
import { useStock } from '@/hooks/useStock';
import { formatCurrency, formatDateTime } from '@/utils/formatters';
import { staggerContainer } from '@/animations/variants';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

const Dashboard: React.FC = () => {
  const { products, lowStockProducts, isLoading: productsLoading } = useProducts();
  const { todaySales, isLoading: salesLoading } = useSales();
  const { inventoryValue } = useStock();

  const totalProducts = products.length;
  const todaysSalesTotal = todaySales.reduce((sum, sale) => sum + Number(sale.total_amount), 0);
  const lowStockCount = lowStockProducts.length;

  // Generate chart data for last 7 days
  const chartData = React.useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
      
      const daySales = todaySales.filter(sale => 
        sale.created_at.startsWith(dateStr)
      );
      const total = daySales.reduce((sum, sale) => sum + Number(sale.total_amount), 0);
      
      days.push({ name: dayName, sales: total });
    }
    return days;
  }, [todaySales]);

  const recentTransactions = todaySales.slice(0, 5);

  const transactionColumns = [
    {
      key: 'receipt_number',
      header: 'Receipt #',
      render: (sale: typeof recentTransactions[0]) => (
        <span className="font-mono text-sm">{sale.receipt_number}</span>
      )
    },
    {
      key: 'created_at',
      header: 'Date/Time',
      render: (sale: typeof recentTransactions[0]) => formatDateTime(sale.created_at)
    },
    {
      key: 'payment_method',
      header: 'Payment',
      render: (sale: typeof recentTransactions[0]) => (
        <span className="capitalize">{sale.payment_method}</span>
      )
    },
    {
      key: 'total_amount',
      header: 'Amount',
      render: (sale: typeof recentTransactions[0]) => (
        <span className="font-semibold">{formatCurrency(Number(sale.total_amount))}</span>
      )
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your business performance</p>
      </div>

      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="animate"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <StatCard
          title="Total Products"
          value={totalProducts}
          icon={Package}
          variant="default"
        />
        <StatCard
          title="Inventory Value"
          value={formatCurrency(inventoryValue)}
          icon={DollarSign}
          variant="success"
        />
        <StatCard
          title="Today's Sales"
          value={formatCurrency(todaysSalesTotal)}
          icon={ShoppingCart}
          variant="default"
        />
        <StatCard
          title="Low Stock Alerts"
          value={lowStockCount}
          icon={AlertTriangle}
          variant={lowStockCount > 0 ? 'danger' : 'success'}
        />
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Sales Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="name" className="text-xs fill-muted-foreground" />
                  <YAxis className="text-xs fill-muted-foreground" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                    formatter={(value: number) => [formatCurrency(value), 'Sales']}
                  />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    stroke="hsl(var(--primary))"
                    fill="url(#salesGradient)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Low Stock Products</CardTitle>
          </CardHeader>
          <CardContent>
            {lowStockProducts.length === 0 ? (
              <div className="flex items-center justify-center py-8 text-muted-foreground">
                All products are well stocked! 🎉
              </div>
            ) : (
              <div className="space-y-3">
                {lowStockProducts.slice(0, 5).map((product) => (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center justify-between p-3 rounded-lg bg-destructive/10"
                  >
                    <div>
                      <p className="font-medium">{product.name}</p>
                      <p className="text-sm text-muted-foreground">SKU: {product.sku}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-destructive">{product.quantity}</p>
                      <p className="text-xs text-muted-foreground">
                        Threshold: {product.low_stock_threshold}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={transactionColumns}
            data={recentTransactions}
            isLoading={salesLoading}
            emptyMessage="No transactions today"
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;
