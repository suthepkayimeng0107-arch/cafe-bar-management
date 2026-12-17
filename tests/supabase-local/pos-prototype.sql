-- CI experiment only, NOT an application migration or approved permission model.
-- All fixtures and tables are created in an isolated disposable Supabase stack.
CREATE TABLE public.cafe_test_members (
  branch_id uuid NOT NULL, user_id uuid NOT NULL, can_sell boolean NOT NULL DEFAULT false,
  PRIMARY KEY (branch_id, user_id)
);
CREATE TABLE public.cafe_test_items (
  branch_id uuid NOT NULL, id text NOT NULL, name text NOT NULL,
  price_satang bigint NOT NULL CHECK (price_satang >= 0 AND price_satang <= 10000000),
  stock integer NOT NULL CHECK (stock >= 0), PRIMARY KEY (branch_id, id)
);
CREATE TABLE public.cafe_test_sales (
  branch_id uuid NOT NULL, id uuid NOT NULL, actor_id uuid NOT NULL,
  payload jsonb NOT NULL, total_satang bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (branch_id, id)
);
CREATE TABLE public.cafe_test_sale_lines (
  branch_id uuid NOT NULL, sale_id uuid NOT NULL, item_id text NOT NULL,
  item_name text NOT NULL, quantity integer NOT NULL CHECK (quantity > 0), price_satang bigint NOT NULL CHECK (price_satang >= 0),
  PRIMARY KEY (branch_id, sale_id, item_id),
  FOREIGN KEY (branch_id, sale_id) REFERENCES public.cafe_test_sales(branch_id,id),
  FOREIGN KEY (branch_id, item_id) REFERENCES public.cafe_test_items(branch_id,id)
);
ALTER TABLE public.cafe_test_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cafe_test_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cafe_test_sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cafe_test_sale_lines ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.cafe_test_members, public.cafe_test_items, public.cafe_test_sales, public.cafe_test_sale_lines FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.cafe_test_members, public.cafe_test_items, public.cafe_test_sales, public.cafe_test_sale_lines TO authenticated;
CREATE POLICY test_member_self ON public.cafe_test_members FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY test_item_branch ON public.cafe_test_items FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.cafe_test_members m WHERE m.branch_id = cafe_test_items.branch_id AND m.user_id = (SELECT auth.uid())));
CREATE POLICY test_sale_branch ON public.cafe_test_sales FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.cafe_test_members m WHERE m.branch_id = cafe_test_sales.branch_id AND m.user_id = (SELECT auth.uid())));
CREATE POLICY test_line_branch ON public.cafe_test_sale_lines FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.cafe_test_members m WHERE m.branch_id = cafe_test_sale_lines.branch_id AND m.user_id = (SELECT auth.uid())));

-- Prototype only: real identity, permissions, pricing, recipes, tax and payment rules remain unapproved.
CREATE FUNCTION public.cafe_test_checkout(p_branch uuid, p_request uuid, p_payment text, p_items jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
  actor uuid := auth.uid(); item record; chosen record; prior record;
  qty integer; total bigint := 0; inserted uuid;
  payload jsonb;
BEGIN
  IF actor IS NULL OR p_branch IS NULL OR p_request IS NULL OR p_payment IS NULL OR p_payment NOT IN ('cash','transfer') OR p_items IS NULL OR jsonb_typeof(p_items) <> 'object' OR p_items = '{}'::jsonb THEN
    RAISE EXCEPTION 'invalid request' USING ERRCODE = '22023';
  END IF;
  -- Membership is locked so revocation cannot race the transaction.
  PERFORM 1 FROM public.cafe_test_members WHERE branch_id=p_branch AND user_id=actor AND can_sell FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
  IF (SELECT count(*) FROM jsonb_object_keys(p_items)) > 20 THEN RAISE EXCEPTION 'too many items' USING ERRCODE='22023'; END IF;
  FOR item IN SELECT key, value FROM jsonb_each(p_items) ORDER BY key LOOP
    IF item.key !~ '^[a-z]{1,30}$' OR jsonb_typeof(item.value) <> 'number' OR item.value::text !~ '^[1-9][0-9]{0,2}$' OR item.value::text::integer > 100 THEN
      RAISE EXCEPTION 'invalid quantity' USING ERRCODE='22023';
    END IF;
  END LOOP;
  payload := jsonb_build_object('payment', p_payment, 'items', p_items);
  INSERT INTO public.cafe_test_sales (branch_id,id,actor_id,payload) VALUES (p_branch,p_request,actor,payload)
    ON CONFLICT DO NOTHING RETURNING id INTO inserted;
  IF inserted IS NULL THEN
    SELECT actor_id, cafe_test_sales.payload, total_satang INTO STRICT prior FROM public.cafe_test_sales WHERE branch_id=p_branch AND id=p_request;
    IF prior.actor_id <> actor OR prior.payload <> payload THEN RAISE EXCEPTION 'request conflict' USING ERRCODE='22023'; END IF;
    RETURN jsonb_build_object('id', p_request, 'totalSatang', prior.total_satang, 'replayed', true);
  END IF;
  FOR item IN SELECT key, value FROM jsonb_each(p_items) ORDER BY key LOOP
    qty := item.value::text::integer;
    UPDATE public.cafe_test_items SET stock=stock-qty WHERE branch_id=p_branch AND id=item.key AND stock>=qty RETURNING name,price_satang INTO chosen;
    IF NOT FOUND THEN RAISE EXCEPTION 'insufficient or unknown stock' USING ERRCODE='22023'; END IF;
    total := total + chosen.price_satang * qty;
    INSERT INTO public.cafe_test_sale_lines VALUES (p_branch,p_request,item.key,chosen.name,qty,chosen.price_satang);
  END LOOP;
  UPDATE public.cafe_test_sales SET total_satang=total WHERE branch_id=p_branch AND id=p_request;
  RETURN jsonb_build_object('id', p_request, 'totalSatang', total, 'replayed', false);
END $$;
REVOKE ALL ON FUNCTION public.cafe_test_checkout(uuid,uuid,text,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cafe_test_checkout(uuid,uuid,text,jsonb) TO authenticated;
NOTIFY pgrst, 'reload schema';
