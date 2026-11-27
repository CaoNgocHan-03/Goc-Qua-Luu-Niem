// Đọc dữ liệu sản phẩm từ db.json
export async function getProducts() {
    try {
        const response = await fetch("./db.json");

        if (!response.ok) {
            throw new Error("Không thể tải dữ liệu sản phẩm từ db.json");
        }

        const products = await response.json();

        if (!Array.isArray(products)) {
            throw new Error("Dữ liệu sản phẩm không đúng định dạng.");
        }

        return products;
    } catch (error) {
        console.error("Lỗi tải dữ liệu:", error);
        throw error;
    }
}
