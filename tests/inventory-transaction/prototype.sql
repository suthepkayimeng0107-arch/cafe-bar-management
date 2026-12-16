-- ISOLATED EXPERIMENT ONLY: not a migration, API, permission model, or production code.
-- Deliberately omits Supabase auth, RLS, sales, recipes, lot selection and expiry.
CREATE SCHEMA inventory_experiment;
CREATE TABLE inventory_experiment.stock (
  branch text NOT NULL,
  ingredient text NOT NULL,
  amount numeric NOT NULL CHECK (amount >= 0 AND amount <> 'NaN'::numeric),
  PRIMARY KEY (branch, ingredient)
);
CREATE TABLE inventory_experiment.requests (
  branch text NOT NULL,
  request_key text NOT NULL,
  payload jsonb NOT NULL,
  PRIMARY KEY (branch, request_key)
);
CREATE TABLE inventory_experiment.movements (
  branch text NOT NULL,
  request_key text NOT NULL,
  ingredient text NOT NULL,
  amount numeric NOT NULL CHECK (amount > 0 AND amount <> 'NaN'::numeric),
  PRIMARY KEY (branch, request_key, ingredient),
  FOREIGN KEY (branch, request_key) REFERENCES inventory_experiment.requests(branch, request_key)
);

-- Demonstrates atomic consumption of a pre-aggregated ingredient map only.
-- The eventual sale, permission checks, and authoritative recipe calculation are absent.
CREATE FUNCTION inventory_experiment.consume(p_branch text, p_key text, p_items jsonb)
RETURNS text LANGUAGE plpgsql AS $$
DECLARE prior jsonb; item record; quantity numeric;
BEGIN
  IF p_branch IS NULL OR p_branch = '' OR p_key IS NULL OR p_key = '' OR
     p_items IS NULL OR jsonb_typeof(p_items) <> 'object' OR p_items = '{}'::jsonb THEN
    RAISE EXCEPTION 'invalid request';
  END IF;
  FOR item IN SELECT key, value FROM jsonb_each(p_items) ORDER BY key LOOP
    IF item.key = '' OR jsonb_typeof(item.value) <> 'string' OR
       (item.value #>> '{}') !~ '^[0-9]+(\.[0-9]+)?$' OR
       length(item.value #>> '{}') > 100 THEN RAISE EXCEPTION 'invalid quantity'; END IF;
    IF (item.value #>> '{}')::numeric <= 0 THEN RAISE EXCEPTION 'invalid quantity'; END IF;
  END LOOP;
  INSERT INTO inventory_experiment.requests VALUES (p_branch, p_key, p_items)
    ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN
    SELECT payload INTO STRICT prior FROM inventory_experiment.requests
      WHERE branch = p_branch AND request_key = p_key;
    IF prior <> p_items THEN RAISE EXCEPTION 'idempotency conflict'; END IF;
    RETURN 'already applied';
  END IF;
  -- Deterministic order prevents cross-ingredient lock-order deadlocks.
  FOR item IN SELECT key, value FROM jsonb_each(p_items) ORDER BY key LOOP
    quantity := (item.value #>> '{}')::numeric;
    UPDATE inventory_experiment.stock SET amount = amount - quantity
      WHERE branch = p_branch AND ingredient = item.key AND amount >= quantity;
    IF NOT FOUND THEN RAISE EXCEPTION 'insufficient or unknown stock'; END IF;
    INSERT INTO inventory_experiment.movements VALUES (p_branch, p_key, item.key, quantity);
  END LOOP;
  RETURN 'applied';
END $$;
