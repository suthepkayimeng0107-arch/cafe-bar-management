-- Disposable synthetic-data prototype. Never apply to a real store or production.
CREATE SCHEMA IF NOT EXISTS cafe_demo;
CREATE TABLE IF NOT EXISTS cafe_demo.demo_items (id text PRIMARY KEY, name text NOT NULL, price_satang integer NOT NULL CHECK (price_satang >= 0), stock integer NOT NULL CHECK (stock >= 0));
CREATE TABLE IF NOT EXISTS cafe_demo.demo_sales (id uuid PRIMARY KEY, payload jsonb NOT NULL, total_satang integer NOT NULL DEFAULT 0, payment text NOT NULL CHECK (payment IN ('cash','transfer')));
ALTER TABLE cafe_demo.demo_sales ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
CREATE TABLE IF NOT EXISTS cafe_demo.demo_sale_lines (sale_id uuid NOT NULL REFERENCES cafe_demo.demo_sales(id), item_id text NOT NULL REFERENCES cafe_demo.demo_items(id), quantity integer NOT NULL CHECK(quantity > 0), price_satang integer NOT NULL CHECK(price_satang >= 0), PRIMARY KEY(sale_id,item_id));
ALTER TABLE cafe_demo.demo_sale_lines ADD COLUMN IF NOT EXISTS item_name text;
UPDATE cafe_demo.demo_sale_lines AS lines SET item_name = items.name FROM cafe_demo.demo_items AS items WHERE lines.item_id = items.id AND lines.item_name IS NULL;
ALTER TABLE cafe_demo.demo_sale_lines ALTER COLUMN item_name SET NOT NULL;
INSERT INTO cafe_demo.demo_items VALUES ('coffee','กาแฟตัวอย่าง',7500,3),('tea','ชาตัวอย่าง',6000,2) ON CONFLICT (id) DO NOTHING;
