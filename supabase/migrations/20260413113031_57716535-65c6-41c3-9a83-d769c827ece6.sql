
-- 1. Tighten permissive write policies on business tables

-- customers: restrict INSERT/UPDATE to admin or cashier roles
DROP POLICY IF EXISTS "Authenticated users can insert customers" ON public.customers;
CREATE POLICY "Auth role insert customers" ON public.customers FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'cashier'));

DROP POLICY IF EXISTS "Authenticated users can update customers" ON public.customers;
CREATE POLICY "Auth role update customers" ON public.customers FOR UPDATE TO authenticated
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'cashier'));

-- invoices: restrict INSERT/UPDATE to admin or cashier
DROP POLICY IF EXISTS "Authenticated insert invoices" ON public.invoices;
CREATE POLICY "Auth role insert invoices" ON public.invoices FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'cashier'));

DROP POLICY IF EXISTS "Authenticated update invoices" ON public.invoices;
CREATE POLICY "Auth role update invoices" ON public.invoices FOR UPDATE TO authenticated
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'cashier'));

-- invoice_items: restrict INSERT to admin or cashier
DROP POLICY IF EXISTS "Authenticated insert invoice_items" ON public.invoice_items;
CREATE POLICY "Auth role insert invoice_items" ON public.invoice_items FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'cashier'));

-- expenses: restrict INSERT to admin or cashier
DROP POLICY IF EXISTS "Auth insert expenses" ON public.expenses;
CREATE POLICY "Auth role insert expenses" ON public.expenses FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'cashier'));

-- notifications: restrict INSERT/UPDATE to admin or cashier
DROP POLICY IF EXISTS "Auth insert notifications" ON public.notifications;
CREATE POLICY "Auth role insert notifications" ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'cashier'));

DROP POLICY IF EXISTS "Auth update notifications" ON public.notifications;
CREATE POLICY "Auth role update notifications" ON public.notifications FOR UPDATE TO authenticated
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'cashier'));

-- sale_returns: restrict INSERT to admin or cashier
DROP POLICY IF EXISTS "Admins manage sale_returns" ON public.sale_returns;
CREATE POLICY "Auth role insert sale_returns" ON public.sale_returns FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'cashier'));

-- stock_adjustments: restrict INSERT to admin or cashier
DROP POLICY IF EXISTS "Authenticated insert stock_adjustments" ON public.stock_adjustments;
CREATE POLICY "Auth role insert stock_adjustments" ON public.stock_adjustments FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'cashier'));

-- store_usage: restrict INSERT to admin or cashier
DROP POLICY IF EXISTS "Auth insert store_usage" ON public.store_usage;
CREATE POLICY "Auth role insert store_usage" ON public.store_usage FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'cashier'));

-- wallet_transactions: restrict INSERT to admin or cashier
DROP POLICY IF EXISTS "Auth insert wallet_transactions" ON public.wallet_transactions;
CREATE POLICY "Auth role insert wallet_transactions" ON public.wallet_transactions FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'cashier'));

-- 2. Fix function search_path on functions missing it

