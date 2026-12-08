// ======================================
// GEOWi'S OUTLOOK
// STOREFRONT JAVASCRIPT
// ORIGINAL SPCK CODE + CATEGORY FILTERS + SEASONAL SALES
// ======================================

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

let allProducts = [];
let allCategories = [];
let allFlashSales = [];
let allSeasonalSales = [];
let activeCategory = "all";

let cart = JSON.parse(
    localStorage.getItem("geowis_cart") || "[]"
);

// ======================================
// GENERAL FUNCTIONS
// ======================================

function $(id) {
    return document.getElementById(id);
}

function formatPrice(price) {
    return "₦" + Number(price || 0).toLocaleString("en-NG");
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[c]);
}

function showNotification(message) {
    const box = $("notification");

    if (!box) return;

    box.textContent = message;
    box.hidden = false;

    setTimeout(() => {
        box.hidden = true;
    }, 2500);
}

function getProductImage(product) {
    if (product.image_url) {
        return product.image_url;
    }

    return "https://placehold.co/600x600/f5f2ed/777?text=GEOWi";
}

function getStock(product) {
    return Number(product.stock || 0);
}

// ======================================
// PRODUCT CARD STYLING
// ======================================

const productStyles = document.createElement("style");

productStyles.textContent = `
.product-card {
    background: #fff;
    border: 1px solid #eeeeee;
    border-radius: 7px;
    overflow: hidden;
    min-width: 0;
    transition: .25s;
}

.product-card:hover {
    transform: translateY(-4px);
    box-shadow: 0 5px 20px rgba(0,0,0,.08);
}

.product-image {
    width: 100%;
    aspect-ratio: 1 / 1;
    background: #f7f7f7;
    overflow: hidden;
}

.product-image img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}

.product-info {
    padding: 13px;
}

.product-info h3 {
    font-size: 14px;
    margin-bottom: 10px;
    color: #000;
    line-height: 1.4;
}

.product-price {
    font-size: 16px;
    font-weight: bold;
    color: #ff0000;
    margin-bottom: 9px;
}

.product-old-price {
    font-size: 12px;
    color: #888;
    text-decoration: line-through;
    margin-left: 5px;
    font-weight: normal;
}

.product-stock {
    font-size: 11px;
    color: #777;
    margin-bottom: 12px;
}

.add-cart-btn {
    width: 100%;
    padding: 12px 8px;
    background: #000;
    color: #fff;
    border: none;
    border-radius: 3px;
    font-size: 11px;
    font-weight: bold;
    cursor: pointer;
}

.add-cart-btn:hover {
    background: #ff0000;
}

.add-cart-btn:disabled {
    background: #999;
    cursor: not-allowed;
}

.sale-label {
    display: inline-block;
    background: #ff0000;
    color: #fff;
    padding: 5px 8px;
    font-size: 10px;
    font-weight: bold;
    margin-bottom: 8px;
}

/* Seasonal sales styling */

.seasonal-sale-name {
    font-size: 17px;
    font-weight: 900;
    color: #000;
    margin-bottom: 10px;
    line-height: 1.4;
}

.seasonal-sale-card {
    border: 1px solid #eeeeee;
    border-radius: 7px;
    overflow: hidden;
    background: #fff;
}

.seasonal-sale-card .product-info {
    padding: 15px;
}
`;

document.head.appendChild(productStyles);

// ======================================
// LOAD CATEGORIES
// ======================================

async function loadCategories() {
    const { data, error } = await db
        .from("categories")
        .select("id,name");

    if (error) {
        console.error("Category loading error:", error.message);
        return;
    }

    allCategories = data || [];
}

// ======================================
// GET CATEGORY NAME
// ======================================

function getCategoryName(product) {
    const category = allCategories.find(
        item => String(item.id) === String(product.category_id)
    );

    return category ? category.name : "";
}

// ======================================
// LOAD PRODUCTS
// ======================================

async function loadProducts() {
    const grid = $("productGrid");

    if (grid) {
        grid.innerHTML = `
            <p class="loading-message">Loading products...</p>
        `;
    }

    const { data, error } = await db
        .from("products")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Product loading error:", error.message);

        if (grid) {
            grid.innerHTML = `
                <p class="loading-message">
                    Unable to load products. Please refresh the page.
                </p>
            `;
        }

        return;
    }

    allProducts = data || [];

    displayProducts(allProducts);
}

