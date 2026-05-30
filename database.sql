-- Skema Database Sistem Pendaftaran Online ORMAWA (Versi 1.1)
-- Multi-Tenant Schema untuk Dukungan Banyak Organisasi (ORMAWA)

-- 1. Tabel Master_Ormawa
CREATE TABLE IF NOT EXISTS master_ormawa (
    id_ormawa INTEGER PRIMARY KEY AUTOINCREMENT,
    nama_ormawa VARCHAR(100) NOT NULL UNIQUE,
    deskripsi TEXT
);

-- 2. Tabel Admin_Ormawa
CREATE TABLE IF NOT EXISTS admin_ormawa (
    id_admin INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    id_ormawa INTEGER NOT NULL,
    FOREIGN KEY (id_ormawa) REFERENCES master_ormawa (id_ormawa) ON DELETE CASCADE
);

-- 3. Tabel Pendaftaran
CREATE TABLE IF NOT EXISTS pendaftaran (
    id_pendaftaran INTEGER PRIMARY KEY AUTOINCREMENT,
    nim VARCHAR(10) NOT NULL,
    nama VARCHAR(150) NOT NULL,
    jurusan VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL,
    alasan TEXT NOT NULL,
    berkas_ktm TEXT NOT NULL, -- Menyimpan data KTM representasi Base64
    status_seleksi VARCHAR(20) DEFAULT 'Pending' CHECK (status_seleksi IN ('Pending', 'Lolos', 'Ditolak')),
    id_ormawa INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_ormawa) REFERENCES master_ormawa (id_ormawa) ON DELETE CASCADE,
    
    -- Validasi NIM minimal 1 hingga 10 digit angka saja
    CONSTRAINT valid_nim CHECK (
        length(nim) <= 10 AND 
        nim GLOB '[0-9]*' AND
        length(nim) >= 1
    ),
    -- Mencegah pendaftar mendaftar double di ORMAWA yang sama
    UNIQUE(nim, id_ormawa)
);

-- 4. Tabel Audit Log Keamanan
CREATE TABLE IF NOT EXISTS audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(100) NOT NULL,
    action VARCHAR(100) NOT NULL,
    target VARCHAR(150),
    details TEXT,
    id_ormawa INTEGER,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_ormawa) REFERENCES master_ormawa (id_ormawa) ON DELETE SET NULL
);
