import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import path from "path";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import cookieParser from "cookie-parser";
import { createServer as createViteServer } from "vite";
import apiRouter from "./server/routes.js";
import { initializeDatabase } from "./server/database.js";

// Parsing daftar origin CORS eksplisit dari .env (tidak boleh '*' saat credentials: true)
function getAllowedOrigins(): string[] {
  const raw = process.env.CORS_ORIGINS || "http://localhost:3000,http://127.0.0.1:3000";
  return raw
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0 && origin !== "*");
}

export function createApp(options?: { attachGlobalErrorHandler?: boolean }) {
  const app = express();
  const isProd = process.env.NODE_ENV === "production";
  const allowedOrigins = getAllowedOrigins();

  // Hilangkan header X-Powered-By agar tidak membocorkan teknologi server
  app.disable("x-powered-by");

  // 1. HELMET: Security headers + CSP yang mengizinkan pratinjau KTM Data URL (data:) & React/Vite
  app.use(
    helmet({
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: isProd ? ["'self'"] : ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          fontSrc: ["'self'", "data:", "https://fonts.gstatic.com"],
          imgSrc: ["'self'", "data:", "blob:"],
          objectSrc: ["'self'", "data:", "blob:"],
          frameSrc: ["'self'", "data:", "blob:"],
          connectSrc: isProd
            ? ["'self'"]
            : ["'self'", "ws:", "wss:", "http://localhost:*", "http://127.0.0.1:*"],
          baseUri: ["'self'"],
          formAction: ["'self'"]
        }
      }
    })
  );

  // 2. CORS: Daftar origin eksplisit dengan dukungan credentials (HttpOnly Cookie)
  app.use(
    cors({
      origin: (origin, callback) => {
        // Izinkan request same-origin atau non-browser (tanpa Origin header)
        if (!origin) {
          return callback(null, true);
        }
        if (allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        const corsError: any = new Error(`Origin '${origin}' tidak diizinkan oleh kebijakan CORS.`);
        corsError.statusCode = 403;
        return callback(corsError);
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"]
    })
  );

  // 3. RATE LIMIT: Dua kebijakan berbeda (umum untuk /api/* dan ketat untuk login & cek status)
  const generalApiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 menit
    max: 200, // Maks 200 request per IP per 15 menit untuk endpoint API umum
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      message: "Terlalu banyak permintaan dari IP Anda. Silakan coba lagi setelah beberapa menit."
    }
  });

  const strictAuthAndStatusLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 menit
    max: 10, // Maks 10 percobaan per IP per 15 menit untuk proteksi brute-force & enumerasi NIM
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      message: "Terlalu banyak percobaan login atau pengecekan status. Silakan tunggu 15 menit sebelum mencoba lagi."
    }
  });

  const strictRecoveryLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 menit
    max: 10, // Maks 10 percobaan pemulihan kode per IP per 15 menit
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      message: "Terlalu banyak percobaan pemulihan kode registrasi. Silakan tunggu 15 menit sebelum mencoba lagi."
    }
  });

  const strictHelpdeskLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 menit
    max: 10, // Maks 10 laporan helpdesk per IP per 15 menit
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      message: "Terlalu banyak laporan Help Desk dari perangkat Anda. Silakan tunggu beberapa menit sebelum mengirim lagi."
    }
  });

  app.use("/api", generalApiLimiter);
  app.use("/api/admin/login", strictAuthAndStatusLimiter);
  app.use("/api/pendaftaran/status", strictAuthAndStatusLimiter);
  app.use("/api/pendaftaran/lupa-kode", strictRecoveryLimiter);
  app.use("/api/helpdesk", strictHelpdeskLimiter);

  // 4. BODY-PARSER & COOKIE-PARSER
  // Meningkatkan batas ukuran request body agar muat untuk KTM File upload (Base64)
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ limit: "10mb", extended: true }));
  app.use(cookieParser());

  // 5. ROUTES (termasuk middleware auth requireAdminAuth pada endpoint terproteksi)
  app.use("/api", apiRouter);

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "running", time: new Date() });
  });
  if (options?.attachGlobalErrorHandler) {
    attachErrorHandler(app);
  }

  return app;
}

// 6. CUSTOM GLOBAL ERROR HANDLER (tidak membocorkan stack trace pada mode production)
export function attachErrorHandler(app: express.Express) {
  app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
    const isProd = process.env.NODE_ENV === "production";
    const statusCode = err.statusCode || err.status || 500;

    console.error(`[ERROR ${statusCode}] ${req.method} ${req.originalUrl}:`, isProd ? err.message : err);

    // Tangani payload JSON rusak dari body-parser
    if (err instanceof SyntaxError && statusCode === 400 && "body" in err) {
      return res.status(400).json({ message: "Format JSON pada body permintaan tidak valid." });
    }

    // Tangani ukuran payload melebihi batas limit
    if (err.type === "entity.too.large" || statusCode === 413) {
      return res.status(413).json({ message: "Ukuran data yang dikirim melebihi batas maksimal server." });
    }

    const responseBody: Record<string, any> = {
      message:
        statusCode >= 500 && isProd
          ? "Terjadi kesalahan internal pada server."
          : err.message || "Terjadi kesalahan pada permintaan Anda."
    };

    if (!isProd && err.stack) {
      responseBody.stack = err.stack;
    }

    return res.status(statusCode).json(responseBody);
  });
}

async function runServer() {
  const PORT = parseInt(process.env.PORT || "3000", 10);

  // Inisialisasi Database Relasional SQLite (WAL + busy_timeout + FK)
  try {
    await initializeDatabase();
    console.log("Inisialisasi database dan seeding default selesai.");
  } catch (error: any) {
    console.error("Gagal melakukan inisialisasi basis data pada server start:", error.message);
  }

  const app = createApp();

  // Setup integrasi backend Express dan frontend Vite sesuai mode (Development vs Production)
  if (process.env.NODE_ENV !== "production") {
    console.log("Mode: Development. Menjalankan server integrasi dengan Vite Middleware.");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    // Integrasi middleware Vite agar menangani file assets dan file HTML
    app.use(vite.middlewares);
  } else {
    console.log("Mode: Production. Melayani berkas statis dari folder /dist.");
    const distPath = path.join(process.cwd(), "dist");

    // Melayani file statis bawaan build vite
    app.use(express.static(distPath));

    // Mengarahkan seluruh rute yang tersisa ke index.html SPA React
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Pasang global error handler di posisi paling akhir
  attachErrorHandler(app);

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`=======================================================`);
    console.log(`SERVER BERHASIL DIAKTIFKAN!`);
    console.log(`Silakan akses aplikasi pada: http://localhost:${PORT}`);
    console.log(`=======================================================`);
  });
}

// Hanya jalankan HTTP listener secara otomatis jika bukan dalam mode automated testing (Vitest)
if (process.env.NODE_ENV !== "test") {
  runServer().catch((error) => {
    console.error("Gagal menjalankan server utama:", error);
  });
}