// ======================================
// DISPLAY PRODUCTS
// ======================================

function displayProducts(products) {
    const grid = $("productGrid");
    const empty = $("noProducts");

    if (!grid) return;

    grid.innerHTML = "";

    if (!products.length) {
        if (empty) {
            empty.hidden = false;
            empty.textContent =
                "No products available in this collection yet.";
        }

        return;
    }

    if (empty) empty.hidden = true;

    products.forEach(product => {
        const stock = getStock(product);

        const card = document.createElement("div");
        card.className = "product-card";

        const oldPrice = Number(product.compare_at_price || 0);

        card.innerHTML = `
            <div class="product-image">
                <img
                    src="${escapeHTML(getProductImage(product))}"
                    alt="${escapeHTML(product.name)}"
                    loading="lazy"
                >
            </div>

            <div class="product-info">

                ${oldPrice > Number(product.price) ? `
                    <span class="sale-label">SPECIAL PRICE</span>
                ` : ""}

                <h3>${escapeHTML(product.name)}</h3>

                <div class="product-price">
                    ${formatPrice(product.price)}

                    ${oldPrice > Number(product.price) ? `
                        <span class="product-old-price">
                            ${formatPrice(oldPrice)}
                        </span>
                    ` : ""}
                </div>

                <p class="product-stock">
                    ${stock > 0 ? "In Stock" : "Out of Stock"}
                </p>

                <button
                    class="add-cart-btn"
                    ${stock <= 0 ? "disabled" : ""}
                >
                    ${stock > 0 ? "ADD TO CART" : "OUT OF STOCK"}
                </button>

            </div>
        `;

        card.querySelector("img").onerror = function() {
            this.src =
                "https://placehold.co/600x600/f5f2ed/777?text=GEOWi";
        };

        card.querySelector("button").onclick = () => {
            addToCart(product);
        };

        grid.appendChild(card);
    });
}

// ======================================
// CATEGORY FILTERING
// ======================================

function filterCategory(category) {
    activeCategory = String(category || "all").trim().toLowerCase();

    document.querySelectorAll("[data-category]").forEach(button => {
        button.classList.toggle(
            "active",
            String(button.dataset.category || "").trim().toLowerCase()
                === activeCategory
        );
    });

    if (activeCategory === "all") {
        displayProducts(allProducts);
        return;
    }

    const filtered = allProducts.filter(product =>
        getCategoryName(product).trim().toLowerCase() === activeCategory
    );

    displayProducts(filtered);
}

// Existing category buttons

const categoryList = $("categoryList");

if (categoryList) {
    categoryList.addEventListener("click", event => {
        const button = event.target.closest("[data-category]");

        if (!button) return;

        filterCategory(button.dataset.category);

        $("products")?.scrollIntoView({
            behavior: "smooth"
        });
    });
}

document.querySelectorAll(
    '[data-category]:not(#categoryList)'
).forEach(button => {
    button.addEventListener("click", event => {
        event.preventDefault();

        filterCategory(button.dataset.category);

        $("products")?.scrollIntoView({
            behavior: "smooth"
        });
    });
});

// ======================================
// CATEGORY IMAGE CARD FILTERS
// ======================================

document.addEventListener("click", event => {
    const card = event.target.closest(
        ".category-card, .category-item, .category-box, .category-link"
    );

    if (!card) return;

    let category =
        card.dataset.category ||
        card.getAttribute("aria-label") ||
        card.getAttribute("title");

    if (!category) {
        const heading = card.querySelector("h2, h3, h4, p, span");

        category = heading
            ? heading.textContent
            : card.textContent;
    }

    category = String(category || "")
        .replace("→", "")
        .trim();

    if (!category) return;

    const matchingCategory = allCategories.find(item =>
        String(item.name).trim().toLowerCase() === category.toLowerCase()
    );

    if (!matchingCategory) return;

    event.preventDefault();

    filterCategory(matchingCategory.name);

    $("products")?.scrollIntoView({
        behavior: "smooth"
    });
});

