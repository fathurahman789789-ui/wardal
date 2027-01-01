import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  try {
    const { user, response } = await requireAuth();

    if (response) {
      return response;
    }

    // Statistik produk dan kategori
    const [productResult, categoryResult, salesResult, recentSalesResult, lowStockResult, weeklyResult] =
      await Promise.all([
        pool.query(`
          SELECT COUNT(*)::int AS total
          FROM products
          WHERE is_active = TRUE
        `),

        pool.query(`
          SELECT COUNT(*)::int AS total
          FROM categories
          WHERE is_active = TRUE
        `),

        pool.query(`
          SELECT
            COUNT(*)::int AS total_transactions,
            COALESCE(SUM(total), 0)::numeric AS total_revenue
          FROM sales
          WHERE status = 'COMPLETED'
            AND created_at >= CURRENT_DATE
            AND created_at < CURRENT_DATE + INTERVAL '1 day'
        `),

        pool.query(`
          SELECT
            s.id,
            s.invoice_number,
            s.total,
            s.payment_method,
            s.status,
            s.created_at,
            u.full_name AS cashier_name
          FROM sales s
          JOIN users u ON u.id = s.cashier_id
          ORDER BY s.created_at DESC
          LIMIT 5
        `),

        pool.query(`
          SELECT
            id,
            sku,
            name,
            stock_quantity,
            minimum_stock
          FROM products
          WHERE is_active = TRUE
            AND stock_quantity <= minimum_stock
          ORDER BY stock_quantity ASC
          LIMIT 5
        `),

        pool.query(`
          SELECT
            dates.day::date AS date,
            COALESCE(SUM(s.total), 0)::numeric AS revenue
          FROM generate_series(
            CURRENT_DATE - INTERVAL '6 days',
            CURRENT_DATE,
            INTERVAL '1 day'
          ) AS dates(day)
          LEFT JOIN sales s
            ON s.created_at >= dates.day
            AND s.created_at < dates.day + INTERVAL '1 day'
            AND s.status = 'COMPLETED'
          GROUP BY dates.day
          ORDER BY dates.day
        `),
      ]);

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          username: user.username,
          full_name: user.full_name,
          role: user.role,
        },

        statistics: {
          total_products: productResult.rows[0].total,
          total_categories: categoryResult.rows[0].total,
          total_transactions: Number(
            salesResult.rows[0].total_transactions
          ),
          total_revenue: Number(
            salesResult.rows[0].total_revenue
          ),
        },

        recent_sales: recentSalesResult.rows.map((sale) => ({
          ...sale,
          total: Number(sale.total),
        })),

        low_stock_products: lowStockResult.rows.map((product) => ({
          ...product,
          stock_quantity: Number(product.stock_quantity),
          minimum_stock: Number(product.minimum_stock),
        })),

        weekly_revenue: weeklyResult.rows.map((item) => ({
          date: item.date,
          revenue: Number(item.revenue),
        })),
      },
    });
  } catch (error) {
    console.error("Dashboard summary error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengambil data dashboard",
      },
      { status: 500 }
    );
  }
}
