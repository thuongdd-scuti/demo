import { pool } from "./config/database.js";
import { createEmbedding, embeddingToVector } from "./utils/embedding.js";

// Các query mẫu để test
const testQueries = [
  "Làm thế nào để xây dựng web application với JavaScript?",
  // "Machine learning và AI trong Python",
  // "Tìm kiếm vector embeddings và semantic search",
  // "Container và deployment với Docker Kubernetes",
  // "Bảo mật web application và API authentication",
];

async function queryWithIndex(client, tableName, queryEmbedding, limit = 5) {
  const start = process.hrtime.bigint();

  const result = await client.query(
    `SELECT id, content, 
            1 - (embedding <=> $1) as similarity
     FROM ${tableName}
     ORDER BY embedding <=> $1
     LIMIT $2`,
    [embeddingToVector(queryEmbedding), limit]
  );

  const end = process.hrtime.bigint();
  const durationMs = Number(end - start) / 1_000_000;

  return {
    results: result.rows,
    duration: durationMs,
    count: result.rows.length,
  };
}

async function explainQuery(client, tableName, queryEmbedding) {
  const result = await client.query(
    `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
     SELECT id, content, 
            1 - (embedding <=> $1) as similarity
     FROM ${tableName}
     ORDER BY embedding <=> $1
     LIMIT 5`,
    [embeddingToVector(queryEmbedding)]
  );

  return result.rows[0]["QUERY PLAN"][0];
}

async function runQueryComparison() {
  const client = await pool.connect();

  try {
    console.log("🔍 BẮT ĐẦU SO SÁNH HIỆU SUẤT QUERY\n");
    console.log("═".repeat(80));

    for (const query of testQueries) {
      console.log(`\n📝 Query: "${query}"\n`);
      console.log("⏳ Đang tạo embedding cho query...");
      const queryEmbedding = await createEmbedding(query);
      console.log("✓ Đã tạo embedding\n");

      // Query với Flat Index (No Index)
      console.log("1️⃣  FLAT INDEX (No Index - Sequential Scan)");
      console.log("─".repeat(80));
      const flatResult = await queryWithIndex(
        client,
        "documents_flat",
        queryEmbedding
      );
      console.log(`⏱️  Thời gian: ${flatResult.duration.toFixed(2)} ms`);
      console.log(`📊 Kết quả tìm được: ${flatResult.count} documents`);
      console.log("\nTop 3 kết quả:");
      flatResult.results.slice(0, 3).forEach((row, idx) => {
        console.log(
          `   ${idx + 1}. [${(row.similarity * 100).toFixed(
            1
          )}%] ${row.content.substring(0, 80)}...`
        );
      });

      // Query với IVF Index
      console.log("\n2️⃣  IVF INDEX (Inverted File Index)");
      console.log("─".repeat(80));
      const ivfResult = await queryWithIndex(
        client,
        "documents_ivf",
        queryEmbedding
      );
      console.log(`⏱️  Thời gian: ${ivfResult.duration.toFixed(2)} ms`);
      console.log(`📊 Kết quả tìm được: ${ivfResult.count} documents`);
      console.log("\nTop 3 kết quả:");
      ivfResult.results.slice(0, 3).forEach((row, idx) => {
        console.log(
          `   ${idx + 1}. [${(row.similarity * 100).toFixed(
            1
          )}%] ${row.content.substring(0, 80)}...`
        );
      });

      // Query với HNSW Index
      console.log("\n3️⃣  HNSW INDEX (Hierarchical Navigable Small World)");
      console.log("─".repeat(80));
      const hnswResult = await queryWithIndex(
        client,
        "documents_hnsw",
        queryEmbedding
      );
      console.log(`⏱️  Thời gian: ${hnswResult.duration.toFixed(2)} ms`);
      console.log(`📊 Kết quả tìm được: ${hnswResult.count} documents`);
      console.log("\nTop 3 kết quả:");
      hnswResult.results.slice(0, 3).forEach((row, idx) => {
        console.log(
          `   ${idx + 1}. [${(row.similarity * 100).toFixed(
            1
          )}%] ${row.content.substring(0, 80)}...`
        );
      });

      // So sánh hiệu suất
      console.log("\n📊 SO SÁNH HIỆU SUẤT:");
      console.log("─".repeat(80));
      const times = [
        { name: "Flat Index", time: flatResult.duration },
        { name: "IVF Index", time: ivfResult.duration },
        { name: "HNSW Index", time: hnswResult.duration },
      ].sort((a, b) => a.time - b.time);

      times.forEach((item, idx) => {
        const emoji = idx === 0 ? "🥇" : idx === 1 ? "🥈" : "🥉";
        const speedup =
          idx === 0
            ? ""
            : ` (${(times[idx].time / times[0].time).toFixed(2)}x chậm hơn)`;
        console.log(
          `   ${emoji} ${item.name}: ${item.time.toFixed(2)} ms${speedup}`
        );
      });

      console.log("\n" + "═".repeat(80));
    }

    // Query plan comparison
    console.log("\n\n🔬 PHÂN TÍCH QUERY PLAN (Query đầu tiên)\n");
    console.log("═".repeat(80));

    const firstQueryEmbedding = await createEmbedding(testQueries[0]);

    console.log("\n1️⃣  FLAT INDEX - Query Plan:");
    console.log("─".repeat(80));
    const flatPlan = await explainQuery(
      client,
      "documents_flat",
      firstQueryEmbedding
    );
    console.log(`Execution Time: ${flatPlan["Execution Time"].toFixed(2)} ms`);
    console.log(`Planning Time: ${flatPlan["Planning Time"].toFixed(2)} ms`);
    console.log(`Node Type: ${flatPlan["Plan"]["Node Type"]}`);

    console.log("\n2️⃣  IVF INDEX - Query Plan:");
    console.log("─".repeat(80));
    const ivfPlan = await explainQuery(
      client,
      "documents_ivf",
      firstQueryEmbedding
    );
    console.log(`Execution Time: ${ivfPlan["Execution Time"].toFixed(2)} ms`);
    console.log(`Planning Time: ${ivfPlan["Planning Time"].toFixed(2)} ms`);
    console.log(`Node Type: ${ivfPlan["Plan"]["Node Type"]}`);

    console.log("\n3️⃣  HNSW INDEX - Query Plan:");
    console.log("─".repeat(80));
    const hnswPlan = await explainQuery(
      client,
      "documents_hnsw",
      firstQueryEmbedding
    );
    console.log(`Execution Time: ${hnswPlan["Execution Time"].toFixed(2)} ms`);
    console.log(`Planning Time: ${hnswPlan["Planning Time"].toFixed(2)} ms`);
    console.log(`Node Type: ${hnswPlan["Plan"]["Node Type"]}`);
  } catch (error) {
    console.error("❌ Lỗi khi query:", error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Chạy query comparison
runQueryComparison().catch(console.error);