// ======================================
// SEARCH
// ======================================

function searchProducts() {
    const input = $("searchInput");

    if (!input) return;

    const search = input.value.trim().toLowerCase();

    const filtered = allProducts.filter(product => {
        const name = (product.name || "").toLowerCase();
        const description = (product.description || "").toLowerCase();
        const category = getCategoryName(product).toLowerCase();

        const matchesSearch =
            name.includes(search) ||
            description.includes(search) ||
            category.includes(search);

        const matchesCategory =
            activeCategory === "all" ||
            category === activeCategory;

        return matchesSearch && matchesCategory;
    });

    displayProducts(filtered);
}

if ($("searchButton")) {
    $("searchButton").onclick = searchProducts;
}

if ($("searchInput")) {
    $("searchInput").addEventListener("input", searchProducts);
}

// ======================================
// SORT PRODUCTS
// ======================================

if ($("sortProducts")) {
    $("sortProducts").addEventListener("change", event => {
        let products = [...allProducts];

        if (activeCategory !== "all") {
            products = products.filter(product =>
                getCategoryName(product).toLowerCase() === activeCategory
            );
        }

        const sort = event.target.value;

        if (sort === "low") {
            products.sort((a, b) =>
                Number(a.price) - Number(b.price)
            );
        }

        if (sort === "high") {
            products.sort((a, b) =>
                Number(b.price) - Number(a.price)
            );
        }

        if (sort === "newest") {
            products.sort((a, b) =>
                new Date(b.created_at) - new Date(a.created_at)
            );
        }

        displayProducts(products);
    });
}

// ======================================
// CART
// ======================================

function saveCart() {
    localStorage.setItem(
        "geowis_cart",
        JSON.stringify(cart)
    );

    updateCartDisplay();
}

function addToCart(product) {
    const stock = getStock(product);

    if (stock <= 0) {
        showNotification("This product is out of stock.");
        return;
    }

    const existing = cart.find(
        item => String(item.id) === String(product.id)
    );

    if (existing) {
        if (existing.quantity >= stock) {
            showNotification("Available stock limit reached.");
            return;
        }

        existing.quantity++;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: Number(product.price),
            image: getProductImage(product),
            quantity: 1
        });
    }

    saveCart();

    showNotification("Product added to cart.");
}

// ======================================
// UPDATE CART DISPLAY
// ======================================

function updateCartDisplay() {
    const count = $("cartCount");

    const quantity = cart.reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0
    );

    if (count) {
        count.textContent = quantity;
    }

    const container = $("cartItems");
    const subtotalElement = $("cartSubtotal");
    const checkout = $("checkoutButton");

    const subtotal = cart.reduce(
        (sum, item) =>
            sum + Number(item.price) * Number(item.quantity),
        0
    );

    if (subtotalElement) {
        subtotalElement.textContent = formatPrice(subtotal);
    }

    if (checkout) {
        checkout.disabled = cart.length === 0;
    }

    if (!container) return;

    container.innerHTML = "";

    if (!cart.length) {
        container.innerHTML = `
            <p style="text-align:center;padding:35px 10px;color:#777;">
                Your cart is empty.
            </p>
        `;

        return;
    }

    cart.forEach((item, index) => {
        const row = document.createElement("div");

        row.className = "cart-item";

        row.innerHTML = `
            <img
                src="${escapeHTML(item.image)}"
                alt="${escapeHTML(item.name)}"
                style="width:75px;height:85px;object-fit:cover;"
            >

            <div>
                <h4>${escapeHTML(item.name)}</h4>

                <p>${formatPrice(item.price)}</p>

                <button data-action="minus">-</button>

                <span>${item.quantity}</span>

                <button data-action="plus">+</button>

                <button data-action="remove">Remove</button>
            </div>
        `;

        row.querySelector('[data-action="minus"]').onclick = () => {
            changeQuantity(index, -1);
        };

        row.querySelector('[data-action="plus"]').onclick = () => {
            changeQuantity(index, 1);
        };

        row.querySelector('[data-action="remove"]').onclick = () => {
            cart.splice(index, 1);
            saveCart();
        };

        container.appendChild(row);
    });
}

