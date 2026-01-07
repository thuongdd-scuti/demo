import { pipeline } from "@xenova/transformers";

let embedder = null;

// Khởi tạo model embedding (chỉ load 1 lần)
export async function initEmbedding() {
  if (!embedder) {
    console.log("⏳ Đang tải model embedding (chỉ lần đầu)...");
    // Sử dụng model nhỏ gọn: all-MiniLM-L6-v2 (384 dimensions)
    embedder = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");
    console.log("✓ Model đã sẵn sàng!\n");
  }
  return embedder;
}

// Tạo embedding từ text
export async function createEmbedding(text) {
  const model = await initEmbedding();

  // Tạo embedding
  const output = await model(text, { pooling: "mean", normalize: true });

  // Convert sang array
  const embedding = Array.from(output.data);

  return embedding;
}

// Tạo embeddings cho nhiều texts
export async function createBatchEmbeddings(texts, onProgress = null) {
  const model = await initEmbedding();
  const embeddings = [];

  for (let i = 0; i < texts.length; i++) {
    const embedding = await createEmbedding(texts[i]);

    if (i === 0) {
      console.log("embedding ==================", embedding);
    }
    embeddings.push(embedding);

    if (onProgress) {
      onProgress(i + 1, texts.length);
    }
  }

  return embeddings;
}

// Chuyển đổi embedding thành format cho pgvector
export function embeddingToVector(embedding) {
  return `[${embedding.join(",")}]`;
}
