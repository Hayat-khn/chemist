import { CreditCard } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Customer } from "@/types/database";
import { ScrollArea } from "@/components/ui/scroll-area";

interface TopDebtorsProps {
  customers: Customer[];
}

export function TopDebtors({ customers }: TopDebtorsProps) {
  const debtors = customers
    .filter((c) => c.balance > 0)
    .sort((a, b) => b.balance - a.balance)
    .slice(0, 10);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <CreditCard className="h-5 w-5 text-warning" />
          Top Debtors (Udhar)
          {debtors.length > 0 && (
            <Badge variant="outline" className="ml-auto">
              Rs. {debtors.reduce((sum, c) => sum + c.balance, 0).toLocaleString()}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {debtors.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No outstanding debts! 🎉
          </p>
        ) : (
          <ScrollArea className="h-[200px]">
            <div className="space-y-3">
              {debtors.map((customer) => (
                <div
                  key={customer.id}
                  className="flex items-center justify-between rounded-lg border border-warning/20 bg-warning/5 p-3"
                >
                  <div>
                    <p className="font-medium">{customer.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {customer.phone || "No phone"}
                    </p>
                  </div>
                  <Badge variant="outline" className="font-mono text-warning">
                    Rs. {customer.balance.toLocaleString()}
                  </Badge>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