// ======================================
// CHANGE CART QUANTITY
// ======================================

function changeQuantity(index, amount) {
    if (!cart[index]) return;

    const product = allProducts.find(
        item => String(item.id) === String(cart[index].id)
    );

    const newQuantity = Number(cart[index].quantity) + amount;

    if (newQuantity <= 0) {
        cart.splice(index, 1);
    } else if (product && newQuantity > getStock(product)) {
        showNotification("Not enough stock available.");
        return;
    } else {
        cart[index].quantity = newQuantity;
    }

    saveCart();
}

// ======================================
// OPTIONAL CART OVERLAY
// ======================================

const cartOverlay = $("cartOverlay");

if ($("openCart") && cartOverlay) {
    $("openCart").onclick = () => {
        cartOverlay.hidden = false;
        updateCartDisplay();
    };
}

if ($("closeCart") && cartOverlay) {
    $("closeCart").onclick = () => {
        cartOverlay.hidden = true;
    };
}

if (cartOverlay) {
    cartOverlay.addEventListener("click", event => {
        if (event.target === cartOverlay) {
            cartOverlay.hidden = true;
        }
    });
}

if ($("checkoutButton")) {
    $("checkoutButton").onclick = () => {
        if (cart.length) {
            location.href = "checkout.html";
        }
    };
}

// ======================================
// FLASH SALES
// ORIGINAL DATABASE LOGIC PRESERVED
// ======================================

async function loadFlashSales() {
    const container = $("flashSaleProducts");

    if (!container) return;

    container.innerHTML = `
        <p class="loading-message">Loading available offers...</p>
    `;

    const { data: sales, error } = await db
        .from("flash_sales")
        .select("*")
        .eq("is_active", true);

    if (error) {
        console.error("Flash sales error:", error.message);

        container.innerHTML = `
            <p class="loading-message">
                Flash sales are currently unavailable.
            </p>
        `;

        return;
    }

    const now = new Date();

    allFlashSales = (sales || []).filter(sale => {
        const starts = sale.start_date
            ? new Date(sale.start_date)
            : null;

        const ends = sale.end_date
            ? new Date(sale.end_date)
            : null;

        const availableQuantity =
            Number(sale.sales_quantity || 0) -
            Number(sale.quantity_sold || 0);

        return (
            (!starts || starts <= now) &&
            (!ends || ends > now) &&
            availableQuantity > 0
        );
    });

    if (!allFlashSales.length) {
        container.innerHTML = `
            <p class="loading-message">
                No flash sales available right now. Please check back soon.
            </p>
        `;

        return;
    }

    const productIds = allFlashSales.map(sale => sale.product_id);

    const flashProducts = allProducts.filter(product =>
        productIds.some(id => String(id) === String(product.id))
    );

    container.innerHTML = "";

    flashProducts.forEach(product => {
        const sale = allFlashSales.find(
            item => String(item.product_id) === String(product.id)
        );

        if (!sale) return;

        const card = document.createElement("div");

        card.className = "product-card";

        card.innerHTML = `
            <div class="product-image">
                <img
                    src="${escapeHTML(getProductImage(product))}"
                    alt="${escapeHTML(product.name)}"
                    loading="lazy"
                >
            </div>

            <div class="product-info">

                <span class="sale-label">FLASH SALE</span>

                <h3>${escapeHTML(product.name)}</h3>

                <div class="product-price">
                    ${formatPrice(sale.sales_price)}

                    <span class="product-old-price">
                        ${formatPrice(sale.original_price)}
                    </span>
                </div>

                <p class="product-stock">
                    Limited quantity available
                </p>

                <button class="add-cart-btn">
                    ADD TO CART
                </button>

            </div>
        `;

        card.querySelector("img").onerror = function() {
            this.src =
                "https://placehold.co/600x600/f5f2ed/777?text=GEOWi";
        };

        card.querySelector("button").onclick = () => {
            const flashProduct = {
                ...product,
                price: Number(sale.sales_price)
            };

            addToCart(flashProduct);
        };

        container.appendChild(card);
    });

    if (!container.children.length) {
        container.innerHTML = `
            <p class="loading-message">
                No products available in this flash sale.
            </p>
        `;
    }
}

