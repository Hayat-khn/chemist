import { useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { useCustomers } from "@/hooks/firebase/useCustomers";
import { usePayments } from "@/hooks/firebase/usePayments";
import { Button } from "@/components/ui/button";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Users,
  CreditCard,
  Phone,
  Mail,
  DollarSign,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Customer } from "@/types/database";
import { format, parseISO } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

export default function Customers() {
  const { customers, isLoading, addCustomer, updateCustomer, deleteCustomer } = useCustomers();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");

  const { payments, addPayment } = usePayments(selectedCustomer?.id);

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
  });

  const filteredCustomers = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone?.toLowerCase().includes(search.toLowerCase())
  );

  const resetForm = () => {
    setFormData({ name: "", phone: "", email: "", address: "" });
  };

  const handleAdd = async () => {
    try {
      await addCustomer.mutateAsync({
        name: formData.name,
        phone: formData.phone || null,
        email: formData.email || null,
        address: formData.address || null,
      });
      toast({ title: "Customer added successfully!" });
      setIsAddOpen(false);
      resetForm();
    } catch (error) {
      toast({ title: "Error adding customer", variant: "destructive" });
    }
  };

  const handleEdit = async () => {
    if (!editingCustomer) return;
    try {
      await updateCustomer.mutateAsync({
        id: editingCustomer.id,
        name: formData.name,
        phone: formData.phone || null,
        email: formData.email || null,
        address: formData.address || null,
      });
      toast({ title: "Customer updated successfully!" });
      setIsEditOpen(false);
      setEditingCustomer(null);
      resetForm();
    } catch (error) {
      toast({ title: "Error updating customer", variant: "destructive" });
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteCustomer.mutateAsync(deleteId);
      toast({ title: "Customer deleted successfully!" });
      setDeleteId(null);
    } catch (error) {
      toast({ title: "Cannot delete customer - they may have sales", variant: "destructive" });
    }
  };

  const handlePayment = async () => {
    if (!selectedCustomer || !paymentAmount) return;
    try {
      await addPayment.mutateAsync({
        customer_id: selectedCustomer.id,
        sale_id: null,
        amount: parseFloat(paymentAmount),
        payment_method: "cash",
        notes: null,
      });
      toast({ title: "Payment recorded successfully!" });
      setPaymentAmount("");
      setIsPaymentOpen(false);
    } catch (error) {
      toast({ title: "Error recording payment", variant: "destructive" });
    }
  };

  const openEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setFormData({
      name: customer.name,
      phone: customer.phone || "",
      email: customer.email || "",
      address: customer.address || "",
    });
    setIsEditOpen(true);
  };

  const openCustomerDetails = (customer: Customer) => {
    setSelectedCustomer(customer);
  };

  const CustomerForm = ({ onSubmit, buttonText }: { onSubmit: () => void; buttonText: string }) => (
    <div className="grid gap-4 py-4">
      <div className="space-y-2">
        <Label htmlFor="name">Customer Name *</Label>
        <Input
          id="name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="Ali Khan"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="phone">Phone Number</Label>
        <Input
          id="phone"
          value={formData.phone}
          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          placeholder="0300-1234567"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          placeholder="ali@example.com"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="address">Address</Label>
        <Input
          id="address"
          value={formData.address}
          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
          placeholder="123 Main Street, Lahore"
        />
      </div>
      <Button onClick={onSubmit} disabled={!formData.name} className="mt-4">
        {buttonText}
      </Button>
    </div>
  );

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

  const totalDebt = customers.reduce((sum, c) => sum + c.balance, 0);

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Customers</h1>
            <p className="text-muted-foreground">
              Manage customer accounts and debt ({customers.length} customers)
            </p>
          </div>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}>
                <Plus className="mr-2 h-4 w-4" />
                Add Customer
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Customer</DialogTitle>
              </DialogHeader>
              <CustomerForm onSubmit={handleAdd} buttonText="Add Customer" />
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="rounded-xl bg-primary/10 p-3">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Customers</p>
                <p className="text-2xl font-bold">{customers.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="rounded-xl bg-warning/10 p-3">
                <CreditCard className="h-6 w-6 text-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Outstanding</p>
                <p className="text-2xl font-bold">Rs. {totalDebt.toLocaleString()}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="rounded-xl bg-success/10 p-3">
                <DollarSign className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">With Debt</p>
                <p className="text-2xl font-bold">
                  {customers.filter((c) => c.balance > 0).length}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Customers Table */}
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Total Purchases</TableHead>
                <TableHead>Total Paid</TableHead>
                <TableHead>Balance (Udhar)</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCustomers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <Users className="h-8 w-8 text-muted-foreground" />
                      <p className="text-muted-foreground">No customers found</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredCustomers.map((customer) => (
                  <TableRow
                    key={customer.id}
                    className="cursor-pointer"
                    onClick={() => openCustomerDetails(customer)}
                  >
                    <TableCell>
                      <p className="font-medium">{customer.name}</p>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1 text-sm">
                        {customer.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {customer.phone}
                          </span>
                        )}
                        {customer.email && (
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {customer.email}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>Rs. {customer.total_purchases.toLocaleString()}</TableCell>
                    <TableCell>Rs. {customer.total_paid.toLocaleString()}</TableCell>
                    <TableCell>
                      <Badge
                        variant={customer.balance > 0 ? "destructive" : "secondary"}
                      >
                        Rs. {customer.balance.toLocaleString()}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedCustomer(customer);
                            setIsPaymentOpen(true);
                          }}
                          disabled={customer.balance <= 0}
                        >
                          <DollarSign className="mr-1 h-4 w-4" />
                          Receive
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(customer)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteId(customer.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Edit Dialog */}
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Customer</DialogTitle>
            </DialogHeader>
            <CustomerForm onSubmit={handleEdit} buttonText="Update Customer" />
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation */}
        <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Customer?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the customer
                and all their records.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Payment Dialog */}
        <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Receive Payment</DialogTitle>
            </DialogHeader>
            {selectedCustomer && (
              <div className="space-y-4 py-4">
                <div className="rounded-lg bg-muted p-4">
                  <p className="font-medium">{selectedCustomer.name}</p>
                  <p className="text-sm text-muted-foreground">
                    Outstanding: Rs. {selectedCustomer.balance.toLocaleString()}
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Payment Amount</Label>
                  <Input
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="Enter amount"
                  />
                </div>
                <Button
                  onClick={handlePayment}
                  disabled={!paymentAmount || parseFloat(paymentAmount) <= 0}
                  className="w-full"
                >
                  Record Payment
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Customer Details Sheet */}
        <Sheet open={!!selectedCustomer && !isPaymentOpen} onOpenChange={() => setSelectedCustomer(null)}>
          <SheetContent className="sm:max-w-lg">
            <SheetHeader>
              <SheetTitle>{selectedCustomer?.name}</SheetTitle>
            </SheetHeader>
            {selectedCustomer && (
              <div className="mt-6 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <Card>
                    <CardContent className="pt-4">
                      <p className="text-sm text-muted-foreground">Total Purchases</p>
                      <p className="text-xl font-bold">
                        Rs. {selectedCustomer.total_purchases.toLocaleString()}
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4">
                      <p className="text-sm text-muted-foreground">Balance</p>
                      <p className={`text-xl font-bold ${selectedCustomer.balance > 0 ? "text-destructive" : "text-success"}`}>
                        Rs. {selectedCustomer.balance.toLocaleString()}
                      </p>
                    </CardContent>
                  </Card>
                </div>

                <div>
                  <h4 className="mb-3 font-medium">Contact Info</h4>
                  <div className="space-y-2 text-sm">
                    {selectedCustomer.phone && (
                      <p className="flex items-center gap-2">
                        <Phone className="h-4 w-4" />
                        {selectedCustomer.phone}
                      </p>
                    )}
                    {selectedCustomer.email && (
                      <p className="flex items-center gap-2">
                        <Mail className="h-4 w-4" />
                        {selectedCustomer.email}
                      </p>
                    )}
                    {selectedCustomer.address && (
                      <p>{selectedCustomer.address}</p>
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="mb-3 font-medium">Recent Payments</h4>
                  <ScrollArea className="h-[200px]">
                    {payments.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No payments yet</p>
                    ) : (
                      <div className="space-y-2">
                        {payments.map((payment) => (
                          <div
                            key={payment.id}
                            className="flex items-center justify-between rounded-lg border p-3"
                          >
                            <div>
                              <p className="font-medium">Rs. {payment.amount.toLocaleString()}</p>
                              <p className="text-xs text-muted-foreground">
                                {format(parseISO(payment.created_at), "MMM dd, yyyy HH:mm")}
                              </p>
                            </div>
                            <Badge variant="secondary">{payment.payment_method}</Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </div>

                {selectedCustomer.balance > 0 && (
                  <Button
                    className="w-full"
                    onClick={() => setIsPaymentOpen(true)}
                  >
                    <DollarSign className="mr-2 h-4 w-4" />
                    Receive Payment
                  </Button>
                )}
              </div>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </MainLayout>
  );
}
