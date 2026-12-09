import { getProducts } from "./products.js";

// Lấy các phần tử HTML
const productGrid = document.querySelector("#product-grid");
const productCount = document.querySelector("#product-count");
const headerSearchForm = document.querySelector("#header-search-form");
const headerSearchInput = document.querySelector("#header-search-input");

const searchInputs = [headerSearchInput].filter(Boolean);
const searchForms = [headerSearchForm].filter(Boolean);

const priceFilter = document.querySelector("#price-filter");
const sortProducts = document.querySelector("#sort-products");
const resetProductFilters = document.querySelector("#reset-product-filters");
const categoryCards = document.querySelectorAll(".category-card");

const detailOverlay = document.querySelector("#detail-overlay");
const cartOverlay = document.querySelector("#cart-overlay");

// Định dạng tiền Việt Nam
const formatMoney = (value) => {
    return new Intl.NumberFormat("vi-VN").format(value) + "đ";
};

// Tránh đưa nội dung dữ liệu trực tiếp vào HTML
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (character) => {
        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return characters[character];
    });
}

// Dữ liệu và trạng thái
let products = [];
let cart = [];
let selectedProduct = null;
let detailQuantity = 1;
let activeCategory = "";
let activeGiftGuide = "";
let searchKeyword = "";
// Dữ liệu quản lý kho và đơn hàng
const INVENTORY_KEY = "gqln_inventory";
const ORDERS_KEY = "gqln_orders";

let inventory = JSON.parse(
    localStorage.getItem(INVENTORY_KEY) || "{}"
);

let orders = JSON.parse(
    localStorage.getItem(ORDERS_KEY) || "[]"
);

const giftGuideProducts = {
    birthday: [
        "GQ004", "GQ005", "GQ006",
        "GQ010", "GQ011", "GQ012",
        "GQ013", "GQ014"
    ],

    anniversary: [
        "GQ007", "GQ008", "GQ009",
        "GQ013", "GQ014",
        "GQ024", "GQ025", "GQ026", "GQ027",
        "GQ034", "GQ035"
    ],

    thanks: [
        "GQ001", "GQ002", "GQ003",
        "GQ015", "GQ016", "GQ017",
        "GQ030", "GQ031"
    ],

    friends: [
        "GQ001", "GQ002", "GQ003",
        "GQ010", "GQ011", "GQ012",
        "GQ032", "GQ033"
    ]
};
// Hiển thị sản phẩm
function renderProducts(productList) {
    productCount.textContent = `${productList.length} sản phẩm`;

    if (productList.length === 0) {
        productGrid.innerHTML = `
            <p class="empty-state">
                Không tìm thấy sản phẩm phù hợp.
                Hãy thử từ khóa hoặc mức giá khác.
            </p>
        `;
        return;
    }

    productGrid.innerHTML = productList.map((product) => `
        <article class="product-card">
            <div class="product-image">
                <img
                    src="${escapeHTML(product.image)}"
                    alt="${escapeHTML(product.name)}"
                    loading="lazy"
                    onerror="this.src='https://placehold.co/600x600/f3e7e8/70243d?text=Goc+Qua+Luu+Niem'">

                <span class="product-tag">
                    ${escapeHTML(product.badge)}
                </span>
            </div>

            <div class="product-info">
                <span class="product-type">
                    ${escapeHTML(product.categoryLabel)}
                </span>

                <h3>${escapeHTML(product.name)}</h3>

                <p>${escapeHTML(product.description)}</p>

                <div class="product-bottom">
                    <strong>${formatMoney(product.price)}</strong>

                    <div class="product-actions">
                        <button
                            class="detail-button"
                            type="button"
                            data-detail="${escapeHTML(product.id)}">
                            Xem chi tiết
                        </button>

                        <button
                            class="add-cart-button"
                            type="button"
                            data-add="${escapeHTML(product.id)}"
                            aria-label="Thêm sản phẩm vào giỏ hàng">
                            +
                        </button>
                    </div>
                </div>
            </div>
        </article>
    `).join("");
}




