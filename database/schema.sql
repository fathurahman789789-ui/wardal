BEGIN;


-- Tabel USERS

CREATE TABLE users (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    username VARCHAR(50) NOT NULL UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    password_hash TEXT NOT NULL,

    role VARCHAR(20) NOT NULL DEFAULT 'CASHIER'
        CHECK (role IN ('ADMIN', 'CASHIER')),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);



-- Tabel CATEGORIES

CREATE TABLE categories (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);



-- Tabel PRODUCTS\

CREATE TABLE products (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    category_id INTEGER
        REFERENCES categories(id)
        ON DELETE SET NULL,

    sku VARCHAR(50) NOT NULL UNIQUE,
    barcode VARCHAR(100) UNIQUE,

    name VARCHAR(150) NOT NULL,
    description TEXT,

    cost_price BIGINT NOT NULL DEFAULT 0
        CHECK (cost_price >= 0),

    selling_price BIGINT NOT NULL
        CHECK (selling_price >= 0),

    stock_quantity NUMERIC(12,3) NOT NULL DEFAULT 0
        CHECK (stock_quantity >= 0),

    minimum_stock NUMERIC(12,3) NOT NULL DEFAULT 0
        CHECK (minimum_stock >= 0),

    image_url TEXT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- Tabel SALES

CREATE TABLE sales (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    invoice_number VARCHAR(50) NOT NULL UNIQUE,

    cashier_id INTEGER NOT NULL
        REFERENCES users(id)
        ON DELETE RESTRICT,

    subtotal BIGINT NOT NULL CHECK (subtotal >= 0),
    discount BIGINT NOT NULL DEFAULT 0 CHECK (discount >= 0),
    total BIGINT NOT NULL CHECK (total >= 0),

    amount_paid BIGINT NOT NULL CHECK (amount_paid >= 0),
    change_amount BIGINT NOT NULL DEFAULT 0
        CHECK (change_amount >= 0),

    payment_method VARCHAR(20) NOT NULL
        CHECK (
            payment_method IN (
                'CASH',
                'QRIS',
                'TRANSFER',
                'DEBIT'
            )
        ),

    status VARCHAR(20) NOT NULL DEFAULT 'COMPLETED'
    CHECK (
        status IN (
            'COMPLETED',
            'VOID',
            'REFUNDED'
        )
    ),

    void_reason TEXT,
    voided_at TIMESTAMPTZ,

    refund_reason TEXT,
    refunded_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- Tabel SALE ITEMS

CREATE TABLE sale_items (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    sale_id INTEGER NOT NULL
        REFERENCES sales(id)
        ON DELETE RESTRICT,

    product_id INTEGER NOT NULL
        REFERENCES products(id)
        ON DELETE RESTRICT,

    -- Snapshot informasi produk saat transaksi
    product_name VARCHAR(150) NOT NULL,
    sku VARCHAR(50) NOT NULL,

    unit_price BIGINT NOT NULL CHECK (unit_price >= 0),

    quantity NUMERIC(12,3) NOT NULL
        CHECK (quantity > 0),

    subtotal BIGINT NOT NULL CHECK (subtotal >= 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- Tabel STOCK MOVEMENTS

CREATE TABLE stock_movements (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    product_id INTEGER NOT NULL
        REFERENCES products(id)
        ON DELETE RESTRICT,

    user_id INTEGER NOT NULL
        REFERENCES users(id)
        ON DELETE RESTRICT,

    sale_id INTEGER
        REFERENCES sales(id)
        ON DELETE RESTRICT,

    movement_type VARCHAR(20) NOT NULL
        CHECK (
            movement_type IN (
                'INITIAL',
                'IN',
                'OUT',
                'ADJUSTMENT',
                'SALE',
                'SALE_CANCEL'
            )
        ),

    quantity_change NUMERIC(12,3) NOT NULL
        CHECK (quantity_change <> 0),

    stock_before NUMERIC(12,3) NOT NULL
        CHECK (stock_before >= 0),

    stock_after NUMERIC(12,3) NOT NULL
        CHECK (stock_after >= 0),

    note TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT stock_movement_balance_check
        CHECK (stock_after = stock_before + quantity_change)
);


-- Indeks

CREATE INDEX idx_products_category
    ON products(category_id);

CREATE INDEX idx_products_name
    ON products(name);

CREATE INDEX idx_products_active
    ON products(is_active);

CREATE INDEX idx_sales_cashier
    ON sales(cashier_id);

CREATE INDEX idx_sales_created_at
    ON sales(created_at DESC);

CREATE INDEX idx_sales_status
    ON sales(status);

CREATE INDEX idx_sale_items_sale
    ON sale_items(sale_id);

CREATE INDEX idx_sale_items_product
    ON sale_items(product_id);

CREATE INDEX idx_stock_movements_product
    ON stock_movements(product_id, created_at DESC);

CREATE INDEX idx_stock_movements_user
    ON stock_movements(user_id);


COMMIT;
