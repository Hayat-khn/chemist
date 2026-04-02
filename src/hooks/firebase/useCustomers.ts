import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/integrations/firebase/client";
import { Customer } from "@/types/database";

export function useCustomers() {
  const queryClient = useQueryClient();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Real-time subscription to Firestore
  useEffect(() => {
    const q = query(collection(db, "customers"), orderBy("name"));
    
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const customersData = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          total_purchases: doc.data().total_purchases || 0,
          total_paid: doc.data().total_paid || 0,
          balance: doc.data().balance || 0,
          created_at: doc.data().created_at?.toDate?.()?.toISOString() || new Date().toISOString(),
          updated_at: doc.data().updated_at?.toDate?.()?.toISOString() || new Date().toISOString(),
        })) as Customer[];
        setCustomers(customersData);
        setIsLoading(false);
      },
      (err) => {
        console.error("Error fetching customers:", err);
        setError(err as Error);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const addCustomer = useMutation({
    mutationFn: async (customer: Omit<Customer, "id" | "created_at" | "updated_at" | "total_purchases" | "total_paid" | "balance">) => {
      const docRef = await addDoc(collection(db, "customers"), {
        ...customer,
        total_purchases: 0,
        total_paid: 0,
        balance: 0,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
      return { id: docRef.id, ...customer };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
  });

  const updateCustomer = useMutation({
    mutationFn: async ({ id, ...customer }: Partial<Customer> & { id: string }) => {
      const docRef = doc(db, "customers", id);
      await updateDoc(docRef, {
        ...customer,
        updated_at: serverTimestamp(),
      });
      return { id, ...customer };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
  });

  const deleteCustomer = useMutation({
    mutationFn: async (id: string) => {
      const docRef = doc(db, "customers", id);
      await deleteDoc(docRef);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
  });

  return {
    customers,
    isLoading,
    error,
    addCustomer,
    updateCustomer,
    deleteCustomer,
  };
}
