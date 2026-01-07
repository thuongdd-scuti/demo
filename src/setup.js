import { pool } from "./config/database.js";

async function setupDatabase() {
  const client = await pool.connect();

  try {
    console.log("🚀 Bắt đầu setup database...\n");

    // Tạo extension pgvector
    console.log("1. Tạo extension pgvector...");
    await client.query("CREATE EXTENSION IF NOT EXISTS vector");
    console.log("✓ pgvector extension đã được tạo\n");

    // Drop các bảng cũ nếu có
    console.log("2. Drop các bảng cũ (nếu có)...");
    await client.query("DROP TABLE IF EXISTS documents_flat CASCADE");
    await client.query("DROP TABLE IF EXISTS documents_ivf CASCADE");
    await client.query("DROP TABLE IF EXISTS documents_hnsw CASCADE");
    console.log("✓ Đã xóa các bảng cũ\n");

    // Tạo bảng với Flat Index (No Index)
    console.log("3. Tạo bảng documents_flat (Flat Index - No Index)...");
    await client.query(`
      CREATE TABLE documents_flat (
        id SERIAL PRIMARY KEY,
        content TEXT NOT NULL,
        embedding vector(384) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log("✓ Bảng documents_flat đã được tạo\n");

    // Tạo bảng với IVF Index
    console.log("4. Tạo bảng documents_ivf (IVF Index)...");
    await client.query(`
      CREATE TABLE documents_ivf (
        id SERIAL PRIMARY KEY,
        content TEXT NOT NULL,
        embedding vector(384) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    // IVF index sẽ được tạo sau khi insert dữ liệu (cần ít nhất 1000 rows)
    console.log(
      "✓ Bảng documents_ivf đã được tạo (index sẽ tạo sau khi seed)\n"
    );

    // Tạo bảng với HNSW Index
    console.log("5. Tạo bảng documents_hnsw (HNSW Index)...");
    await client.query(`
      CREATE TABLE documents_hnsw (
        id SERIAL PRIMARY KEY,
        content TEXT NOT NULL,
        embedding vector(384) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    // HNSW index sẽ được tạo sau khi insert dữ liệu
    console.log(
      "✓ Bảng documents_hnsw đã được tạo (index sẽ tạo sau khi seed)\n"
    );

    console.log("✅ Setup database hoàn tất!\n");
    console.log("📝 Ghi chú:");
    console.log("   - Flat Index: Không có index, tìm kiếm tuần tự");
    console.log("   - IVF Index: Sẽ tạo sau khi có >= 1000 rows");
    console.log("   - HNSW Index: Sẽ tạo sau khi có dữ liệu");
    console.log("\n👉 Tiếp theo chạy: npm run seed\n");
  } catch (error) {
    console.error("❌ Lỗi khi setup database:", error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Chạy setup
setupDatabase().catch(console.error);
