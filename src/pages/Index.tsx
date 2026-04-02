import { MainLayout } from "@/components/layout/MainLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { LowStockAlert } from "@/components/dashboard/LowStockAlert";
import { ExpiryAlert } from "@/components/dashboard/ExpiryAlert";
import { RecentSales } from "@/components/dashboard/RecentSales";
import { TopDebtors } from "@/components/dashboard/TopDebtors";
import { useProducts } from "@/hooks/firebase/useProducts";
import { useCustomers } from "@/hooks/firebase/useCustomers";
import { useSales } from "@/hooks/firebase/useSales";
import {
  Package,
  ShoppingCart,
  Users,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { isToday, parseISO } from "date-fns";

export default function Index() {
  const { products, isLoading: productsLoading } = useProducts();
  const { customers, isLoading: customersLoading } = useCustomers();
  const { sales, isLoading: salesLoading } = useSales();

  const isLoading = productsLoading || customersLoading || salesLoading;

  // Calculate stats
  const totalProducts = products.length;
  const lowStockCount = products.filter(
    (p) => p.quantity <= p.min_stock_level
  ).length;
  const totalCustomers = customers.length;
  const totalDebt = customers.reduce((sum, c) => sum + c.balance, 0);
  const todaySales = sales.filter((s) => isToday(parseISO(s.created_at)));
  const todayRevenue = todaySales.reduce((sum, s) => sum + s.total_amount, 0);

  if (isLoading) {
    return (
      <MainLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">Welcome Chemist ERP</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome to Chemist ERP - Your complete pharmacy management solution
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Today's Revenue"
            value={`Rs. ${todayRevenue.toLocaleString()}`}
            icon={TrendingUp}
            variant="success"
          />
          <StatCard
            title="Today's Sales"
            value={todaySales.length}
            icon={ShoppingCart}
          />
          <StatCard
            title="Total Products"
            value={totalProducts}
            icon={Package}
          />
          <StatCard
            title="Total Customers"
            value={totalCustomers}
            icon={Users}
          />
        </div>

        {/* Alerts Row */}
        <div className="grid gap-4 md:grid-cols-2">
          <LowStockAlert products={products} />
          <ExpiryAlert products={products} />
        </div>

        {/* Sales and Debtors Row */}
        <div className="grid gap-4 md:grid-cols-2">
          <RecentSales sales={sales} customers={customers} />
          <TopDebtors customers={customers} />
        </div>

        {/* Summary Alert */}
        {(lowStockCount > 0 || totalDebt > 0) && (
          <div className="rounded-xl border border-warning/30 bg-warning/10 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-warning" />
              <div>
                <h3 className="font-semibold">Attention Required</h3>
                <p className="text-sm text-muted-foreground">
                  {lowStockCount > 0 && (
                    <span>{lowStockCount} products are running low on stock. </span>
                  )}
                  {totalDebt > 0 && (
                    <span>
                      Total outstanding debt: Rs. {totalDebt.toLocaleString()}
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
