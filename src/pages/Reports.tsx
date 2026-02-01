import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Download, FileText, TrendingUp, Package, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DataTable } from '@/components/DataTable';
import { useSales } from '@/hooks/useSales';
import { useProducts } from '@/hooks/useProducts';
import { useStock } from '@/hooks/useStock';
import { Sale, Product } from '@/types/database';
import { formatCurrency, formatDateTime, formatDate } from '@/utils/formatters';
import { cn } from '@/lib/utils';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const Reports: React.FC = () => {
  const [startDate, setStartDate] = useState<Date | undefined>(
    new Date(new Date().setDate(new Date().getDate() - 30))
  );
  const [endDate, setEndDate] = useState<Date | undefined>(new Date());

  const { sales, stats } = useSales(
    startDate?.toISOString(),
    endDate?.toISOString()
  );
  const { products } = useProducts();
  const { inventoryValue } = useStock();

  // Sales by payment method
  const salesByPayment = React.useMemo(() => {
    const methods: Record<string, number> = { cash: 0, transfer: 0, pos: 0 };
    sales.forEach((sale) => {
      methods[sale.payment_method] += Number(sale.total_amount);
    });
    return Object.entries(methods).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value,
    }));
  }, [sales]);

  // Top selling products (mock data for now)
  const topProducts = React.useMemo(() => {
    const productSales: Record<string, { name: string; quantity: number; revenue: number }> = {};
    sales.forEach((sale) => {
      sale.sale_items?.forEach((item) => {
        if (!productSales[item.product_name]) {
          productSales[item.product_name] = { name: item.product_name, quantity: 0, revenue: 0 };
        }
        productSales[item.product_name].quantity += item.quantity;
        productSales[item.product_name].revenue += Number(item.subtotal);
      });
    });
    return Object.values(productSales)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [sales]);

  // Inventory by category
  const inventoryByCategory = React.useMemo(() => {
    const categories: Record<string, { name: string; value: number; count: number }> = {};
    products.forEach((product) => {
      const catName = product.category?.name || 'Uncategorized';
      if (!categories[catName]) {
        categories[catName] = { name: catName, value: 0, count: 0 };
      }
      categories[catName].value += product.quantity * product.cost_price;
      categories[catName].count += product.quantity;
    });
    return Object.values(categories);
  }, [products]);

  const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', 'hsl(var(--accent))', 'hsl(var(--muted))'];

  const salesColumns = [
    { key: 'receipt_number', header: 'Receipt #' },
    { key: 'created_at', header: 'Date', render: (sale: Sale) => formatDateTime(sale.created_at) },
    { 
      key: 'items', 
      header: 'Items Sold', 
      render: (sale: Sale) => (
        <div className="space-y-1">
          {sale.sale_items?.map((item, idx) => (
            <div key={idx} className="text-sm">
              <span className="font-medium">{item.product_name}</span>
              <span className="text-muted-foreground"> × {item.quantity}</span>
              <span className="text-muted-foreground ml-2">({formatCurrency(item.unit_price)} each)</span>
            </div>
          )) || <span className="text-muted-foreground">No items</span>}
        </div>
      ) 
    },
    { key: 'payment_method', header: 'Payment', render: (sale: Sale) => <span className="capitalize">{sale.payment_method}</span> },
    { key: 'total_amount', header: 'Amount', render: (sale: Sale) => formatCurrency(Number(sale.total_amount)) },
  ];

  const inventoryColumns = [
    { key: 'name', header: 'Product' },
    { key: 'sku', header: 'SKU' },
    { key: 'category', header: 'Category', render: (p: Product) => p.category?.name || 'N/A' },
    { key: 'quantity', header: 'Quantity' },
    { key: 'value', header: 'Value', render: (p: Product) => formatCurrency(p.quantity * p.cost_price) },
  ];

  const exportToCSV = (data: any[], filename: string) => {
    if (data.length === 0) return;
    
    const headers = Object.keys(data[0]).join(',');
    const rows = data.map((item) =>
      Object.values(item)
        .map((val) => (typeof val === 'object' ? JSON.stringify(val) : val))
        .join(',')
    );
    const csv = [headers, ...rows].join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Reports</h1>
          <p className="text-muted-foreground">Analyze your business performance</p>
        </div>
        <div className="flex gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline">
                <Calendar className="h-4 w-4 mr-2" />
                {startDate ? format(startDate, 'MMM dd, yyyy') : 'Start Date'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <CalendarComponent
                mode="single"
                selected={startDate}
                onSelect={setStartDate}
                initialFocus
              />
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline">
                <Calendar className="h-4 w-4 mr-2" />
                {endDate ? format(endDate, 'MMM dd, yyyy') : 'End Date'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <CalendarComponent
                mode="single"
                selected={endDate}
                onSelect={setEndDate}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-primary/10">
                <TrendingUp className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Sales</p>
                <p className="text-2xl font-bold">{formatCurrency(stats?.totalSales || 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-secondary">
                <FileText className="h-6 w-6 text-secondary-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Transactions</p>
                <p className="text-2xl font-bold">{stats?.totalTransactions || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-accent">
                <TrendingUp className="h-6 w-6 text-accent-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Avg. Order Value</p>
                <p className="text-2xl font-bold">{formatCurrency(stats?.averageOrderValue || 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="sales" className="space-y-4">
        <TabsList>
          <TabsTrigger value="sales">Sales Report</TabsTrigger>
          <TabsTrigger value="stock">Stock Report</TabsTrigger>
          <TabsTrigger value="inventory">Inventory Valuation</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="sales" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Sales History</CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportToCSV(sales.flatMap(s => 
                  s.sale_items?.map(item => ({
                    receipt: s.receipt_number,
                    date: formatDateTime(s.created_at),
                    product_name: item.product_name,
                    quantity: item.quantity,
                    unit_price: item.unit_price,
                    item_subtotal: item.subtotal,
                    payment: s.payment_method,
                    sale_total: s.total_amount
                  })) || [{
                    receipt: s.receipt_number,
                    date: formatDateTime(s.created_at),
                    product_name: 'N/A',
                    quantity: 0,
                    unit_price: 0,
                    item_subtotal: 0,
                    payment: s.payment_method,
                    sale_total: s.total_amount
                  }]
                ), 'sales-report')}
              >
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </Button>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={salesColumns}
                data={sales}
                emptyMessage="No sales in selected period"
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stock" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-primary/10">
                    <Package className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Products</p>
                    <p className="text-2xl font-bold">{products.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-secondary">
                    <FileText className="h-6 w-6 text-secondary-foreground" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Units in Stock</p>
                    <p className="text-2xl font-bold">{products.reduce((sum, p) => sum + p.quantity, 0)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-destructive/10">
                    <AlertTriangle className="h-6 w-6 text-destructive" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Low Stock Items</p>
                    <p className="text-2xl font-bold">{products.filter(p => p.quantity <= p.low_stock_threshold).length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Current Stock Levels</CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportToCSV(products.map(p => ({
                  name: p.name,
                  sku: p.sku,
                  barcode: p.barcode || 'N/A',
                  category: p.category?.name || 'Uncategorized',
                  quantity_available: p.quantity,
                  low_stock_threshold: p.low_stock_threshold,
                  stock_status: p.quantity <= p.low_stock_threshold ? 'LOW STOCK' : 'In Stock',
                  cost_price: p.cost_price,
                  selling_price: p.selling_price,
                  stock_value: p.quantity * p.cost_price
                })), 'stock-report')}
              >
                <Download className="h-4 w-4 mr-2" />
                Export Stock Report
              </Button>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={[
                  { key: 'name', header: 'Product Name' },
                  { key: 'sku', header: 'SKU' },
                  { key: 'category', header: 'Category', render: (p: Product) => p.category?.name || 'Uncategorized' },
                  { 
                    key: 'quantity', 
                    header: 'Qty Available',
                    render: (p: Product) => (
                      <span className={cn(
                        "font-semibold",
                        p.quantity <= p.low_stock_threshold && "text-destructive"
                      )}>
                        {p.quantity}
                      </span>
                    )
                  },
                  { key: 'low_stock_threshold', header: 'Reorder Level' },
                  { 
                    key: 'status', 
                    header: 'Status',
                    render: (p: Product) => (
                      <span className={cn(
                        "px-2 py-1 rounded-full text-xs font-medium",
                        p.quantity <= p.low_stock_threshold 
                          ? "bg-destructive/10 text-destructive" 
                          : "bg-primary/10 text-primary"
                      )}>
                        {p.quantity <= p.low_stock_threshold ? 'Low Stock' : 'In Stock'}
                      </span>
                    )
                  },
                  { key: 'selling_price', header: 'Unit Price', render: (p: Product) => formatCurrency(p.selling_price) },
                  { key: 'stock_value', header: 'Stock Value', render: (p: Product) => formatCurrency(p.quantity * p.cost_price) },
                ]}
                data={products}
                emptyMessage="No products in stock"
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="inventory" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>
                Inventory Valuation 
                <span className="ml-2 text-muted-foreground font-normal">
                  (Total: {formatCurrency(inventoryValue)})
                </span>
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportToCSV(products.map(p => ({
                  name: p.name,
                  sku: p.sku,
                  category: p.category?.name || 'N/A',
                  quantity: p.quantity,
                  cost_price: p.cost_price,
                  value: p.quantity * p.cost_price
                })), 'inventory-valuation')}
              >
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </Button>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={inventoryColumns}
                data={products}
                emptyMessage="No products in inventory"
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Sales by Payment Method</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={salesByPayment}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {salesByPayment.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Top Selling Products</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topProducts} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis type="number" tickFormatter={(value) => formatCurrency(value)} />
                      <YAxis dataKey="name" type="category" width={100} />
                      <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Inventory by Category</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={inventoryByCategory}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis dataKey="name" />
                      <YAxis tickFormatter={(value) => formatCurrency(value)} />
                      <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      <Legend />
                      <Bar dataKey="value" name="Value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Reports;
