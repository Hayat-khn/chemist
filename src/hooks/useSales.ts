import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Sale, SaleItem, CartItem } from "@/types/database";
import { useEffect } from "react";

export function useSales() {
  const queryClient = useQueryClient();

  const { data: sales = [], isLoading, error } = useQuery({
    queryKey: ["sales"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sales")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Sale[];
    },
  });

  // Real-time subscription
  useEffect(() => {
    const channel = supabase
      .channel("sales-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sales" },
        () => {
          queryClient.invalidateQueries({ queryKey: ["sales"] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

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

      // Create sale
      const { data: sale, error: saleError } = await supabase
        .from("sales")
        .insert({
          customer_id: customerId,
          subtotal,
          discount_amount: discountAmount,
          tax_amount: taxAmount,
          total_amount: totalAmount,
          amount_paid: amountPaid,
          payment_method: paymentMethod,
          notes,
        })
        .select()
        .single();

      if (saleError) throw saleError;

      // Create sale items
      const saleItems = cart.map((item) => ({
        sale_id: sale.id,
        product_id: item.product.id,
        product_name: item.product.name,
        quantity: item.quantity,
        unit_price: item.product.selling_price,
        total_price: item.product.selling_price * item.quantity,
      }));

      const { error: itemsError } = await supabase
        .from("sale_items")
        .insert(saleItems);

      if (itemsError) throw itemsError;

      return sale;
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
      const { data, error } = await supabase
        .from("sale_items")
        .select("*")
        .eq("sale_id", saleId);
      if (error) throw error;
      return data as SaleItem[];
    },
    enabled: !!saleId,
  });
}
