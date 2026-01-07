# PGVector Demo - So sánh các phương pháp indexing

Demo ứng dụng Node.js sử dụng PostgreSQL với pgvector để so sánh hiệu suất của 3 phương pháp indexing:

- **Flat Index** (No index - tìm kiếm tuần tự)
- **IVF Index** (Inverted File Index)
- **HNSW Index** (Hierarchical Navigable Small World)

## Yêu cầu

- Node.js 18+
- PostgreSQL 14+ với extension pgvector
- RAM: 4GB+

## Cài đặt PostgreSQL và pgvector

### macOS

```bash
brew install postgresql@15
brew services start postgresql@15
brew install pgvector
```

### Tạo database

```bash
psql postgres
CREATE DATABASE pgvector_demo;
\q
```

## Cài đặt

1. Clone và cài đặt dependencies:

```bash
npm install
```

2. Tạo file `.env`:

```bash
cp .env.example .env
# Chỉnh sửa .env với thông tin database của bạn
```

3. Khởi tạo database và tables:

```bash
npm run setup
```

4. Seed dữ liệu mẫu:

```bash
npm run seed
```

5. Chạy demo so sánh query:

```bash
npm run query
```

## Hoặc chạy tất cả trong một lệnh

```bash
npm start
```

## Kết quả

Demo sẽ:

1. Tạo embeddings cho các văn bản mẫu
2. Lưu vào 3 bảng với 3 loại index khác nhau
3. Thực hiện tìm kiếm vector similarity trên cả 3 bảng
4. So sánh thời gian query và kết quả

## Giải thích các Index

### Flat Index (No Index)

- Tìm kiếm tuần tự qua tất cả vectors
- 100% accuracy
- Chậm với dữ liệu lớn
- Phù hợp: < 10K vectors

### IVF (Inverted File Index)

- Phân cụm vectors thành các clusters
- Trade-off giữa tốc độ và accuracy
- Tốc độ trung bình
- Phù hợp: 10K - 1M vectors

### HNSW (Hierarchical Navigable Small World)

- Graph-based index
- Query nhanh nhất
- Cần nhiều RAM hơn
- Phù hợp: > 100K vectors