// Tìm kiếm và lọc sản phẩm
function applyFilters() {
    const normalizeText = (text) => {
        return String(text || "")
            .toLocaleLowerCase("vi")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/đ/g, "d");
    };

    const keyword = normalizeText(searchKeyword.trim());
    const selectedPrice = priceFilter.value;

    let filteredProducts = products.filter((product) => {
        const productName = normalizeText(product.name);
        const matchesName = productName.includes(keyword);

        const matchesCategory =
            keyword !== "" ||
            activeCategory === "" ||
            product.category === activeCategory;

        const matchesGiftGuide =
            activeGiftGuide === "" ||
            giftGuideProducts[activeGiftGuide].includes(product.id);

        let matchesPrice = true;

        if (selectedPrice === "under-100") {
    matchesPrice = product.price < 100000;
} else if (selectedPrice === "100-300") {
    matchesPrice =
        product.price >= 100000 &&
        product.price <= 300000;
} else if (selectedPrice === "300-500") {
    matchesPrice =
        product.price > 300000 &&
        product.price <= 500000;
} else if (selectedPrice === "over-500") {
    matchesPrice = product.price > 500000;
}

        return (
            matchesName &&
            matchesCategory &&
            matchesGiftGuide &&
            matchesPrice
        );
    });

// Sắp xếp sản phẩm
const selectedSort = sortProducts.value;

if (selectedSort === "price-asc") {
    filteredProducts.sort((a, b) => Number(a.price) - Number(b.price));
} else if (selectedSort === "price-desc") {
    filteredProducts.sort((a, b) => Number(b.price) - Number(a.price));
} else if (selectedSort === "name-asc") {
    filteredProducts.sort((a, b) =>
        a.name.localeCompare(b.name, "vi")
    );
}

renderProducts(filteredProducts);

}

// Chọn danh mục
categoryCards.forEach((card) => {
    card.addEventListener("click", () => {
        const category = card.dataset.category;

        // Bấm lại danh mục đang chọn sẽ bỏ lọc
        activeCategory =
            activeCategory === category ? "" : category;

        categoryCards.forEach((item) => {
            item.classList.toggle(
                "active",
                item.dataset.category === activeCategory
            );
        });

        applyFilters();

        document.querySelector("#san-pham").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });
});

function handleSearch(input) {
    const wasEmpty = searchKeyword.trim() === "";

    // Lưu vị trí cuộn hiện tại
    const currentScrollY = window.scrollY;

    searchKeyword = input.value;

    // Đồng bộ các ô tìm kiếm
    searchInputs.forEach((item) => {
        if (item !== input) {
            item.value = searchKeyword;
        }
    });

    // Bỏ trạng thái lọc danh mục và gợi ý quà
    activeGiftGuide = "";
    activeCategory = "";

    document.querySelectorAll(".gift-guide-btn").forEach((button) => {
        button.classList.remove("active");
    });

    document.querySelectorAll(".category-card").forEach((card) => {
        card.classList.remove("active");
    });

    // Cập nhật sản phẩm
    applyFilters();

    const isEmpty = searchKeyword.trim() === "";

    // Chỉ cuộn xuống khi bắt đầu tìm kiếm
    if (wasEmpty && !isEmpty) {
        productGrid.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    } else {
        // Giữ nguyên vị trí khi tiếp tục nhập hoặc xóa chữ
        window.scrollTo({
            top: currentScrollY,
            behavior: "instant"
        });
    }
}

// Tìm kiếm tự động khi nhập
searchInputs.forEach((input) => {
    input.addEventListener("input", () => {
        handleSearch(input);
    });
});

// Nhấn Enter để đến kết quả
searchForms.forEach((form) => {
    form.addEventListener("submit", (event) => {
        event.preventDefault();

        const input = form.querySelector('input[type="search"]');

        if (input) {
            handleSearch(input, true);
        }
    });
});


// Lọc giá và tự động cuộn đến kết quả
priceFilter.addEventListener("change", () => {
    applyFilters();

    document.querySelector("#san-pham").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
});
// Sắp xếp sản phẩm
sortProducts.addEventListener("change", () => {
    applyFilters();
});

// Xóa bộ lọc
resetProductFilters.addEventListener("click", () => {
    priceFilter.value = "all";
    sortProducts.value = "default";
    applyFilters();
});

// Mở chi tiết sản phẩm
function openDetail(product) {
    if (!product) return;

    selectedProduct = product;
    detailQuantity = 1;

    document.querySelector("#detail-image").src = product.image;
    document.querySelector("#detail-image").alt = product.name;

    document.querySelector("#detail-type").textContent =
        product.categoryLabel;

    document.querySelector("#detail-name").textContent =
        product.name;

    document.querySelector("#detail-description").textContent =
        product.description;

    document.querySelector("#detail-price").textContent =
        formatMoney(product.price);

    document.querySelector("#detail-quantity").textContent =
        detailQuantity;

    detailOverlay.classList.add("show");
    detailOverlay.setAttribute("aria-hidden", "false");
}

