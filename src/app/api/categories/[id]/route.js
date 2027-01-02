import { NextResponse } from "next/server";
import { z } from "zod";
import pool from "@/lib/db";
import { requireAuth, requireAdmin } from "@/lib/auth";

const schema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  is_active: z.boolean().optional(),
}).refine((data) => Object.keys(data).length > 0);

export async function GET(request, { params }) {
  try {
    const { response } = await requireAuth();
    if (response) return response;

    const { id } = await params;

    if (!/^[1-9]\d*$/.test(id)) {
      return NextResponse.json(
        { success: false, message: "ID tidak valid" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      "SELECT * FROM categories WHERE id = $1",
      [Number(id)]
    );

    if (!result.rowCount) {
      return NextResponse.json(
        { success: false, message: "Kategori tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error("GET category:", error);
    return NextResponse.json(
      { success: false, message: "Gagal mengambil kategori" },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    const { response } = await requireAdmin();
    if (response) return response;

    const { id } = await params;

    if (!/^[1-9]\d*$/.test(id)) {
      return NextResponse.json(
        { success: false, message: "ID tidak valid" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const validation = schema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, message: "Data tidak valid", errors: validation.error.issues },
        { status: 400 }
      );
    }

    const fields = validation.data;
    const values = [];
    const updates = [];

    for (const key of ["name", "description", "is_active"]) {
      if (fields[key] !== undefined) {
        values.push(fields[key]);
        updates.push(`${key} = $${values.length}`);
      }
    }

    values.push(Number(id));

    const result = await pool.query(
      `UPDATE categories
       SET ${updates.join(", ")}, updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING *`,
      values
    );

    if (!result.rowCount) {
      return NextResponse.json(
        { success: false, message: "Kategori tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Kategori berhasil diperbarui",
      data: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { success: false, message: "Nama kategori sudah digunakan" },
        { status: 409 }
      );
    }

    console.error("PATCH category:", error);
    return NextResponse.json(
      { success: false, message: "Gagal memperbarui kategori" },
      { status: 500 }
    );
  }
}
