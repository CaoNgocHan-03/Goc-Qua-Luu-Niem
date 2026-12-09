
// Lấy dữ liệu sản phẩm từ file db.json
export async function getProducts() {
    const response = await fetch("./db.json");

    if (!response.ok) {
        throw new Error("Không thể tải dữ liệu sản phẩm.");
    }

    const products = await response.json();

    return products;
}
