
import { NextResponse } from "next/server";
import { z } from "zod";
import pool from "@/lib/db";
import { requireAuth, requireAdmin } from "@/lib/auth";

const updateSchema = z.object({
  category_id: z.number().int().positive().nullable().optional(),
  sku: z.string().trim().min(1).max(50).optional(),
  barcode: z.string().trim().max(100).nullable().optional(),
  name: z.string().trim().min(2).max(150).optional(),
  description: z.string().trim().nullable().optional(),
  cost_price: z.number().int().min(0).optional(),
  selling_price: z.number().int().min(0).optional(),
  minimum_stock: z.number().min(0).max(999999999.999).optional(),
  image_url: z.string().trim().url().nullable().optional(),
  is_active: z.boolean().optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: "Minimal satu data harus diubah",
});

function validId(id) {
  return /^[1-9]\d*$/.test(id);
}

export async function GET(request, { params }) {
  const auth = await requireAuth();
  if (auth.response) return auth.response;

  try {
    const { id } = await params;

    if (!validId(id)) {
      return NextResponse.json(
        { success: false, message: "ID produk tidak valid" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `SELECT
        p.*,
        c.name AS category_name
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = $1`,
      [id]
    );

    if (!result.rowCount) {
      return NextResponse.json(
        { success: false, message: "Produk tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Get product error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil detail produk" },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  try {
    const { id } = await params;

    if (!validId(id)) {
      return NextResponse.json(
        { success: false, message: "ID produk tidak valid" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const validation = updateSchema.safeParse(body);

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
    const fields = [
      "category_id",
      "sku",
      "barcode",
      "name",
      "description",
      "cost_price",
      "selling_price",
      "minimum_stock",
      "image_url",
      "is_active",
    ];

    if (data.category_id) {
      const category = await pool.query(
        `SELECT id FROM categories
         WHERE id = $1 AND is_active = TRUE`,
        [data.category_id]
      );

      if (!category.rowCount) {
        return NextResponse.json(
          { success: false, message: "Kategori tidak ditemukan atau tidak aktif" },
          { status: 400 }
        );
      }
    }

    const values = [];
    const updates = [];

    for (const field of fields) {
      if (data[field] !== undefined) {
        values.push(data[field]);
        updates.push(`${field} = $${values.length}`);
      }
    }

    values.push(id);

    const result = await pool.query(
      `UPDATE products
       SET ${updates.join(", ")}, updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING *`,
      values
    );

    if (!result.rowCount) {
      return NextResponse.json(
        { success: false, message: "Produk tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Produk berhasil diperbarui",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Update product error:", error);

    if (error.code === "23505") {
      return NextResponse.json(
        { success: false, message: "SKU atau barcode sudah digunakan" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: false, message: "Gagal memperbarui produk" },
      { status: 500 }
    );
  }
}
