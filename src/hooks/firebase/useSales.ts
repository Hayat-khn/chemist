import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  addDoc,
  doc,
  updateDoc,
  increment,
  serverTimestamp,
  where,
  getDocs,
} from "firebase/firestore";
import { db } from "@/integrations/firebase/client";
import { Sale, SaleItem, CartItem } from "@/types/database";

export function useSales() {
  const queryClient = useQueryClient();
  const [sales, setSales] = useState<Sale[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Real-time subscription to Firestore
  useEffect(() => {
    const q = query(collection(db, "sales"), orderBy("created_at", "desc"));
    
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const salesData = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          created_at: doc.data().created_at?.toDate?.()?.toISOString() || new Date().toISOString(),
        })) as Sale[];
        setSales(salesData);
        setIsLoading(false);
      },
      (err) => {
        console.error("Error fetching sales:", err);
        setError(err as Error);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const createSale = useMutation({
    mutationFn: async ({
      cart,
      customerId,
      discountAmount,
      taxAmount,
      amountPaid,
      paymentMethod,
      notes,
    }: {
      cart: CartItem[];
      customerId: string | null;
      discountAmount: number;
      taxAmount: number;
      amountPaid: number;
      paymentMethod: string;
      notes?: string;
    }) => {
      const subtotal = cart.reduce(
        (sum, item) => sum + item.product.selling_price * item.quantity,
        0
      );
      const totalAmount = subtotal - discountAmount + taxAmount;

      // Create sale document
      const saleRef = await addDoc(collection(db, "sales"), {
        customer_id: customerId,
        subtotal,
        discount_amount: discountAmount,
        tax_amount: taxAmount,
        total_amount: totalAmount,
        amount_paid: amountPaid,
        payment_method: paymentMethod,
        status: "completed",
        notes: notes || null,
        created_at: serverTimestamp(),
      });

      // Create sale items as subcollection
      for (const item of cart) {
        await addDoc(collection(db, "sale_items"), {
          sale_id: saleRef.id,
          product_id: item.product.id,
          product_name: item.product.name,
          quantity: item.quantity,
          unit_price: item.product.selling_price,
          total_price: item.product.selling_price * item.quantity,
          created_at: serverTimestamp(),
        });

        // Update product quantity
        const productRef = doc(db, "products", item.product.id);
        await updateDoc(productRef, {
          quantity: increment(-item.quantity),
          updated_at: serverTimestamp(),
        });
      }

      // Update customer balance if customer selected
      if (customerId) {
        const customerRef = doc(db, "customers", customerId);
        await updateDoc(customerRef, {
          total_purchases: increment(totalAmount),
          total_paid: increment(amountPaid),
          balance: increment(totalAmount - amountPaid),
          updated_at: serverTimestamp(),
        });
      }

      return { id: saleRef.id, total_amount: totalAmount, amount_paid: amountPaid };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
  });

  return {
    sales,
    isLoading,
    error,
    createSale,
  };
}

export function useSaleItems(saleId: string) {
  return useQuery({
    queryKey: ["sale-items", saleId],
    queryFn: async () => {
      const q = query(collection(db, "sale_items"), where("sale_id", "==", saleId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        created_at: doc.data().created_at?.toDate?.()?.toISOString() || new Date().toISOString(),
      })) as SaleItem[];
    },
    enabled: !!saleId,
  });
}