// Đóng chi tiết
function closeDetail() {
    detailOverlay.classList.remove("show");
    detailOverlay.setAttribute("aria-hidden", "true");
}

document.querySelector("#detail-close").addEventListener(
    "click",
    closeDetail
);

detailOverlay.addEventListener("click", (event) => {
    if (event.target === detailOverlay) {
        closeDetail();
    }
});

// Tăng số lượng trong chi tiết
document.querySelector("#detail-minus").addEventListener("click", () => {
    detailQuantity = Math.max(1, detailQuantity - 1);

    document.querySelector("#detail-quantity").textContent =
        detailQuantity;
});

// Giảm số lượng trong chi tiết
document.querySelector("#detail-plus").addEventListener("click", () => {
    detailQuantity = Math.min(99, detailQuantity + 1);

    document.querySelector("#detail-quantity").textContent =
        detailQuantity;
});

// Thêm sản phẩm vào giỏ hàng
function addToCart(product, quantity = 1) {
    if (!product) return;

    const existingItem = cart.find(
        (item) => item.id === product.id
    );

    if (existingItem) {
        existingItem.quantity = Math.min(
            99,
            existingItem.quantity + quantity
        );
    } else {
        cart.push({
            ...product,
            quantity
        });
    }

    updateCart();
}

// Thêm vào giỏ từ cửa sổ chi tiết
document.querySelector("#detail-add-cart").addEventListener("click", () => {
    if (selectedProduct) {
        addToCart(selectedProduct, detailQuantity);
        closeDetail();
    }
});

// Nhấn nút xem chi tiết hoặc thêm nhanh vào giỏ
productGrid.addEventListener("click", (event) => {
    const detailButton = event.target.closest("[data-detail]");
    const addButton = event.target.closest("[data-add]");

    if (detailButton) {
        const product = products.find(
            (item) => item.id === detailButton.dataset.detail
        );

        openDetail(product);
    }

    if (addButton) {
        const product = products.find(
            (item) => item.id === addButton.dataset.add
        );

        addToCart(product);

        addButton.textContent = "✓";

        setTimeout(() => {
            if (addButton.isConnected) {
                addButton.textContent = "+";
            }
        }, 800);
    }
});

// Cập nhật giao diện giỏ hàng
function updateCart() {
    const totalQuantity = cart.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    const totalMoney = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    document.querySelector("#cart-count").textContent =
        totalQuantity;

    document.querySelector("#cart-total").textContent =
        formatMoney(totalMoney);

    const cartItems = document.querySelector("#cart-items");

    if (cart.length === 0) {
        cartItems.innerHTML = `
            <p class="empty-state">
                Giỏ hàng đang trống.
                Hãy chọn một món quà bạn yêu thích.
            </p>
        `;
        return;
    }

    cartItems.innerHTML = cart.map((item) => `
        <article class="cart-item">
            <img
                src="${escapeHTML(item.image)}"
                alt="${escapeHTML(item.name)}">

            <div class="cart-item-info">
                <strong>${escapeHTML(item.name)}</strong>

                <span>
                    ${formatMoney(item.price)} × ${item.quantity}
                </span>

                <div class="cart-item-controls">
                    <button
                        type="button"
                        data-minus="${escapeHTML(item.id)}">
                        −
                    </button>

                    <span>${item.quantity}</span>

                    <button
                        type="button"
                        data-plus="${escapeHTML(item.id)}">
                        +
                    </button>

                    <button
                        type="button"
                        class="remove-item"
                        data-remove="${escapeHTML(item.id)}">
                        Xóa
                    </button>
                </div>
            </div>

            <strong>
                ${formatMoney(item.price * item.quantity)}
            </strong>
        </article>
    `).join("");
}

// Mở giỏ hàng
document.querySelector("#open-cart").addEventListener("click", () => {
    cartOverlay.classList.add("show");
    cartOverlay.setAttribute("aria-hidden", "false");
});

// Đóng giỏ hàng
function closeCart() {
    cartOverlay.classList.remove("show");
    cartOverlay.setAttribute("aria-hidden", "true");
}

document.querySelector("#cart-close").addEventListener(
    "click",
    closeCart
);

cartOverlay.addEventListener("click", (event) => {
    if (event.target === cartOverlay) {
        closeCart();
    }
});

