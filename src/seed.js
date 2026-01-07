import { pool } from "./config/database.js";
import { createBatchEmbeddings, embeddingToVector } from "./utils/embedding.js";
import { sampleDocuments } from "./data/sampleData.js";

async function seedDatabase() {
  const client = await pool.connect();

  try {
    console.log("🌱 Bắt đầu seed dữ liệu...\n");
    console.log(`📊 Tổng số documents: ${sampleDocuments.length}\n`);

    // Tạo embeddings cho tất cả documents
    console.log("⏳ Đang tạo embeddings cho các documents...");
    const embeddings = await createBatchEmbeddings(
      sampleDocuments,
      (current, total) => {
        process.stdout.write(
          `\r   Tiến độ: ${current}/${total} (${Math.round(
            (current / total) * 100
          )}%)`
        );
      }
    );
    console.log("\n✓ Đã tạo xong embeddings!\n");

    // Insert vào bảng Flat Index
    console.log("1. Insert vào documents_flat...");
    await client.query("BEGIN");
    for (let i = 0; i < sampleDocuments.length; i++) {
      await client.query(
        "INSERT INTO documents_flat (content, embedding) VALUES ($1, $2)",
        [sampleDocuments[i], embeddingToVector(embeddings[i])]
      );
    }
    await client.query("COMMIT");
    console.log(
      `✓ Đã insert ${sampleDocuments.length} documents vào documents_flat\n`
    );

    // Insert vào bảng IVF Index
    console.log("2. Insert vào documents_ivf...");
    await client.query("BEGIN");
    for (let i = 0; i < sampleDocuments.length; i++) {
      await client.query(
        "INSERT INTO documents_ivf (content, embedding) VALUES ($1, $2)",
        [sampleDocuments[i], embeddingToVector(embeddings[i])]
      );
    }
    await client.query("COMMIT");
    console.log(
      `✓ Đã insert ${sampleDocuments.length} documents vào documents_ivf`
    );

    // Tạo IVF index (nếu có đủ dữ liệu)
    if (sampleDocuments.length >= 10) {
      console.log("   Đang tạo IVF index...");
      const lists = Math.max(Math.floor(sampleDocuments.length / 10), 1);
      await client.query(`
        CREATE INDEX ON documents_ivf 
        USING ivfflat (embedding vector_cosine_ops) 
        WITH (lists = ${lists})
      `);
      console.log(`   ✓ Đã tạo IVF index với ${lists} lists\n`);
    } else {
      console.log("   ⚠ Không đủ dữ liệu để tạo IVF index (cần >= 10 rows)\n");
    }

    // Insert vào bảng HNSW Index
    console.log("3. Insert vào documents_hnsw...");
    await client.query("BEGIN");
    for (let i = 0; i < sampleDocuments.length; i++) {
      await client.query(
        "INSERT INTO documents_hnsw (content, embedding) VALUES ($1, $2)",
        [sampleDocuments[i], embeddingToVector(embeddings[i])]
      );
    }
    await client.query("COMMIT");
    console.log(
      `✓ Đã insert ${sampleDocuments.length} documents vào documents_hnsw`
    );

    // Tạo HNSW index
    console.log("   Đang tạo HNSW index...");
    await client.query(`
      CREATE INDEX ON documents_hnsw 
      USING hnsw (embedding vector_cosine_ops) 
      WITH (m = 16, ef_construction = 64)
    `);
    console.log("   ✓ Đã tạo HNSW index (m=16, ef_construction=64)\n");

    // Hiển thị thống kê
    console.log("📊 Thống kê:");
    const flatCount = await client.query("SELECT COUNT(*) FROM documents_flat");
    const ivfCount = await client.query("SELECT COUNT(*) FROM documents_ivf");
    const hnswCount = await client.query("SELECT COUNT(*) FROM documents_hnsw");

    console.log(
      `   - documents_flat:  ${flatCount.rows[0].count} rows (No Index)`
    );
    console.log(
      `   - documents_ivf:   ${ivfCount.rows[0].count} rows (IVF Index)`
    );
    console.log(
      `   - documents_hnsw:  ${hnswCount.rows[0].count} rows (HNSW Index)`
    );

    console.log("\n✅ Seed dữ liệu hoàn tất!");
    console.log("\n👉 Tiếp theo chạy: npm run query\n");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("❌ Lỗi khi seed database:", error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Chạy seed
seedDatabase().catch(console.error);
