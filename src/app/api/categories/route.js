import { NextResponse } from "next/server";
import { z } from "zod";
import pool from "@/lib/db";
import { requireAuth, requireAdmin } from "@/lib/auth";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional().nullable(),
});

export async function GET(request) {
  try {
    const { response } = await requireAuth();
    if (response) return response;

    const params = request.nextUrl.searchParams;
    const search = params.get("search") || "";
    const status = params.get("status") || "active";
    const page = Math.max(1, Number(params.get("page")) || 1);
    const limit = Math.min(100, Math.max(1, Number(params.get("limit")) || 10));

    if (!["active", "inactive", "all"].includes(status)) {
      return NextResponse.json(
        { success: false, message: "Status tidak valid" },
        { status: 400 }
      );
    }

    const conditions = [];
    const values = [];

    if (search.trim()) {
      values.push(`%${search.trim()}%`);
      conditions.push(`name ILIKE $${values.length}`);
    }

    if (status !== "all") {
      values.push(status === "active");
      conditions.push(`is_active = $${values.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const count = await pool.query(
      `SELECT COUNT(*)::int AS total FROM categories ${where}`,
      values
    );

    const offset = (page - 1) * limit;

    const result = await pool.query(
      `SELECT id, name, description, is_active, created_at, updated_at
       FROM categories ${where}
       ORDER BY id DESC
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, limit, offset]
    );

    return NextResponse.json({
      success: true,
      data: result.rows,
      pagination: {
        page,
        limit,
        total: count.rows[0].total,
        total_pages: Math.ceil(count.rows[0].total / limit),
      },
    });
  } catch (error) {
    console.error("GET categories:", error);
    return NextResponse.json(
      { success: false, message: "Gagal mengambil kategori" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const { response } = await requireAdmin();
    if (response) return response;

    const body = await request.json();
    const validation = schema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, message: "Data kategori tidak valid", errors: validation.error.issues },
        { status: 400 }
      );
    }

    const { name, description } = validation.data;

    const result = await pool.query(
      `INSERT INTO categories (name, description)
       VALUES ($1, $2)
       RETURNING *`,
      [name, description || null]
    );

    return NextResponse.json(
      { success: true, message: "Kategori berhasil ditambahkan", data: result.rows[0] },
      { status: 201 }
    );
  } catch (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { success: false, message: "Nama kategori sudah digunakan" },
        { status: 409 }
      );
    }

    console.error("POST categories:", error);
    return NextResponse.json(
      { success: false, message: "Gagal menambahkan kategori" },
      { status: 500 }
    );
  }
}