// Tăng, giảm hoặc xóa sản phẩm trong giỏ
document.querySelector("#cart-items").addEventListener("click", (event) => {
    const plusButton = event.target.closest("[data-plus]");
    const minusButton = event.target.closest("[data-minus]");
    const removeButton = event.target.closest("[data-remove]");

    if (!plusButton && !minusButton && !removeButton) return;

    const productId =
        plusButton?.dataset.plus ||
        minusButton?.dataset.minus ||
        removeButton?.dataset.remove;

    const item = cart.find(
        (product) => product.id === productId
    );

    if (!item) return;

    if (plusButton) {
        item.quantity = Math.min(99, item.quantity + 1);
    }

    if (minusButton) {
        item.quantity -= 1;

        if (item.quantity <= 0) {
            cart = cart.filter(
                (product) => product.id !== productId
            );
        }
    }

    if (removeButton) {
        cart = cart.filter(
            (product) => product.id !== productId
        );
    }

    updateCart();
});



// Mở biểu mẫu thông tin nhận hàng
const checkoutOverlay = document.querySelector("#checkout-overlay");
const checkoutForm = document.querySelector("#checkout-form");
const checkoutItems = document.querySelector("#checkout-items");
const checkoutTotal = document.querySelector("#checkout-total");
const checkoutSubtotal = document.querySelector("#checkout-subtotal");
const checkoutShippingFee = document.querySelector("#checkout-shipping-fee");

// Các thành phần của màn hình thanh toán
const paymentOverlay = document.querySelector("#payment-overlay");
const paymentTitle = document.querySelector("#payment-title");
const paymentDescription = document.querySelector("#payment-description");
const paymentContent = document.querySelector("#payment-content");
const paymentConfirm = document.querySelector("#payment-confirm");
// Khu vực hiển thị chi tiết phương thức thanh toán
const paymentMethodDetails = document.querySelector("#payment-method-details");
const paymentMethodContent = document.querySelector("#payment-method-content");


// Hiển thị chi tiết theo phương thức thanh toán được chọn
function updatePaymentMethodDetails() {
    const selected = document.querySelector(
        'input[name="payment-method"]:checked'
    );

    if (!selected) return;

    const method = selected.value;

    if (method === "cod") {
        paymentMethodDetails.hidden = true;
        paymentMethodContent.innerHTML = "";
        return;
    }

    paymentMethodDetails.hidden = false;

    if (method === "bank") {
        const banks = [
            ["Vietcombank", "VCB"],
            ["BIDV", "BIDV"],
            ["VietinBank", "CTG"],
            ["Agribank", "AGR"],
            ["MB Bank", "MB"],
            ["Techcombank", "TCB"],
            ["ACB", "ACB"],
            ["TPBank", "TPB"],
            ["Sacombank", "STB"],
            ["VPBank", "VPB"],
            ["SHB", "SHB"],
            ["HDBank", "HDB"],
            ["VIB", "VIB"],
            ["Eximbank", "EIB"],
            ["SeABank", "SEAB"],
            ["OCB", "OCB"],
            ["MSB", "MSB"],
            ["Nam A Bank", "NAB"]
        ];

        paymentMethodContent.innerHTML = `
            <h3>Chọn ngân hàng</h3>
            <p>Vui lòng chọn ngân hàng bạn muốn sử dụng:</p>

            <div class="bank-grid">
                ${banks.map(([name, code]) => `
                    <button
                        type="button"
                        class="bank-item"
                        data-bank="${name}">
                        <span class="bank-logo">${code}</span>
                        <strong>${name}</strong>
                    </button>
                `).join("")}
            </div>

            <p class="payment-hint">
    Vui lòng chọn ngân hàng để tiếp tục thanh toán.
    Thông tin thanh toán sẽ được hiển thị ở bước tiếp theo.
</p>
        `;

        paymentMethodContent.querySelectorAll(".bank-item").forEach((button) => {
            button.addEventListener("click", () => {
                paymentMethodContent.querySelectorAll(".bank-item")
                    .forEach(item => item.classList.remove("selected"));

                button.classList.add("selected");

                const bankName = button.dataset.bank;

                paymentMethodContent.querySelector(".payment-hint").textContent =
                    `Bạn đã chọn ${bankName}. Vui lòng tiếp tục để xem thông tin thanh toán.`;
            });
        });
    }

    
    if (method === "momo") {
        paymentMethodContent.innerHTML = `
            <h3>Thanh toán qua MoMo</h3>
            <p>Vui lòng chọn hình thức thanh toán:</p>

            <div class="momo-option-list">
                <label class="momo-option">
                    <input
                        type="radio"
                        name="momo-method"
                        value="app">
                    <span>
                        <strong>Mở ứng dụng MoMo</strong>
                        <small>Thanh toán qua ứng dụng MoMo</small>
                    </span>
                </label>

                <label class="momo-option">
                    <input
                        type="radio"
                        name="momo-method"
                        value="qr">
                    <span>
                        <strong>Quét mã QR MoMo</strong>
                        <small>Quét mã bằng ứng dụng MoMo</small>
                    </span>
                </label>
            </div>
        `;
    }


    
    if (method === "card") {
        paymentMethodContent.innerHTML = `
            <h3>Thanh toán bằng thẻ</h3>
            <p>Vui lòng chọn loại thẻ bạn muốn sử dụng:</p>

            <div class="card-brand-list">
                <label class="card-brand">
                    <input type="radio" name="card-type" value="ATM">
                    <span>ATM nội địa</span>
                </label>

                <label class="card-brand">
                    <input type="radio" name="card-type" value="Visa">
                    <span>VISA</span>
                </label>

                <label class="card-brand">
                    <input type="radio" name="card-type" value="Mastercard">
                    <span>Mastercard</span>
                </label>
            </div>

            <p class="payment-hint">
                Vui lòng chọn loại thẻ để tiếp tục.
            </p>
        `;
    }
}

