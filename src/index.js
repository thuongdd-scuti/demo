import { testConnection, closePool } from "./config/database.js";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

async function runCommand(command, description) {
  console.log(`\n${"=".repeat(80)}`);
  console.log(`▶️  ${description}`);
  console.log(`${"=".repeat(80)}\n`);

  try {
    const { stdout, stderr } = await execAsync(command);
    if (stdout) console.log(stdout);
    if (stderr) console.error(stderr);
    return true;
  } catch (error) {
    console.error(`❌ Lỗi khi chạy: ${description}`);
    console.error(error.message);
    return false;
  }
}

async function main() {
  console.log("\n");
  console.log("╔" + "═".repeat(78) + "╗");
  console.log(
    "║" +
      " ".repeat(15) +
      "🚀 PGVECTOR DEMO - SO SÁNH INDEXING" +
      " ".repeat(28) +
      "║"
  );
  console.log("╚" + "═".repeat(78) + "╝");
  console.log("\n");

  // Test kết nối database
  console.log("🔌 Kiểm tra kết nối database...\n");
  const connected = await testConnection();
  await closePool();

  if (!connected) {
    console.error("\n❌ Không thể kết nối database!");
    console.log("\n📝 Hướng dẫn:");
    console.log("1. Đảm bảo PostgreSQL đang chạy");
    console.log("2. Tạo database: createdb pgvector_demo");
    console.log("3. Kiểm tra file .env có đúng thông tin kết nối");
    console.log("\nSau đó chạy lại: npm start\n");
    process.exit(1);
  }

  console.log("\n📋 Demo sẽ thực hiện các bước sau:");
  console.log(
    "   1. Setup database và tạo 3 bảng với các loại index khác nhau"
  );
  console.log("   2. Seed dữ liệu mẫu (~50 documents về công nghệ)");
  console.log("   3. So sánh hiệu suất query giữa 3 loại index\n");

  console.log("⏳ Bắt đầu sau 2 giây...\n");
  await new Promise((resolve) => setTimeout(resolve, 2000));

  // Bước 1: Setup database
  const setupSuccess = await runCommand(
    "node src/setup.js",
    "BƯỚC 1: SETUP DATABASE"
  );
  if (!setupSuccess) {
    console.log("\n❌ Setup database thất bại. Dừng demo.\n");
    process.exit(1);
  }

  // Bước 2: Seed dữ liệu
  const seedSuccess = await runCommand(
    "node src/seed.js",
    "BƯỚC 2: SEED DỮ LIỆU"
  );
  if (!seedSuccess) {
    console.log("\n❌ Seed dữ liệu thất bại. Dừng demo.\n");
    process.exit(1);
  }

  // Bước 3: Query comparison
  const querySuccess = await runCommand(
    "node src/query.js",
    "BƯỚC 3: SO SÁNH QUERY"
  );
  if (!querySuccess) {
    console.log("\n❌ Query comparison thất bại.\n");
    process.exit(1);
  }

  // Kết thúc
  console.log("\n");
  console.log("╔" + "═".repeat(78) + "╗");
  console.log(
    "║" + " ".repeat(28) + "✅ DEMO HOÀN TẤT!" + " ".repeat(30) + "║"
  );
  console.log("╚" + "═".repeat(78) + "╝");
  console.log("\n");
  console.log("📚 Tài liệu tham khảo:");
  console.log("   • pgvector: https://github.com/pgvector/pgvector");
  console.log("   • PostgreSQL: https://www.postgresql.org/");
  console.log(
    "   • Vector Search: https://www.pinecone.io/learn/vector-search/"
  );
  console.log("\n💡 Gợi ý tiếp theo:");
  console.log(
    "   • Thử với dataset lớn hơn (10K+ vectors) để thấy rõ sự khác biệt"
  );
  console.log(
    "   • Tune các tham số index (IVF lists, HNSW m, ef_construction)"
  );
  console.log(
    "   • Integrate với embedding models khác (OpenAI, Cohere, etc.)"
  );
  console.log("   • Xây dựng API search với Express.js");
  console.log("\n");
}

// Chạy main
main().catch((error) => {
  console.error("\n❌ Lỗi:", error);
  process.exit(1);
});