CREATE OR REPLACE FUNCTION public.process_sale_return(p_invoice_id uuid, p_items jsonb, p_reason text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY INVOKER
 SET search_path = 'public'
AS $function$
DECLARE
  item RECORD;
  total_refund DECIMAL := 0;
  invoice_total DECIMAL;
  existing_return_qty INT;
  new_status TEXT;
BEGIN
  FOR item IN SELECT * FROM jsonb_to_recordset(p_items) AS x(invoice_item_id UUID, product_id UUID, quantity INT, unit_price DECIMAL)
  LOOP
    SELECT COALESCE(SUM(quantity), 0) INTO existing_return_qty
    FROM sale_returns
    WHERE invoice_id = p_invoice_id AND product_id = item.product_id;

    IF item.quantity > (SELECT quantity FROM invoice_items WHERE id = item.invoice_item_id) - existing_return_qty THEN
      RETURN jsonb_build_object('success', false, 'error', 'الكمية المرتجعة تتجاوز المتاح');
    END IF;

    total_refund := total_refund + (item.quantity * item.unit_price);
  END LOOP;

  FOR item IN SELECT * FROM jsonb_to_recordset(p_items) AS x(invoice_item_id UUID, product_id UUID, quantity INT, unit_price DECIMAL)
  LOOP
    INSERT INTO sale_returns (invoice_id, product_id, quantity, refund_amount, reason, created_at)
    VALUES (p_invoice_id, item.product_id, item.quantity, item.quantity * item.unit_price, p_reason, NOW());

    UPDATE products
    SET quantity = quantity + item.quantity
    WHERE id = item.product_id;
  END LOOP;

  SELECT final_total INTO invoice_total FROM invoices WHERE id = p_invoice_id;
  IF total_refund >= invoice_total THEN
    new_status := 'full';
  ELSE
    new_status := 'partial';
  END IF;
  UPDATE invoices SET return_status = new_status WHERE id = p_invoice_id;

  RETURN jsonb_build_object('success', true, 'refund_amount', total_refund);
END;
$function$;

CREATE OR REPLACE FUNCTION public.decrement_product_quantity(p_product_id uuid, p_quantity integer)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path = 'public'
AS $function$
BEGIN
  UPDATE products SET quantity = quantity - p_quantity WHERE id = p_product_id AND quantity >= p_quantity;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'الكمية غير كافية';
  END IF;
END;
$function$;

-- create_invoice_transaction already has SECURITY DEFINER (needed for cross-table atomicity)
-- Add search_path to it
CREATE OR REPLACE FUNCTION public.create_invoice_transaction(p_customer_id uuid, p_subtotal numeric, p_discount_amount numeric, p_points_used integer, p_points_discount numeric, p_wallet_deduction numeric, p_final_total numeric, p_points_earned integer, p_payment_method text, p_created_by uuid, p_discount_code_ids uuid[], p_cart_items jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = 'public'
AS $function$
DECLARE
  v_invoice_id UUID;
  v_item JSONB;
  v_product_id UUID;
  v_quantity INT;
  v_old_points INT;
BEGIN
  INSERT INTO invoices (
    customer_id, subtotal, discount_amount, points_used, points_discount,
    final_total, payment_method, created_by, discount_code_ids
  ) VALUES (
    p_customer_id, p_subtotal, p_discount_amount, p_points_used, p_points_discount,
    p_final_total, p_payment_method, p_created_by, p_discount_code_ids
  ) RETURNING id INTO v_invoice_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_cart_items)
  LOOP
    v_product_id := (v_item->>'product_id')::UUID;
    v_quantity := (v_item->>'quantity')::INT;

    INSERT INTO invoice_items (invoice_id, product_id, quantity, unit_price, total_price)
    VALUES (
      v_invoice_id,
      v_product_id,
      v_quantity,
      (v_item->>'unit_price')::DECIMAL,
      (v_item->>'unit_price')::DECIMAL * v_quantity
    );

    UPDATE products 
    SET quantity = quantity - v_quantity 
    WHERE id = v_product_id AND type = 'product' AND quantity >= v_quantity;
    
    IF NOT FOUND THEN
      RAISE EXCEPTION 'الكمية غير كافية للمنتج %', v_product_id;
    END IF;
  END LOOP;

  IF p_customer_id IS NOT NULL THEN
    SELECT points INTO v_old_points FROM customers WHERE id = p_customer_id;
    
    UPDATE customers 
    SET 
      points = v_old_points - p_points_used + p_points_earned,
      total_spent = total_spent + p_final_total,
      wallet_balance = wallet_balance - p_wallet_deduction
    WHERE id = p_customer_id;

    IF p_wallet_deduction > 0 THEN
      INSERT INTO wallet_transactions (customer_id, amount, type, balance_after, note, created_by)
      VALUES (
        p_customer_id, 
        -p_wallet_deduction, 
        'withdraw', 
        (SELECT wallet_balance FROM customers WHERE id = p_customer_id), 
        'خصم من المحفظة - فاتورة', 
        p_created_by
      );
    END IF;
  END IF;

  IF array_length(p_discount_code_ids, 1) > 0 THEN
    UPDATE discount_codes 
    SET used_count = used_count + 1 
    WHERE id = ANY(p_discount_code_ids);
  END IF;

  RETURN v_invoice_id;
EXCEPTION
  WHEN OTHERS THEN
    RAISE;
END;
$function$;