// Theo dõi khi khách thay đổi phương thức thanh toán
document.querySelectorAll('input[name="payment-method"]').forEach((radio) => {
    radio.addEventListener("change", updatePaymentMethodDetails);
});

const successOverlay = document.querySelector("#success-overlay");
const successDetails = document.querySelector("#success-details");

let pendingOrder = null;

let currentSubtotal = 0;
let currentShippingFee = 0;

// Tính phí vận chuyển và tổng thanh toán
function updateCheckoutSummary() {
    currentSubtotal = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    if (currentSubtotal >= 350000) {
        currentShippingFee = 0;
    } else if (currentSubtotal >= 200000) {
        currentShippingFee = 15000;
    } else {
        currentShippingFee = 25000;
    }

    checkoutSubtotal.textContent = formatMoney(currentSubtotal);

    checkoutShippingFee.textContent = currentShippingFee === 0
        ? "Miễn phí"
        : formatMoney(currentShippingFee);

    checkoutTotal.textContent = formatMoney(
        currentSubtotal + currentShippingFee
    );
}

// Bấm xác nhận đơn hàng trong giỏ hàng
document.querySelector("#checkout-button").addEventListener("click", () => {
    if (cart.length === 0) {
        alert("Giỏ hàng đang trống.");
        return;
    }

    checkoutItems.innerHTML = cart.map(item => `
        <p>
            ${escapeHTML(item.name)}
            × ${item.quantity}
            — ${formatMoney(item.price * item.quantity)}
        </p>
    `).join("");

    updateCheckoutSummary();

    closeCart();

    checkoutOverlay.classList.add("active");
    checkoutOverlay.setAttribute("aria-hidden", "false");

    const checkoutPanel = checkoutOverlay.querySelector(".checkout-panel");

    if (checkoutPanel) {
        checkoutPanel.scrollTop = 0;
    }

    checkoutOverlay.scrollTop = 0;
});


