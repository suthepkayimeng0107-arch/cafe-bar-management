\set ON_ERROR_STOP on
INSERT INTO inventory_experiment.stock VALUES ('a', 'coffee', 1), ('a', 'milk', 1), ('b', 'coffee', 9);
DO $$
BEGIN
  IF inventory_experiment.consume('a','one','{"coffee":"0.3","milk":"0.2"}') <> 'applied' THEN RAISE EXCEPTION 'first request failed'; END IF;
  IF inventory_experiment.consume('a','one','{"milk":"0.2","coffee":"0.3"}') <> 'already applied' THEN RAISE EXCEPTION 'retry failed'; END IF;
  IF (SELECT amount FROM inventory_experiment.stock WHERE branch='a' AND ingredient='coffee') <> 0.7 THEN RAISE EXCEPTION 'duplicate deduction'; END IF;
  BEGIN
    PERFORM inventory_experiment.consume('a','one','{"coffee":"0.2"}');
    RAISE EXCEPTION 'conflict accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'idempotency conflict' THEN RAISE; END IF;
  END;
  BEGIN
    -- Coffee is updated first; milk then fails and the whole operation must roll back.
    PERFORM inventory_experiment.consume('a','two','{"coffee":"0.1","milk":"0.9"}');
    RAISE EXCEPTION 'insufficient accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'insufficient or unknown stock' THEN RAISE; END IF;
  END;
  IF EXISTS (SELECT FROM inventory_experiment.requests WHERE request_key='two') OR
     EXISTS (SELECT FROM inventory_experiment.movements WHERE request_key='two') OR
     (SELECT amount FROM inventory_experiment.stock WHERE branch='a' AND ingredient='coffee') <> 0.7
  THEN RAISE EXCEPTION 'partial operation persisted'; END IF;
  IF (SELECT amount FROM inventory_experiment.stock WHERE branch='b' AND ingredient='coffee') <> 9 THEN RAISE EXCEPTION 'different branch changed'; END IF;
  BEGIN
    PERFORM inventory_experiment.consume('a','invalid','{"coffee":"NaN"}');
    RAISE EXCEPTION 'invalid quantity accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'invalid quantity' THEN RAISE; END IF;
  END;
END $$;
INSERT INTO inventory_experiment.stock VALUES ('race', 'milk', 1), ('retry', 'milk', 1);
