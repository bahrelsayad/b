
-- Add return_status to invoices
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS return_status text NOT NULL DEFAULT 'none';

-- Create atomic return function
CREATE OR REPLACE FUNCTION public.process_sale_return(
  p_invoice_id uuid,
  p_items jsonb, -- array of {invoice_item_id, product_id, quantity, unit_price}
  p_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item jsonb;
  v_original_qty int;
  v_already_returned int;
  v_return_qty int;
  v_product_id uuid;
  v_unit_price numeric;
  v_current_stock int;
  v_product_type text;
  v_total_refund numeric := 0;
  v_return_id uuid;
  v_all_fully_returned boolean := true;
  v_any_returned boolean := false;
  v_inv_item record;
BEGIN
  -- Verify invoice exists and is not fully returned
  IF NOT EXISTS (SELECT 1 FROM invoices WHERE id = p_invoice_id) THEN
    RETURN jsonb_build_object('success', false, 'error', 'الفاتورة غير موجودة');
  END IF;

  IF (SELECT return_status FROM invoices WHERE id = p_invoice_id) = 'full' THEN
    RETURN jsonb_build_object('success', false, 'error', 'هذه الفاتورة مرتجعة بالكامل بالفعل');
  END IF;

  -- Process each item
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'product_id')::uuid;
    v_return_qty := (v_item->>'quantity')::int;
    v_unit_price := (v_item->>'unit_price')::numeric;

    IF v_return_qty <= 0 THEN CONTINUE; END IF;

    -- Get original quantity from invoice_items
    SELECT quantity INTO v_original_qty
    FROM invoice_items
    WHERE invoice_id = p_invoice_id AND product_id = v_product_id
    LIMIT 1;

    IF v_original_qty IS NULL THEN
      RETURN jsonb_build_object('success', false, 'error', 'منتج غير موجود في الفاتورة');
    END IF;

    -- Get already returned quantity
    SELECT COALESCE(SUM(quantity), 0) INTO v_already_returned
    FROM sale_returns
    WHERE invoice_id = p_invoice_id AND product_id = v_product_id;

    IF v_return_qty > (v_original_qty - v_already_returned) THEN
      RETURN jsonb_build_object('success', false, 'error', 
        'الكمية المرتجعة تتجاوز المتاح. المتاح: ' || (v_original_qty - v_already_returned));
    END IF;

    -- Insert sale return
    INSERT INTO sale_returns (invoice_id, product_id, quantity, refund_amount, reason)
    VALUES (p_invoice_id, v_product_id, v_return_qty, v_return_qty * v_unit_price, p_reason);

    -- Update stock for products (not services)
    SELECT type, quantity INTO v_product_type, v_current_stock
    FROM products WHERE id = v_product_id;

    IF v_product_type = 'product' THEN
      UPDATE products SET quantity = v_current_stock + v_return_qty WHERE id = v_product_id;

      -- Log stock adjustment
      INSERT INTO stock_adjustments (product_id, quantity, type, note)
      VALUES (v_product_id, v_return_qty, 'return_in', 
        'مرتجع بيع - فاتورة: ' || p_invoice_id::text);
    END IF;

    v_total_refund := v_total_refund + (v_return_qty * v_unit_price);
  END LOOP;

  -- Determine invoice return status
  FOR v_inv_item IN 
    SELECT ii.product_id, ii.quantity as original_qty,
           COALESCE((SELECT SUM(sr.quantity) FROM sale_returns sr 
                     WHERE sr.invoice_id = p_invoice_id AND sr.product_id = ii.product_id), 0) as returned_qty
    FROM invoice_items ii WHERE ii.invoice_id = p_invoice_id
  LOOP
    IF v_inv_item.returned_qty > 0 THEN
      v_any_returned := true;
    END IF;
    IF v_inv_item.returned_qty < v_inv_item.original_qty THEN
      v_all_fully_returned := false;
    END IF;
  END LOOP;

  IF v_all_fully_returned AND v_any_returned THEN
    UPDATE invoices SET return_status = 'full' WHERE id = p_invoice_id;
  ELSIF v_any_returned THEN
    UPDATE invoices SET return_status = 'partial' WHERE id = p_invoice_id;
  END IF;

  RETURN jsonb_build_object('success', true, 'refund_amount', v_total_refund);
END;
$$;
