import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import pool from "@/lib/db";

const COOKIE_NAME = "warung_pos_session";
const SESSION_DURATION = 60 * 60 * 24 * 7; // 7 hari

function getSecretKey() {
  const secret = process.env.AUTH_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "AUTH_SECRET harus tersedia dan minimal 32 karakter"
    );
  }

  return new TextEncoder().encode(secret);
}

// Membuat JWT session
export async function createSession(userId) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());

  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION,
  });
}

// Menghapus session
export async function deleteSession() {
  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

// Memverifikasi token JWT
async function verifySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(
      token,
      getSecretKey()
    );

    return payload.sub ? Number(payload.sub) : null;
  } catch {
    return null;
  }
}

// Mengambil pengguna yang sedang login
export async function getCurrentUser() {
  const userId = await verifySession();

  if (!userId || !Number.isInteger(userId)) {
    return null;
  }

  try {
    const result = await pool.query(
      `SELECT
        id,
        username,
        full_name,
        role,
        is_active
       FROM users
       WHERE id = $1
       LIMIT 1`,
      [userId]
    );

    const user = result.rows[0];

    if (!user || !user.is_active) {
      return null;
    }

    return user;
  } catch (error) {
    console.error("Get current user error:", error);
    return null;
  }
}

// Memeriksa apakah pengguna sudah login
export async function requireAuth() {
  const user = await getCurrentUser();

  if (!user) {
    return {
      user: null,
      response: NextResponse.json(
        {
          success: false,
          message: "Silakan login terlebih dahulu",
        },
        { status: 401 }
      ),
    };
  }

  return {
    user,
    response: null,
  };
}

// Memeriksa apakah pengguna adalah admin
export async function requireAdmin() {
  const auth = await requireAuth();

  if (auth.response) {
    return auth;
  }

  if (auth.user.role !== "ADMIN") {
    return {
      user: null,
      response: NextResponse.json(
        {
          success: false,
          message: "Anda tidak memiliki akses admin",
        },
        { status: 403 }
      ),
    };
  }

  return auth;
}