// ======================================
// SEASONAL SALES
// LOAD FROM EXISTING PRODUCTS TABLE
// ======================================

function getSeasonalContainer() {
    return (
        $("seasonalSalesProducts") ||
        $("seasonalSaleProducts") ||
        $("seasonalSalesGrid") ||
        $("seasonalProducts") ||
        $("seasonalSales")
    );
}

async function loadSeasonalSales() {
    const container = getSeasonalContainer();

    if (!container) {
        console.warn("Seasonal Sales container was not found in index.html.");
        return;
    }

    container.innerHTML = `
        <p class="loading-message">Loading seasonal sales...</p>
    `;

    const { data, error } = await db
        .from("products")
        .select("*")
        .eq("is_active", true)
        .eq("seasonal_is_active", true);

    if (error) {
        console.error("Seasonal sales loading error:", error.message);

        container.innerHTML = `
            <p class="loading-message">
                Unable to load seasonal sales.
            </p>
        `;

        return;
    }

    const now = new Date();

    allSeasonalSales = (data || []).filter(product => {
        const starts = product.seasonal_start_date
            ? new Date(product.seasonal_start_date)
            : null;

        const ends = product.seasonal_end_date
            ? new Date(product.seasonal_end_date)
            : null;

        const totalQuantity =
            Number(product.seasonal_sale_quantity || 0);

        const quantitySold =
            Number(product.seasonal_quantity_sold || 0);

        const remaining = totalQuantity - quantitySold;

        return (
            Number(product.seasonal_sale_price) > 0 &&
            (!starts || starts <= now) &&
            (!ends || ends > now) &&
            remaining > 0
        );
    });

    container.innerHTML = "";

    if (!allSeasonalSales.length) {
        container.innerHTML = `
            <p class="loading-message">
                No seasonal sales available right now.
            </p>
        `;

        return;
    }

    allSeasonalSales.forEach(product => {
        const card = document.createElement("div");

        card.className = "product-card seasonal-sale-card";

        const saleName =
            product.seasonal_sale_name || "SEASONAL SALE";

        const salePrice =
            Number(product.seasonal_sale_price || 0);

        card.innerHTML = `
            <div class="product-image">
                <img
                    src="${escapeHTML(getProductImage(product))}"
                    alt="${escapeHTML(product.name)}"
                    loading="lazy"
                >
            </div>

            <div class="product-info">

                <span class="sale-label">SEASONAL SALE</span>

                <h3 class="seasonal-sale-name">
                    ${escapeHTML(saleName)}
                </h3>

                <h4>
                    ${escapeHTML(product.name)}
                </h4>

                <div class="product-price">
                    ${formatPrice(salePrice)}

                    <span class="product-old-price">
                        ${formatPrice(product.price)}
                    </span>
                </div>

                <p class="product-stock">
                    Limited quantity available
                </p>

                <button class="add-cart-btn">
                    ADD TO CART
                </button>

            </div>
        `;

        card.querySelector("img").onerror = function() {
            this.src =
                "https://placehold.co/600x600/f5f2ed/777?text=GEOWi";
        };

        card.querySelector("button").onclick = () => {
            const seasonalProduct = {
                ...product,
                price: salePrice
            };

            addToCart(seasonalProduct);
        };

        container.appendChild(card);
    });
}

// ======================================
// NAVIGATION
// ======================================

document.querySelectorAll(
    '.main-navigation a[href^="#"]'
).forEach(link => {
    link.addEventListener("click", event => {
        const target = document.querySelector(
            link.getAttribute("href")
        );

        if (!target) return;

        event.preventDefault();

        target.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });
});

// ======================================
// FOOTER YEAR
// ======================================

if ($("currentYear")) {
    $("currentYear").textContent = new Date().getFullYear();
}

// ======================================
// START STORE
// ======================================

async function initializeStore() {
    try {
        await loadCategories();

        await loadProducts();

        await loadFlashSales();

        await loadSeasonalSales();

        updateCartDisplay();

        console.log("GEOWi'S OUTLOOK store loaded successfully.");

    } catch (error) {
        console.error("Store initialization error:", error);
    }
}

initializeStore();
