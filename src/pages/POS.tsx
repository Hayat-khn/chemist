import { useState, useRef, useEffect } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { useProducts } from "@/hooks/firebase/useProducts";
import { useCustomers } from "@/hooks/firebase/useCustomers";
import { useSales } from "@/hooks/firebase/useSales";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  Receipt,
  User,
  CreditCard,
  Banknote,
  CheckCircle,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { CartItem, Product } from "@/types/database";

export default function POS() {
  const { products } = useProducts();
  const { customers } = useCustomers();
  const { createSale } = useSales();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<string>("");
  const [discountAmount, setDiscountAmount] = useState(0);
  const [taxPercent, setTaxPercent] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [amountReceived, setAmountReceived] = useState("");
  const [showReceipt, setShowReceipt] = useState(false);
  const [lastSale, setLastSale] = useState<any>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    searchInputRef.current?.focus();
  }, []);

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.barcode?.toLowerCase().includes(search.toLowerCase())
  );

  const addToCart = (product: Product) => {
    if (product.quantity <= 0) {
      toast({ title: "Product out of stock!", variant: "destructive" });
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.quantity) {
          toast({ title: "Not enough stock!", variant: "destructive" });
          return prev;
        }
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setSearch("");
    searchInputRef.current?.focus();
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = item.quantity + delta;
            if (newQty <= 0) return null;
            if (newQty > item.product.quantity) {
              toast({ title: "Not enough stock!", variant: "destructive" });
              return item;
            }
            return { ...item, quantity: newQty };
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const subtotal = cart.reduce(
    (sum, item) => sum + item.product.selling_price * item.quantity,
    0
  );
  const taxAmount = (subtotal * taxPercent) / 100;
  const total = subtotal - discountAmount + taxAmount;
  const change = parseFloat(amountReceived || "0") - total;

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast({ title: "Cart is empty!", variant: "destructive" });
      return;
    }

    const amountPaid = parseFloat(amountReceived) || 0;

    try {
      const sale = await createSale.mutateAsync({
        cart,
        customerId: selectedCustomer || null,
        discountAmount,
        taxAmount,
        amountPaid,
        paymentMethod,
        notes: undefined,
      });

      setLastSale({
        ...sale,
        items: cart,
        customer: customers.find((c) => c.id === selectedCustomer),
        change: amountPaid - total,
      });
      setShowReceipt(true);

      // Reset
      setCart([]);
      setDiscountAmount(0);
      setAmountReceived("");
      setSelectedCustomer("");

      toast({ title: "Sale completed successfully!", variant: "default" });
    } catch (error) {
      toast({ title: "Error processing sale", variant: "destructive" });
    }
  };

  return (
    <MainLayout>
      <div className="grid h-[calc(100vh-6rem)] gap-6 lg:grid-cols-3">
        {/* Products Section */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={searchInputRef}
                placeholder="Scan barcode or search product..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 text-lg h-12"
              />
            </div>
          </div>

          <ScrollArea className="h-[calc(100vh-14rem)]">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.slice(0, 30).map((product) => (
                <Card
                  key={product.id}
                  className={`cursor-pointer transition-all hover:shadow-md ${
                    product.quantity <= 0 ? "opacity-50" : "hover:border-primary"
                  }`}
                  onClick={() => addToCart(product)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{product.name}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {product.category || "Uncategorized"}
                        </p>
                      </div>
                      <Badge
                        variant={
                          product.quantity === 0
                            ? "destructive"
                            : product.quantity <= product.min_stock_level
                            ? "outline"
                            : "secondary"
                        }
                        className="shrink-0"
                      >
                        {product.quantity}
                      </Badge>
                    </div>
                    <p className="mt-2 text-xl font-bold text-primary">
                      Rs. {product.selling_price.toLocaleString()}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Cart Section */}
        <Card className="flex flex-col">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              Cart
              {cart.length > 0 && (
                <Badge variant="secondary" className="ml-auto">
                  {cart.reduce((sum, item) => sum + item.quantity, 0)} items
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col">
            {/* Customer Selection */}
            <div className="mb-4">
              <Label className="text-xs text-muted-foreground">Customer (Optional)</Label>
              <Select value={selectedCustomer} onValueChange={(value) => setSelectedCustomer(value === "walk-in" ? "" : value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Walk-in customer" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="walk-in">Walk-in customer</SelectItem>
                  {customers.map((customer) => (
                    <SelectItem key={customer.id} value={customer.id}>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        {customer.name}
                        {customer.balance > 0 && (
                          <span className="text-xs text-warning">
                            (Debt: Rs. {customer.balance.toLocaleString()})
                          </span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Cart Items */}
            <ScrollArea className="flex-1 -mx-4 px-4">
              {cart.length === 0 ? (
                <div className="flex h-32 items-center justify-center text-muted-foreground">
                  <p>Scan or search products to add</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div
                      key={item.product.id}
                      className="flex items-center gap-3 rounded-lg border p-3"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{item.product.name}</p>
                        <p className="text-sm text-muted-foreground">
                          Rs. {item.product.selling_price.toLocaleString()} × {item.quantity}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateQuantity(item.product.id, -1)}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <span className="w-8 text-center font-medium">
                          {item.quantity}
                        </span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateQuantity(item.product.id, 1)}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => removeFromCart(item.product.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                      <p className="w-24 text-right font-bold">
                        Rs. {(item.product.selling_price * item.quantity).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>

            <Separator className="my-4" />

            {/* Totals */}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>Rs. {subtotal.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>Discount</span>
                <Input
                  type="number"
                  value={discountAmount || ""}
                  onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
                  className="h-8 w-24 text-right"
                  placeholder="0"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>Tax %</span>
                <Input
                  type="number"
                  value={taxPercent || ""}
                  onChange={(e) => setTaxPercent(parseFloat(e.target.value) || 0)}
                  className="h-8 w-24 text-right"
                  placeholder="0"
                />
              </div>
              <Separator />
              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>
                <span className="text-primary">Rs. {total.toLocaleString()}</span>
              </div>
            </div>

            <Separator className="my-4" />

            {/* Payment */}
            <div className="space-y-4">
              <div className="flex gap-2">
                <Button
                  variant={paymentMethod === "cash" ? "default" : "outline"}
                  className="flex-1"
                  onClick={() => setPaymentMethod("cash")}
                >
                  <Banknote className="mr-2 h-4 w-4" />
                  Cash
                </Button>
                <Button
                  variant={paymentMethod === "card" ? "default" : "outline"}
                  className="flex-1"
                  onClick={() => setPaymentMethod("card")}
                >
                  <CreditCard className="mr-2 h-4 w-4" />
                  Card
                </Button>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground">Amount Received</Label>
                <Input
                  type="number"
                  value={amountReceived}
                  onChange={(e) => setAmountReceived(e.target.value)}
                  placeholder={total.toString()}
                  className="text-lg h-12"
                />
                {change > 0 && (
                  <p className="mt-1 text-sm text-success font-medium">
                    Change: Rs. {change.toLocaleString()}
                  </p>
                )}
              </div>

              <Button
                className="w-full h-12 text-lg"
                onClick={handleCheckout}
                disabled={cart.length === 0 || createSale.isPending}
              >
                <Receipt className="mr-2 h-5 w-5" />
                {createSale.isPending ? "Processing..." : "Complete Sale"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Receipt Dialog */}
      <Dialog open={showReceipt} onOpenChange={setShowReceipt}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-success">
              <CheckCircle className="h-5 w-5" />
              Sale Completed!
            </DialogTitle>
          </DialogHeader>
          {lastSale && (
            <div className="space-y-4 font-mono text-sm">
              <div className="text-center border-b pb-4">
                <h2 className="text-xl font-bold">Faisal Chemist</h2>
                <p className="text-muted-foreground">Pharmacy</p>
              </div>
              <div className="space-y-1">
                {lastSale.items.map((item: CartItem) => (
                  <div key={item.product.id} className="flex justify-between">
                    <span>
                      {item.product.name} × {item.quantity}
                    </span>
                    <span>
                      Rs. {(item.product.selling_price * item.quantity).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
              <Separator />
              <div className="space-y-1">
                <div className="flex justify-between font-bold">
                  <span>Total</span>
                  <span>Rs. {lastSale.total_amount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Paid</span>
                  <span>Rs. {lastSale.amount_paid.toLocaleString()}</span>
                </div>
                {lastSale.change > 0 && (
                  <div className="flex justify-between text-success">
                    <span>Change</span>
                    <span>Rs. {lastSale.change.toLocaleString()}</span>
                  </div>
                )}
              </div>
              {lastSale.customer && (
                <div className="border-t pt-4">
                  <p>Customer: {lastSale.customer.name}</p>
                </div>
              )}
              <div className="text-center text-muted-foreground text-xs">
                <p>Thank you for your purchase!</p>
              </div>
            </div>
          )}
          <Button onClick={() => setShowReceipt(false)} className="w-full">
            Close
          </Button>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
