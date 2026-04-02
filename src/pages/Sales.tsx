import { useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { useSales, useSaleItems } from "@/hooks/firebase/useSales";
import { useCustomers } from "@/hooks/firebase/useCustomers";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Search,
  Receipt,
  TrendingUp,
  ShoppingCart,
  DollarSign,
} from "lucide-react";
import { Sale } from "@/types/database";
import { format, parseISO, isToday, isThisWeek, isThisMonth } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

function SaleDetails({ sale, customerName }: { sale: Sale; customerName: string }) {
  const { data: items = [] } = useSaleItems(sale.id);

  return (
    <div className="space-y-6">
      {/* Sale Summary */}
      <div className="rounded-lg bg-muted p-4 space-y-2">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Date</span>
          <span>{format(parseISO(sale.created_at), "MMM dd, yyyy HH:mm")}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Customer</span>
          <span>{customerName}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Payment Method</span>
          <Badge variant="secondary">{sale.payment_method}</Badge>
        </div>
      </div>

      {/* Items */}
      <div>
        <h4 className="mb-3 font-medium">Items</h4>
        <div className="space-y-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-lg border p-3"
            >
              <div>
                <p className="font-medium">{item.product_name}</p>
                <p className="text-sm text-muted-foreground">
                  Rs. {item.unit_price.toLocaleString()} × {item.quantity}
                </p>
              </div>
              <p className="font-bold">Rs. {item.total_price.toLocaleString()}</p>
            </div>
          ))}
        </div>
      </div>

      <Separator />

      {/* Totals */}
      <div className="space-y-2">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>Rs. {sale.subtotal.toLocaleString()}</span>
        </div>
        {sale.discount_amount > 0 && (
          <div className="flex justify-between text-success">
            <span>Discount</span>
            <span>- Rs. {sale.discount_amount.toLocaleString()}</span>
          </div>
        )}
        {sale.tax_amount > 0 && (
          <div className="flex justify-between">
            <span>Tax</span>
            <span>Rs. {sale.tax_amount.toLocaleString()}</span>
          </div>
        )}
        <Separator />
        <div className="flex justify-between text-lg font-bold">
          <span>Total</span>
          <span className="text-primary">Rs. {sale.total_amount.toLocaleString()}</span>
        </div>
        <div className="flex justify-between">
          <span>Amount Paid</span>
          <span>Rs. {sale.amount_paid.toLocaleString()}</span>
        </div>
        {sale.amount_paid < sale.total_amount && (
          <div className="flex justify-between text-destructive font-medium">
            <span>Due</span>
            <span>Rs. {(sale.total_amount - sale.amount_paid).toLocaleString()}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Sales() {
  const { sales, isLoading } = useSales();
  const { customers } = useCustomers();
  const [search, setSearch] = useState("");
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);

  const customerMap = new Map(customers.map((c) => [c.id, c.name]));

  const filteredSales = sales.filter((s) => {
    const customerName = s.customer_id ? customerMap.get(s.customer_id) : "Walk-in";
    return (
      customerName?.toLowerCase().includes(search.toLowerCase()) ||
      s.id.toLowerCase().includes(search.toLowerCase())
    );
  });

  // Stats
  const todaySales = sales.filter((s) => isToday(parseISO(s.created_at)));
  const weekSales = sales.filter((s) => isThisWeek(parseISO(s.created_at)));
  const monthSales = sales.filter((s) => isThisMonth(parseISO(s.created_at)));

  const todayRevenue = todaySales.reduce((sum, s) => sum + s.total_amount, 0);
  const weekRevenue = weekSales.reduce((sum, s) => sum + s.total_amount, 0);
  const monthRevenue = monthSales.reduce((sum, s) => sum + s.total_amount, 0);

  if (isLoading) {
    return (
      <MainLayout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-96" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Sales History</h1>
          <p className="text-muted-foreground">
            View all transactions ({sales.length} total sales)
          </p>
        </div>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="rounded-xl bg-success/10 p-3">
                <TrendingUp className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Today</p>
                <p className="text-xl font-bold">Rs. {todayRevenue.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">{todaySales.length} sales</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="rounded-xl bg-info/10 p-3">
                <ShoppingCart className="h-6 w-6 text-info" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">This Week</p>
                <p className="text-xl font-bold">Rs. {weekRevenue.toLocaleString()}</p>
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
                <p className="text-xl font-bold">Rs. {monthRevenue.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">{monthSales.length} sales</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="rounded-xl bg-warning/10 p-3">
                <Receipt className="h-6 w-6 text-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Average Sale</p>
                <p className="text-xl font-bold">
                  Rs. {sales.length > 0 ? Math.round(monthRevenue / (monthSales.length || 1)).toLocaleString() : 0}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by customer name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Sales Table */}
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date & Time</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Paid</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSales.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <Receipt className="h-8 w-8 text-muted-foreground" />
                      <p className="text-muted-foreground">No sales found</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredSales.map((sale) => {
                  const customerName = sale.customer_id
                    ? customerMap.get(sale.customer_id) || "Unknown"
                    : "Walk-in Customer";
                  const isPaid = sale.amount_paid >= sale.total_amount;

                  return (
                    <TableRow
                      key={sale.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => setSelectedSale(sale)}
                    >
                      <TableCell>
                        <div>
                          <p className="font-medium">
                            {format(parseISO(sale.created_at), "MMM dd, yyyy")}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {format(parseISO(sale.created_at), "HH:mm")}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>{customerName}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{sale.payment_method}</Badge>
                      </TableCell>
                      <TableCell className="font-bold">
                        Rs. {sale.total_amount.toLocaleString()}
                      </TableCell>
                      <TableCell>Rs. {sale.amount_paid.toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge variant={isPaid ? "default" : "destructive"}>
                          {isPaid ? "Paid" : "Due"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Sale Details Sheet */}
        <Sheet open={!!selectedSale} onOpenChange={() => setSelectedSale(null)}>
          <SheetContent className="sm:max-w-lg">
            <SheetHeader>
              <SheetTitle>Sale Details</SheetTitle>
            </SheetHeader>
            {selectedSale && (
              <ScrollArea className="h-[calc(100vh-8rem)] mt-6">
                <SaleDetails
                  sale={selectedSale}
                  customerName={
                    selectedSale.customer_id
                      ? customerMap.get(selectedSale.customer_id) || "Unknown"
                      : "Walk-in Customer"
                  }
                />
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </MainLayout>
  );
}
