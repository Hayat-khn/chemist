import { MainLayout } from "@/components/layout/MainLayout";
import { useProducts } from "@/hooks/firebase/useProducts";
import { useCustomers } from "@/hooks/firebase/useCustomers";
import { useSales } from "@/hooks/firebase/useSales";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Package,
  Users,
  AlertTriangle,
  Calendar,
  DollarSign,
} from "lucide-react";
import { isToday, isThisWeek, isThisMonth, parseISO, format, subDays } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

export default function Reports() {
  const { products, isLoading: productsLoading } = useProducts();
  const { customers, isLoading: customersLoading } = useCustomers();
  const { sales, isLoading: salesLoading } = useSales();

  const isLoading = productsLoading || customersLoading || salesLoading;

  // Sales Analytics
  const todaySales = sales.filter((s) => isToday(parseISO(s.created_at)));
  const weekSales = sales.filter((s) => isThisWeek(parseISO(s.created_at)));
  const monthSales = sales.filter((s) => isThisMonth(parseISO(s.created_at)));

  const todayRevenue = todaySales.reduce((sum, s) => sum + s.total_amount, 0);
  const weekRevenue = weekSales.reduce((sum, s) => sum + s.total_amount, 0);
  const monthRevenue = monthSales.reduce((sum, s) => sum + s.total_amount, 0);

  // Profit calculation (basic: selling price - purchase price)
  // This is a simplified calculation - in real scenario you'd track cost per sale item
  const totalInventoryValue = products.reduce(
    (sum, p) => sum + p.purchase_price * p.quantity,
    0
  );
  const totalRetailValue = products.reduce(
    (sum, p) => sum + p.selling_price * p.quantity,
    0
  );
  const potentialProfit = totalRetailValue - totalInventoryValue;

  // Low stock products
  const lowStockProducts = products.filter((p) => p.quantity <= p.min_stock_level);
  const outOfStockProducts = products.filter((p) => p.quantity === 0);

  // Expiring products
  const today = new Date();
  const expiringProducts = products
    .filter((p) => p.expiry_date)
    .filter((p) => {
      const expiryDate = parseISO(p.expiry_date!);
      const daysUntil = Math.ceil(
        (expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
      );
      return daysUntil <= 30;
    });

  // Customer debt
  const totalDebt = customers.reduce((sum, c) => sum + c.balance, 0);
  const debtors = customers.filter((c) => c.balance > 0).sort((a, b) => b.balance - a.balance);

  // Daily sales for the last 7 days
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = subDays(new Date(), 6 - i);
    const daySales = sales.filter((s) => {
      const saleDate = parseISO(s.created_at);
      return (
        saleDate.getDate() === date.getDate() &&
        saleDate.getMonth() === date.getMonth() &&
        saleDate.getFullYear() === date.getFullYear()
      );
    });
    return {
      date: format(date, "EEE"),
      fullDate: format(date, "MMM dd"),
      revenue: daySales.reduce((sum, s) => sum + s.total_amount, 0),
      count: daySales.length,
    };
  });

  const maxRevenue = Math.max(...last7Days.map((d) => d.revenue), 1);

  if (isLoading) {
    return (
      <MainLayout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-48" />
          <div className="grid gap-4 md:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Reports & Analytics</h1>
          <p className="text-muted-foreground">
            Business insights and performance metrics
          </p>
        </div>

        {/* Revenue Overview */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="rounded-xl bg-success/10 p-3">
                <TrendingUp className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Today's Revenue</p>
                <p className="text-2xl font-bold">Rs. {todayRevenue.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">{todaySales.length} sales</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="rounded-xl bg-info/10 p-3">
                <Calendar className="h-6 w-6 text-info" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">This Week</p>
                <p className="text-2xl font-bold">Rs. {weekRevenue.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">{weekSales.length} sales</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="rounded-xl bg-primary/10 p-3">
                <DollarSign className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">This Month</p>
                <p className="text-2xl font-bold">Rs. {monthRevenue.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">{monthSales.length} sales</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="rounded-xl bg-warning/10 p-3">
                <TrendingDown className="h-6 w-6 text-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Outstanding Debt</p>
                <p className="text-2xl font-bold text-warning">Rs. {totalDebt.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">{debtors.length} customers</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts and Details Row */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Last 7 Days Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                Last 7 Days Revenue
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {last7Days.map((day) => (
                  <div key={day.fullDate} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{day.date}</span>
                      <span className="text-muted-foreground">
                        Rs. {day.revenue.toLocaleString()} ({day.count} sales)
                      </span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${(day.revenue / maxRevenue) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Inventory Value */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-primary" />
                Inventory Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg bg-muted p-4">
                  <p className="text-sm text-muted-foreground">Total Products</p>
                  <p className="text-2xl font-bold">{products.length}</p>
                </div>
                <div className="rounded-lg bg-muted p-4">
                  <p className="text-sm text-muted-foreground">Total Stock Units</p>
                  <p className="text-2xl font-bold">
                    {products.reduce((sum, p) => sum + p.quantity, 0).toLocaleString()}
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Cost Value</span>
                  <span className="font-medium">Rs. {totalInventoryValue.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Retail Value</span>
                  <span className="font-medium">Rs. {totalRetailValue.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-success font-bold">
                  <span>Potential Profit</span>
                  <span>Rs. {potentialProfit.toLocaleString()}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Alerts Row */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Low Stock */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-warning" />
                Low Stock Alert
                <Badge variant="destructive" className="ml-auto">
                  {lowStockProducts.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[200px]">
                {lowStockProducts.length === 0 ? (
                  <p className="text-sm text-muted-foreground">All products well stocked!</p>
                ) : (
                  <div className="space-y-2">
                    {lowStockProducts.slice(0, 10).map((product) => (
                      <div
                        key={product.id}
                        className="flex items-center justify-between rounded-lg border p-2"
                      >
                        <span className="text-sm truncate max-w-[150px]">{product.name}</span>
                        <Badge
                          variant={product.quantity === 0 ? "destructive" : "outline"}
                        >
                          {product.quantity} left
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Expiring Soon */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-info" />
                Expiring Soon
                <Badge variant="secondary" className="ml-auto">
                  {expiringProducts.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[200px]">
                {expiringProducts.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No products expiring soon!</p>
                ) : (
                  <div className="space-y-2">
                    {expiringProducts.slice(0, 10).map((product) => (
                      <div
                        key={product.id}
                        className="flex items-center justify-between rounded-lg border p-2"
                      >
                        <span className="text-sm truncate max-w-[150px]">{product.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {format(parseISO(product.expiry_date!), "MMM dd")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Top Debtors */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-warning" />
                Top Debtors
                <Badge variant="outline" className="ml-auto">
                  Rs. {totalDebt.toLocaleString()}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[200px]">
                {debtors.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No outstanding debts!</p>
                ) : (
                  <div className="space-y-2">
                    {debtors.slice(0, 10).map((customer) => (
                      <div
                        key={customer.id}
                        className="flex items-center justify-between rounded-lg border p-2"
                      >
                        <div>
                          <span className="text-sm font-medium">{customer.name}</span>
                          <p className="text-xs text-muted-foreground">{customer.phone}</p>
                        </div>
                        <Badge variant="outline" className="text-warning">
                          Rs. {customer.balance.toLocaleString()}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}