// Hiển thị màn hình thanh toán theo phương thức đã chọn
function openPaymentScreen(paymentMethod) {
    paymentOverlay.classList.add("active");
    paymentOverlay.setAttribute("aria-hidden", "false");

    const total = currentSubtotal + currentShippingFee;

    const paymentScreens = {
        bank: {
            title: "Thanh toán ngân hàng",
            description: "Thông tin đơn hàng và phương thức chuyển khoản",
            content: `
                <div class="payment-order-info">
                    <h3>Thông tin thanh toán</h3>

                    <div class="payment-info-row">
                        <span>Ngân hàng</span>
                        <strong>${escapeHTML(pendingOrder.bankName)}</strong>
                    </div>

                    <div class="payment-info-row">
                        <span>Đơn vị nhận</span>
                        <strong>Góc Quà Lưu Niệm</strong>
                    </div>

                    <div class="payment-info-row">
                        <span>Mã đơn hàng</span>
                        <strong>${escapeHTML(pendingOrder.id)}</strong>
                    </div>

                    <div class="payment-info-row payment-amount">
                        <span>Tổng thanh toán</span>
                        <strong>${formatMoney(total)}</strong>
                    </div>
                </div>

                <div class="payment-hint">
    Vui lòng kiểm tra thông tin đơn hàng và ngân hàng đã chọn.
</div>

                <p class="payment-description">
                 Vui lòng kiểm tra thông tin đơn hàng trước khi tiếp tục.
                </p>
            `
        },

        momo: {
    title: "Thanh toán qua MoMo",
    description: "Thanh toán nhanh chóng qua ví điện tử",
    content: `
        <div class="payment-order-info momo-payment">
            <h3>Ví điện tử MoMo</h3>

            <div class="payment-info-row">
                <span>Hình thức thanh toán</span>
                <strong>
                    ${
                        pendingOrder.momoMethod === "app"
                            ? "Mở ứng dụng MoMo"
                            : "Quét mã QR MoMo"
                    }
                </strong>
            </div>

            <div class="payment-info-row">
                <span>Đơn vị thanh toán</span>
                <strong>MoMo</strong>
            </div>

            <div class="payment-info-row">
                <span>Mã đơn hàng</span>
                <strong>${escapeHTML(pendingOrder.id)}</strong>
            </div>

            <div class="payment-info-row payment-amount">
                <span>Tổng thanh toán</span>
                <strong>${formatMoney(total)}</strong>
            </div>
        </div>

        <div class="payment-hint">
            ${
                pendingOrder.momoMethod === "app"
                    ? "Bạn đã chọn thanh toán qua ứng dụng MoMo."
                    : "Bạn đã chọn thanh toán bằng cách quét mã QR MoMo."
            }
            
        </div>

        <p class="payment-description">
    Vui lòng kiểm tra thông tin đơn hàng trước khi tiếp tục.
</p>
    `
},

        card: {
            title: "Thanh toán bằng thẻ",
            description: "Lựa chọn loại thẻ thanh toán",
            content: `
                <div class="payment-order-info">
                    <h3>Phương thức thẻ</h3>

                    <div class="payment-info-row">
                    <span>Loại thẻ đã chọn</span>
                    <strong>${escapeHTML(pendingOrder.cardType)}</strong>
                    </div>

                    <div class="payment-info-row">
                        <span>Mã đơn hàng</span>
                        <strong>${escapeHTML(pendingOrder.id)}</strong>
                    </div>

                    <div class="payment-info-row payment-amount">
                        <span>Tổng thanh toán</span>
                        <strong>${formatMoney(total)}</strong>
                    </div>
                </div>

                <div class="payment-hint">
    Vui lòng tiếp tục để hoàn tất thanh toán bằng phương thức đã chọn.
</div>

                <p class="payment-description">
    Vui lòng kiểm tra loại thẻ và thông tin đơn hàng trước khi tiếp tục.
</p>
            `
        }
    };

    const screen = paymentScreens[paymentMethod];

    if (!screen) return;

    paymentTitle.textContent = screen.title;
    paymentDescription.textContent = screen.description;
    paymentContent.innerHTML = screen.content;
}


// Đóng biểu mẫu nhận hàng
function closeCheckout() {
    checkoutOverlay.classList.remove("active");
    checkoutOverlay.setAttribute("aria-hidden", "true");
}

document.querySelector("#checkout-close").addEventListener("click", () => {
    closeCheckout();

    document.querySelector("#cart-overlay").classList.add("active");
    document.querySelector("#cart-overlay").setAttribute("aria-hidden", "false");
});

// Quay lại giỏ hàng
document.querySelector("#checkout-back").addEventListener("click", () => {
    closeCheckout();
    document.querySelector("#cart-overlay").classList.add("active");
    document.querySelector("#cart-overlay").setAttribute("aria-hidden", "false");
});




 // Đóng cửa sổ bằng phím ESC
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        closeDetail();
        closeCart();
        closeCheckout();

        paymentOverlay.classList.remove("active");
        paymentOverlay.setAttribute("aria-hidden", "true");

        successOverlay.classList.remove("active");
        successOverlay.setAttribute("aria-hidden", "true");
    }
});

