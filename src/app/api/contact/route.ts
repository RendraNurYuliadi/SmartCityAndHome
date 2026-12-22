import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import {
  getAuthenticatedUser,
  normalizeEmail,
} from "@/lib/auth";
import {
  getContactMessagesCollection,
  type ContactMessage,
} from "@/lib/mongodb";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const contactCategories = new Set<string>([
  "general",
  "access",
  "technical",
  "feedback",
]);

type AdminAuthorization =
  | { user: NonNullable<Awaited<ReturnType<typeof getAuthenticatedUser>>> }
  | { response: NextResponse };

async function authorizeAdmin(request: Request): Promise<AdminAuthorization> {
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
          { error: "Hanya admin yang dapat melihat pesan kontak." },
          { status: 403 },
        ),
      };
    }
    return { user };
  } catch (error) {
    console.error("Gagal memverifikasi akses pesan kontak:", error);
    return {
      response: NextResponse.json(
        { error: "Akses pesan kontak tidak dapat diverifikasi." },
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

function isResponse(
  value: Record<string, unknown> | NextResponse,
): value is NextResponse {
  return value instanceof NextResponse;
}

function serializeMessage(message: ContactMessage & { _id: ObjectId }) {
  return {
    id: message._id.toString(),
    name: message.name,
    email: message.email,
    category: message.category,
    subject: message.subject,
    message: message.message,
    createdAt: message.createdAt.toISOString(),
    isRead: message.isRead,
  };
}

function isContactCategory(value: unknown): value is ContactMessage["category"] {
  return typeof value === "string" && contactCategories.has(value);
}

export async function POST(request: Request) {
  const body = await parseBody(request);
  if (isResponse(body)) return body;

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email =
    typeof body.email === "string" ? normalizeEmail(body.email) : "";
  const category = body.category;
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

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
  if (!isContactCategory(category)) {
    return NextResponse.json(
      { error: "Kategori pertanyaan tidak valid." },
      { status: 400 },
    );
  }
  if (subject.length < 3 || subject.length > 150) {
    return NextResponse.json(
      { error: "Subjek harus berisi 3 sampai 150 karakter." },
      { status: 400 },
    );
  }
  if (message.length < 10 || message.length > 1000) {
    return NextResponse.json(
      { error: "Pesan harus berisi 10 sampai 1.000 karakter." },
      { status: 400 },
    );
  }

  try {
    const collection = await getContactMessagesCollection();
    const createdAt = new Date();
    const result = await collection.insertOne({
      name,
      email,
      category,
      subject,
      message,
      createdAt,
      isRead: false,
      readAt: null,
    });
    return NextResponse.json(
      { ok: true, id: result.insertedId.toString() },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Gagal menyimpan pesan dari formulir contact:", error);
    return NextResponse.json(
      { error: "Pesan belum dapat disimpan. Silakan coba kembali." },
      { status: 500 },
    );
  }
}

export async function GET(request: Request) {
  const authorization = await authorizeAdmin(request);
  if ("response" in authorization) return authorization.response;

  try {
    const collection = await getContactMessagesCollection();
    const [messages, unreadCount] = await Promise.all([
      collection.find({}).sort({ createdAt: -1 }).limit(100).toArray(),
      collection.countDocuments({ isRead: false }),
    ]);
    return NextResponse.json(
      {
        messages: messages.map(serializeMessage),
        unreadCount,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Gagal mengambil pesan formulir contact:", error);
    return NextResponse.json(
      { error: "Pesan kontak tidak dapat dimuat." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const authorization = await authorizeAdmin(request);
  if ("response" in authorization) return authorization.response;

  const body = await parseBody(request);
  if (isResponse(body)) return body;

  try {
    const collection = await getContactMessagesCollection();
    const readAt = new Date();
    if (body.all === true) {
      await collection.updateMany(
        { isRead: false },
        { $set: { isRead: true, readAt } },
      );
    } else if (
      typeof body.id === "string" &&
      /^[a-f\d]{24}$/i.test(body.id)
    ) {
      const id = new ObjectId(body.id);
      const result = await collection.updateOne(
        { _id: id, isRead: false },
        { $set: { isRead: true, readAt } },
      );
      if (result.matchedCount === 0 && !(await collection.findOne({ _id: id }))) {
        return NextResponse.json(
          { error: "Pesan kontak tidak ditemukan." },
          { status: 404 },
        );
      }
    } else {
      return NextResponse.json(
        { error: "ID pesan tidak valid." },
        { status: 400 },
      );
    }

    const unreadCount = await collection.countDocuments({ isRead: false });
    return NextResponse.json(
      { ok: true, unreadCount },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Gagal memperbarui status pesan kontak:", error);
    return NextResponse.json(
      { error: "Status pesan kontak tidak dapat diperbarui." },
      { status: 500 },
    );
  }
}
