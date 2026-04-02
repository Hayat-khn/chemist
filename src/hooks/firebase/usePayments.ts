import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
} from "firebase/firestore";
import { db } from "@/integrations/firebase/client";
import { Payment } from "@/types/database";

export function usePayments(customerId?: string) {
  const queryClient = useQueryClient();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Real-time subscription to Firestore
  useEffect(() => {
    let q = query(collection(db, "payments"), orderBy("created_at", "desc"));
    
    if (customerId) {
      q = query(
        collection(db, "payments"),
        where("customer_id", "==", customerId),
        orderBy("created_at", "desc")
      );
    }
    
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const paymentsData = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          created_at: doc.data().created_at?.toDate?.()?.toISOString() || new Date().toISOString(),
        })) as Payment[];
        setPayments(paymentsData);
        setIsLoading(false);
      },
      (err) => {
        console.error("Error fetching payments:", err);
        setError(err as Error);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [customerId]);

  const addPayment = useMutation({
    mutationFn: async (payment: Omit<Payment, "id" | "created_at">) => {
      // Add payment document
      const docRef = await addDoc(collection(db, "payments"), {
        ...payment,
        created_at: serverTimestamp(),
      });

      // Update customer balance
      const customerRef = doc(db, "customers", payment.customer_id);
      await updateDoc(customerRef, {
        total_paid: increment(payment.amount),
        balance: increment(-payment.amount),
        updated_at: serverTimestamp(),
      });

      return { id: docRef.id, ...payment };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
  });

  return {
    payments,
    isLoading,
    error,
    addPayment,
  };
}