// Xử lý nút gợi ý chọn quà
document.querySelectorAll(".gift-guide-btn").forEach((button) => {
    button.addEventListener("click", () => {
        const guide = button.dataset.guide;

        // Chọn hoặc bỏ chọn gợi ý
        activeGiftGuide =
            activeGiftGuide === guide ? "" : guide;

        // Bỏ trạng thái chọn của các nút khác
        document.querySelectorAll(".gift-guide-btn").forEach((item) => {
            item.classList.toggle(
                "active",
                item.dataset.guide === activeGiftGuide
            );
        });

        // Bỏ chọn danh mục sản phẩm
        activeCategory = "";

        document.querySelectorAll(".category-card").forEach((item) => {
            item.classList.remove("active");
        });

        // Cập nhật sản phẩm
        applyFilters();

        // Cuộn xuống khu vực sản phẩm
        document.querySelector("#san-pham").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });
});
// Xem tất cả sản phẩm và đặt lại bộ lọc
document.querySelector("#show-all-products").addEventListener("click", () => {

    // Xóa nội dung tìm kiếm
    searchKeyword = "";

searchInputs.forEach((input) => {
    input.value = "";
});



    // Bỏ gợi ý chọn quà
    activeGiftGuide = "";

    document.querySelectorAll(".gift-guide-btn").forEach((button) => {
        button.classList.remove("active");
    });

    // Bỏ danh mục đang chọn
    activeCategory = "";

    document.querySelectorAll(".category-card").forEach((card) => {
        card.classList.remove("active");
    });

    // Đặt lại bộ lọc giá và sắp xếp
priceFilter.value = "all";
sortProducts.value = "default";

    // Hiển thị lại toàn bộ sản phẩm
    applyFilters();

    // Cuộn đến danh sách sản phẩm
    document.querySelector("#san-pham").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
});
// Tải dữ liệu sản phẩm khi mở website
async function initializeWebsite() {
    try {
        products = await getProducts();

        renderProducts(products);
        updateCart();

    } catch (error) {
        productCount.textContent = "Lỗi tải dữ liệu";

        productGrid.innerHTML = `
            <p class="empty-state">
                Chưa tải được dữ liệu sản phẩm.
                Hãy kiểm tra file db.json và chạy website bằng Live Server.
            </p>
        `;

        console.error(error);
    }
}

initializeWebsite();



 // Xử lý xác nhận đặt hàng
checkoutForm.addEventListener("submit", (event) => {
    event.preventDefault();

    if (cart.length === 0) {
        alert("Giỏ hàng đang trống.");
        closeCheckout();
        return;
    }

    const customerName = document.querySelector("#customer-name").value.trim();
    const customerPhone = document.querySelector("#customer-phone").value.trim();
    const customerCity = document.querySelector("#customer-city").value.trim();
    const customerAddress = document.querySelector("#customer-address").value.trim();
    const customerNote = document.querySelector("#customer-note").value.trim();

    if (!customerName || !customerPhone || !customerCity || !customerAddress) {
        alert("Vui lòng điền đầy đủ thông tin nhận hàng.");
        return;
    }

    const selectedPayment = document.querySelector(
        'input[name="payment-method"]:checked'
    );

    if (!selectedPayment) {
        alert("Vui lòng chọn phương thức thanh toán.");
        return;
    }

    const paymentMethod = selectedPayment.value;

    
    // Lấy ngân hàng khách đã chọn
    let bankName = "";

    if (paymentMethod === "bank") {
        const selectedBank = paymentMethodContent.querySelector(
            ".bank-item.selected"
        );

        if (!selectedBank) {
            alert("Vui lòng chọn ngân hàng thanh toán.");
            return;
        }

        bankName = selectedBank.dataset.bank;
    }
    // Kiểm tra hình thức thanh toán MoMo
    let momoMethod = "";

    if (paymentMethod === "momo") {
        const selectedMomo = paymentMethodContent.querySelector(
            'input[name="momo-method"]:checked'
        );

        if (!selectedMomo) {
            alert("Vui lòng chọn hình thức thanh toán MoMo.");
            return;
        }

        momoMethod = selectedMomo.value;
    }
// Kiểm tra loại thẻ khách đã chọn
let cardType = "";

if (paymentMethod === "card") {
    const selectedCard = paymentMethodContent.querySelector(
        'input[name="card-type"]:checked'
    );

    if (!selectedCard) {
        alert("Vui lòng chọn loại thẻ thanh toán.");
        return;
    }

    cardType = selectedCard.value;
}
    // Lưu thông tin đơn hàng tạm thời
    pendingOrder = {
        id: "GQ" + Date.now().toString().slice(-8),
        customerName,
        customerPhone,
        customerCity,
        customerAddress,
        customerNote,
        paymentMethod,
        bankName,
        momoMethod,
        cardType,
        subtotal: currentSubtotal,
        shippingFee: currentShippingFee,
        total: currentSubtotal + currentShippingFee
    };

    // Nếu chọn COD thì hoàn tất ngay
    if (paymentMethod === "cod") {
        completeOrder();
        return;
    }

    // Nếu chọn thanh toán trực tuyến thì mở màn hình riêng
    closeCheckout();
    openPaymentScreen(paymentMethod);
});

