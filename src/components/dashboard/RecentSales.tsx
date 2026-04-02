import { Receipt } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sale, Customer } from "@/types/database";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format, parseISO } from "date-fns";

interface RecentSalesProps {
  sales: Sale[];
  customers: Customer[];
}

export function RecentSales({ sales, customers }: RecentSalesProps) {
  const recentSales = sales.slice(0, 10);
  const customerMap = new Map(customers.map((c) => [c.id, c]));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Receipt className="h-5 w-5 text-primary" />
          Recent Sales
        </CardTitle>
      </CardHeader>
      <CardContent>
        {recentSales.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No sales yet. Start selling!
          </p>
        ) : (
          <ScrollArea className="h-[300px]">
            <div className="space-y-3">
              {recentSales.map((sale) => {
                const customer = sale.customer_id
                  ? customerMap.get(sale.customer_id)
                  : null;
                return (
                  <div
                    key={sale.id}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div>
                      <p className="font-medium">
                        {customer?.name || "Walk-in Customer"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {format(parseISO(sale.created_at), "MMM dd, yyyy HH:mm")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-primary">
                        Rs. {sale.total_amount.toLocaleString()}
                      </p>
                      <Badge
                        variant={
                          sale.amount_paid >= sale.total_amount
                            ? "default"
                            : "secondary"
                        }
                        className="text-xs"
                      >
                        {sale.payment_method}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
