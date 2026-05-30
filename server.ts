import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import apiRouter from "./server/routes.js";
import { initializeDatabase } from "./server/database.js";

async function runServer() {
  const app = express();
  const PORT = 3000;

  // Meningkatkan batas ukuran request body agar muat untuk KTM File upload (Base64)
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ limit: "10mb", extended: true }));

  // Inisialisasi Database Relasional SQLite
  try {
    await initializeDatabase();
    console.log("Inisialisasi database dan seeding default selesai.");
  } catch (error: any) {
    console.error("Gagal melakukan inisialisasi basis data pada server start:", error.message);
  }

  // Menempelkan router REST API ORMAWA
  app.use("/api", apiRouter);

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "running", time: new Date() });
  });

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

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`=======================================================`);
    console.log(`SERVER BERHASIL DIAKTIFKAN!`);
    console.log(`Silakan akses aplikasi pada: http://localhost:${PORT}`);
    console.log(`=======================================================`);
  });
}

runServer().catch((error) => {
  console.error("Gagal menjalankan server utama:", error);
});