// Hoàn tất đơn hàng

function completeOrder() {
    if (!pendingOrder) return;

    const order = pendingOrder;

    const paymentNames = {
        cod: "Thanh toán khi nhận hàng (COD)",
        bank: "Chuyển khoản ngân hàng",
        momo: "Ví điện tử MoMo",
        card: `Thẻ ${order.cardType}`
    };

    successDetails.innerHTML = `
        <p><strong>Mã đơn hàng:</strong> ${escapeHTML(order.id)}</p>
        <p><strong>Người nhận:</strong> ${escapeHTML(order.customerName)}</p>
        <p><strong>Số điện thoại:</strong> ${escapeHTML(order.customerPhone)}</p>
        <p><strong>Địa chỉ:</strong> ${escapeHTML(order.customerAddress)}, ${escapeHTML(order.customerCity)}</p>
        <p><strong>Tạm tính:</strong> ${formatMoney(order.subtotal)}</p>
        <p><strong>Phí vận chuyển:</strong> ${order.shippingFee === 0 ? "Miễn phí" : formatMoney(order.shippingFee)}</p>
        <p><strong>Tổng thanh toán:</strong> ${formatMoney(order.total)}</p>
        <p><strong>Phương thức:</strong> ${paymentNames[order.paymentMethod]}</p>
        ${order.paymentMethod === "bank" ? `
            <p><strong>Ngân hàng:</strong> ${escapeHTML(order.bankName)}</p>
        ` : ""}
    `;

    paymentOverlay.classList.remove("active");
    paymentOverlay.setAttribute("aria-hidden", "true");

    checkoutOverlay.classList.remove("active");
    checkoutOverlay.setAttribute("aria-hidden", "true");

    successOverlay.classList.add("active");
    successOverlay.setAttribute("aria-hidden", "false");

    // Xóa giỏ hàng sau khi hoàn tất
    cart = [];
    updateCart();

    pendingOrder = null;
    checkoutForm.reset();
}

// Xác nhận thanh toán mô phỏng
paymentConfirm.addEventListener("click", () => {
    completeOrder();
});

// Quay lại thông tin nhận hàng
document.querySelector("#payment-back").addEventListener("click", () => {
    paymentOverlay.classList.remove("active");
    paymentOverlay.setAttribute("aria-hidden", "true");

    checkoutOverlay.classList.add("active");
    checkoutOverlay.setAttribute("aria-hidden", "false");
});

// Đóng màn hình thanh toán
document.querySelector("#payment-close").addEventListener("click", () => {
    paymentOverlay.classList.remove("active");
    paymentOverlay.setAttribute("aria-hidden", "true");

    checkoutOverlay.classList.add("active");
    checkoutOverlay.setAttribute("aria-hidden", "false");
});

// Đóng màn hình đặt hàng thành công
document.querySelector("#success-close").addEventListener("click", () => {
    successOverlay.classList.remove("active");
    successOverlay.setAttribute("aria-hidden", "true");
});// Đóng/mở menu danh mục khi bấm
const navDropdown = document.querySelector(".nav-dropdown");
const navDropdownToggle = document.querySelector(".nav-dropdown-toggle");

navDropdownToggle.addEventListener("click", () => {
    const isOpen = navDropdown.classList.toggle("open");

    navDropdownToggle.setAttribute(
        "aria-expanded",
        String(isOpen)
    );
});

// Đóng menu sau khi chọn gợi ý
document.querySelectorAll(".nav-dropdown-menu .gift-guide-btn")
    .forEach((button) => {
        button.addEventListener("click", () => {
            navDropdown.classList.remove("open");
            navDropdownToggle.setAttribute("aria-expanded", "false");
        });
    });

// MO / DONG CUA SO GUI LOI NHAN
const contactModal = document.querySelector("#contact-modal");
const openContactModal = document.querySelector("#open-contact-modal");
const closeContactModal = document.querySelector("#close-contact-modal");
const closeContactOverlay = document.querySelector("#close-contact-overlay");

function showContactModal() {
    contactModal.classList.add("show");
    contactModal.setAttribute("aria-hidden", "false");
}

function hideContactModal() {
    contactModal.classList.remove("show");
    contactModal.setAttribute("aria-hidden", "true");
}

openContactModal.addEventListener("click", showContactModal);
closeContactModal.addEventListener("click", hideContactModal);
closeContactOverlay.addEventListener("click", hideContactModal);

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        hideContactModal();
    }
});


