import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import {
  getAuthenticatedUser,
  getUserDisplayName,
  normalizeEmail,
  type AuthRole,
} from "@/lib/auth";
import { getUsersCollection, type AuthUser } from "@/lib/mongodb";
import { hashPassword } from "@/lib/password";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type StoredUser = Pick<AuthUser, "name" | "email" | "role" | "createdAt"> & {
  _id: ObjectId;
};
type Authorization =
  | { user: NonNullable<Awaited<ReturnType<typeof getAuthenticatedUser>>> }
  | { response: NextResponse };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function authorizeAdmin(request: Request): Promise<Authorization> {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return {
        response: NextResponse.json(
          { error: "Silakan login terlebih dahulu." },
          { status: 401 },
        ),
      };
    }
    if (user.role !== "admin") {
      return {
        response: NextResponse.json(
          { error: "Hanya admin yang dapat mengelola pengguna." },
          { status: 403 },
        ),
      };
    }
    return { user };
  } catch (error) {
    console.error("Gagal memverifikasi akses pengelola pengguna:", error);
    return {
      response: NextResponse.json(
        { error: "Akses pengelolaan pengguna tidak dapat diverifikasi." },
        { status: 500 },
      ),
    };
  }
}

async function parseBody(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Body harus berupa JSON yang valid." },
      { status: 400 },
    );
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 },
    );
  }
  return body as Record<string, unknown>;
}

function isResponse(value: Record<string, unknown> | NextResponse): value is NextResponse {
  return value instanceof NextResponse;
}

function serializeUser(user: StoredUser) {
  return {
    id: user._id.toString(),
    name: getUserDisplayName(user),
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}

function isDuplicateKeyError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

export async function GET(request: Request) {
  const authorization = await authorizeAdmin(request);
  if ("response" in authorization) return authorization.response;

  try {
    const users = await getUsersCollection()
      .then((collection) =>
        collection.find({}).sort({ createdAt: -1, email: 1 }).toArray(),
      );
    return NextResponse.json(
      { users: users.map(serializeUser) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Gagal mengambil daftar pengguna:", error);
    return NextResponse.json(
      { error: "Daftar pengguna tidak dapat dimuat." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const authorization = await authorizeAdmin(request);
  if ("response" in authorization) return authorization.response;

  const body = await parseBody(request);
  if (isResponse(body)) return body;

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email =
    typeof body.email === "string" ? normalizeEmail(body.email) : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (name.length < 2 || name.length > 100) {
    return NextResponse.json(
      { error: "Nama lengkap harus berisi 2 sampai 100 karakter." },
      { status: 400 },
    );
  }
  if (email.length > 254 || !emailPattern.test(email)) {
    return NextResponse.json(
      { error: "Alamat email tidak valid." },
      { status: 400 },
    );
  }
  if (password.length < 8 || password.length > 256) {
    return NextResponse.json(
      { error: "Password harus berisi 8 sampai 256 karakter." },
      { status: 400 },
    );
  }
  if (body.role !== "admin" && body.role !== "public") {
    return NextResponse.json(
      { error: "Role harus admin atau public." },
      { status: 400 },
    );
  }

  const role: AuthRole = body.role;
  try {
    const collection = await getUsersCollection();
    const createdAt = new Date();
    const result = await collection.insertOne({
      name,
      email,
      passwordHash: await hashPassword(password),
      role,
      createdAt,
    });
    const user: StoredUser = {
      _id: result.insertedId,
      name,
      email,
      role,
      createdAt,
    };
    return NextResponse.json(
      { user: serializeUser(user) },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return NextResponse.json(
        { error: "Email tersebut sudah terdaftar." },
        { status: 409 },
      );
    }
    console.error("Gagal membuat akun pengguna:", error);
    return NextResponse.json(
      { error: "Akun pengguna tidak dapat dibuat." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const authorization = await authorizeAdmin(request);
  if ("response" in authorization) return authorization.response;

  const body = await parseBody(request);
  if (isResponse(body)) return body;
  if (typeof body.id !== "string" || !/^[a-f\d]{24}$/i.test(body.id)) {
    return NextResponse.json(
      { error: "ID pengguna tidak valid." },
      { status: 400 },
    );
  }

  const updates: Partial<Pick<AuthUser, "name" | "role">> = {};
  if (Object.prototype.hasOwnProperty.call(body, "name")) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (name.length < 2 || name.length > 100) {
      return NextResponse.json(
        { error: "Nama lengkap harus berisi 2 sampai 100 karakter." },
        { status: 400 },
      );
    }
    updates.name = name;
  }
  if (Object.prototype.hasOwnProperty.call(body, "role")) {
    if (body.role !== "admin" && body.role !== "public") {
      return NextResponse.json(
        { error: "Role harus admin atau public." },
        { status: 400 },
      );
    }
    updates.role = body.role;
  }
  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "Nama atau role harus diperbarui." },
      { status: 400 },
    );
  }

  try {
    const collection = await getUsersCollection();
    const id = new ObjectId(body.id);
    const existing = await collection.findOne({ _id: id });
    if (!existing) {
      return NextResponse.json(
        { error: "Pengguna tidak ditemukan." },
        { status: 404 },
      );
    }
    if (updates.role === "public" && existing.role === "admin") {
      if (existing._id.toString() === authorization.user.id) {
        return NextResponse.json(
          { error: "Role akun admin yang sedang digunakan tidak dapat diturunkan." },
          { status: 409 },
        );
      }
      if ((await collection.countDocuments({ role: "admin" })) <= 1) {
        return NextResponse.json(
          { error: "Setidaknya satu akun admin harus tetap aktif." },
          { status: 409 },
        );
      }
    }

    await collection.updateOne({ _id: id }, { $set: updates });
    const updated = await collection.findOne({ _id: id });
    if (!updated) {
      throw new Error("Pengguna tidak ditemukan setelah diperbarui.");
    }
    return NextResponse.json(
      { user: serializeUser(updated) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Gagal memperbarui akun pengguna:", error);
    return NextResponse.json(
      { error: "Akun pengguna tidak dapat diperbarui." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  const authorization = await authorizeAdmin(request);
  if ("response" in authorization) return authorization.response;

  const body = await parseBody(request);
  if (isResponse(body)) return body;
  if (typeof body.id !== "string" || !/^[a-f\d]{24}$/i.test(body.id)) {
    return NextResponse.json(
      { error: "ID pengguna tidak valid." },
      { status: 400 },
    );
  }
  const id = new ObjectId(body.id);
  if (id.toString() === authorization.user.id) {
    return NextResponse.json(
      { error: "Akun yang sedang digunakan tidak dapat dihapus." },
      { status: 409 },
    );
  }

  try {
    const collection = await getUsersCollection();
    const existing = await collection.findOne({ _id: id });
    if (!existing) {
      return NextResponse.json(
        { error: "Pengguna tidak ditemukan." },
        { status: 404 },
      );
    }
    if (
      existing.role === "admin" &&
      (await collection.countDocuments({ role: "admin" })) <= 1
    ) {
      return NextResponse.json(
        { error: "Setidaknya satu akun admin harus tetap aktif." },
        { status: 409 },
      );
    }

    const result = await collection.deleteOne({ _id: id });
    if (result.deletedCount !== 1) {
      return NextResponse.json(
        { error: "Pengguna tidak ditemukan." },
        { status: 404 },
      );
    }
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Gagal menghapus akun pengguna:", error);
    return NextResponse.json(
      { error: "Akun pengguna tidak dapat dihapus." },
      { status: 500 },
    );
  }
}
