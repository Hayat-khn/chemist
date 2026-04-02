import { Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Product } from "@/types/database";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format, differenceInDays, parseISO } from "date-fns";

interface ExpiryAlertProps {
  products: Product[];
}

export function ExpiryAlert({ products }: ExpiryAlertProps) {
  const today = new Date();
  const expiringProducts = products
    .filter((p) => p.expiry_date)
    .map((p) => ({
      ...p,
      daysUntilExpiry: differenceInDays(parseISO(p.expiry_date!), today),
    }))
    .filter((p) => p.daysUntilExpiry <= 90)
    .sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry);

  if (expiringProducts.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Calendar className="h-5 w-5 text-info" />
            Expiry Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No products expiring in the next 90 days! 🎉
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Calendar className="h-5 w-5 text-info" />
          Expiry Alerts
          <Badge variant="secondary" className="ml-auto">
            {expiringProducts.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[200px]">
          <div className="space-y-3">
            {expiringProducts.map((product) => (
              <div
                key={product.id}
                className="flex items-center justify-between rounded-lg border p-3"
              >
                <div>
                  <p className="font-medium">{product.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Expires: {format(parseISO(product.expiry_date!), "MMM dd, yyyy")}
                  </p>
                </div>
                <Badge
                  variant={
                    product.daysUntilExpiry <= 0
                      ? "destructive"
                      : product.daysUntilExpiry <= 30
                      ? "outline"
                      : "secondary"
                  }
                >
                  {product.daysUntilExpiry <= 0
                    ? "Expired"
                    : `${product.daysUntilExpiry} days`}
                </Badge>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
