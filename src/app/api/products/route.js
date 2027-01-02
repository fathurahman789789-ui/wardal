
import { NextResponse } from "next/server";
import { z } from "zod";
import pool from "@/lib/db";
import { requireAuth, requireAdmin } from "@/lib/auth";

const productSchema = z.object({
  category_id: z.number().int().positive().nullable().optional(),
  sku: z.string().trim().min(1).max(50),
  barcode: z.string().trim().max(100).nullable().optional(),
  name: z.string().trim().min(2).max(150),
  description: z.string().trim().nullable().optional(),
  cost_price: z.number().int().min(0),
  selling_price: z.number().int().min(0),
  stock_quantity: z.number().min(0).max(999999999.999),
  minimum_stock: z.number().min(0).max(999999999.999).default(0),
  image_url: z.string().trim().url().nullable().optional(),
});

export async function GET(request) {
  const auth = await requireAuth();
  if (auth.response) return auth.response;

  try {
    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "active";
    const categoryId = searchParams.get("category_id");

    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(searchParams.get("limit")) || 10)
    );
    const offset = (page - 1) * limit;

    if (!["active", "inactive", "all"].includes(status)) {
      return NextResponse.json(
        { success: false, message: "Filter status tidak valid" },
        { status: 400 }
      );
    }

    const conditions = [];
    const values = [];

    if (search.trim()) {
      values.push(`%${search.trim()}%`);
      conditions.push(
        `(p.name ILIKE $${values.length}
        OR p.sku ILIKE $${values.length}
        OR p.barcode ILIKE $${values.length})`
      );
    }

    if (status !== "all") {
      values.push(status === "active");
      conditions.push(`p.is_active = $${values.length}`);
    }

    if (categoryId) {
      const id = Number(categoryId);

      if (!Number.isInteger(id) || id < 1) {
        return NextResponse.json(
          { success: false, message: "Kategori tidak valid" },
          { status: 400 }
        );
      }

      values.push(id);
      conditions.push(`p.category_id = $${values.length}`);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM products p
       ${where}`,
      values
    );

    const total = countResult.rows[0].total;

    const dataResult = await pool.query(
      `SELECT
        p.id,
        p.category_id,
        c.name AS category_name,
        p.sku,
        p.barcode,
        p.name,
        p.description,
        p.cost_price,
        p.selling_price,
        p.stock_quantity,
        p.minimum_stock,
        p.image_url,
        p.is_active,
        p.created_at,
        p.updated_at
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ${where}
       ORDER BY p.id DESC
       LIMIT $${values.length + 1}
       OFFSET $${values.length + 2}`,
      [...values, limit, offset]
    );

    return NextResponse.json({
      success: true,
      data: dataResult.rows,
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get products error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil data produk" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  const client = await pool.connect();

  try {
    const body = await request.json();
    const validation = productSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Data produk tidak valid",
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = validation.data;

    await client.query("BEGIN");

    // Pastikan kategori tersedia dan masih aktif.
    if (data.category_id) {
      const category = await client.query(
        `SELECT id FROM categories
         WHERE id = $1 AND is_active = TRUE`,
        [data.category_id]
      );

      if (!category.rowCount) {
        await client.query("ROLLBACK");

        return NextResponse.json(
          { success: false, message: "Kategori tidak ditemukan atau tidak aktif" },
          { status: 400 }
        );
      }
    }

    const result = await client.query(
      `INSERT INTO products (
        category_id,
        sku,
        barcode,
        name,
        description,
        cost_price,
        selling_price,
        stock_quantity,
        minimum_stock,
        image_url
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      RETURNING *`,
      [
        data.category_id ?? null,
        data.sku,
        data.barcode || null,
        data.name,
        data.description || null,
        data.cost_price,
        data.selling_price,
        data.stock_quantity,
        data.minimum_stock,
        data.image_url || null,
      ]
    );

    const product = result.rows[0];

    // Catat stok awal jika jumlahnya lebih dari nol.
    if (Number(data.stock_quantity) > 0) {
      await client.query(
        `INSERT INTO stock_movements (
          product_id,
          user_id,
          movement_type,
          quantity_change,
          stock_before,
          stock_after,
          note
        )
        VALUES ($1,$2,'INITIAL',$3,0,$3,$4)`,
        [
          product.id,
          auth.user.id,
          data.stock_quantity,
          "Pencatatan stok awal saat produk dibuat",
        ]
      );
    }

    await client.query("COMMIT");

    return NextResponse.json(
      {
        success: true,
        message: "Produk berhasil ditambahkan",
        data: product,
      },
      { status: 201 }
    );
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Create product error:", error);

    if (error.code === "23505") {
      return NextResponse.json(
        { success: false, message: "SKU atau barcode sudah digunakan" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: false, message: "Gagal menambahkan produk" },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
