// ==========================================
// GEOWi'S OUTLOOK
// STOREFRONT APP.JS
// ==========================================

const db = window.supabase.createClient(
SUPABASE_URL,
SUPABASE_PUBLISHABLE_KEY
);

const CART_KEY = "geowis_cart";

let allProducts = [];
let allCategories = [];
let allFlashSales = [];
let allSeasonalSales = [];

let activeCategory = null;
let searchTerm = "";

let toastTimer;

// ==========================================
// ELEMENTS
// ==========================================

const productGrid = document.getElementById("productGrid");
const flashSaleProducts = document.getElementById("flashSaleProducts");
const seasonalSaleProducts = document.getElementById("seasonalSaleProducts");
const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");

// ==========================================
// HELPERS
// ==========================================

function formatPrice(amount) {
return "₦" + Number(amount || 0).toLocaleString("en-NG");
}

function getCart() {
try {
return JSON.parse(localStorage.getItem(CART_KEY)) || [];
} catch {
return [];
}
}

function saveCart(cart) {
localStorage.setItem(CART_KEY, JSON.stringify(cart));
updateCartCount();
}

function updateCartCount() {
const cart = getCart();

const count = cart.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
);

const element = document.getElementById("cartCount");

if (element) {
    element.textContent = count;
}

}

// ==========================================
// ADDED TO CART NOTIFICATION
// ==========================================

function showToast(message) {
let toast = document.getElementById("geowisToast");

if (!toast) {
    toast = document.createElement("div");
    toast.id = "geowisToast";
    document.body.appendChild(toast);
}

toast.textContent = message;
toast.classList.remove("show");

void toast.offsetWidth;

toast.classList.add("show");

clearTimeout(toastTimer);

toastTimer = setTimeout(() => {
    toast.classList.remove("show");
}, 2000);

}

// ==========================================
// PRODUCT HELPERS
// ==========================================

function getProductImage(product) {
return product.image_url ||
product.image ||
"https://placehold.co/500x500?text=GEOWi%27S+OUTLOOK";
}

// Read the available stock quantity.
// Supports both stock and stock_quantity.

function getProductStock(product) {

const stock = Number(product.stock);
const stockQuantity = Number(product.stock_quantity);

const validStock =
    product.stock !== null &&
    product.stock !== undefined &&
    Number.isFinite(stock) &&
    stock >= 0;

const validStockQuantity =
    product.stock_quantity !== null &&
    product.stock_quantity !== undefined &&
    Number.isFinite(stockQuantity) &&
    stockQuantity >= 0;

if (validStock && stock > 0) {
    return stock;
}

if (validStockQuantity && stockQuantity > 0) {
    return stockQuantity;
}

if (validStock) {
    return stock;
}

if (validStockQuantity) {
    return stockQuantity;
}

console.error("Product has no valid stock quantity:", product);

return 0;

}

function getCategoryName(product) {

if (product.category && typeof product.category === "string") {
    return product.category;
}

if (product.category && product.category.name) {
    return product.category.name;
}

const category = allCategories.find(
    item => String(item.id) === String(product.category_id)
);

return category ? category.name : "Others";

}

// FIXED ESCAPE HTML FUNCTION

function escapeHTML(value) {
return String(value ?? "").replace(/[&<>"']/g, character => ({
"&": "&",
"<": "<",
">": ">",
'"': """,
"'": "'"
})[character]);
}

// ==========================================
// LOAD CATEGORIES
// ==========================================

async function loadCategories() {

const { data, error } = await db
    .from("categories")
    .select("id,name");

if (error) {
    console.error("Categories error:", error);
    return;
}

allCategories = data || [];

}

// ==========================================
// LOAD PRODUCTS
// ==========================================

async function loadProducts() {

if (!productGrid) return;

productGrid.innerHTML =
    '<p class="loading-message">Loading products...</p>';

const { data, error } = await db
    .from("products")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

if (error) {

    console.error("Products error:", error);

    productGrid.innerHTML =
        '<p class="empty-message">Unable to load products. Please try again.</p>';

    return;
}

allProducts = data || [];

console.log("Products and stock quantities:", allProducts);

displayProducts();
displayFlashSales();
displaySeasonalSales();

}

// ==========================================
// PRODUCT CARD
// ==========================================

function createProductCard(product, sale = null) {

const card = document.createElement("div");

card.className = "product-card";

const image = getProductImage(product);

const price = sale
    ? Number(sale.sale_price)
    : Number(product.price);

const oldPrice = sale
    ? Number(sale.original_price)
    : Number(product.compare_at_price || 0);

const stock = getProductStock(product);

const available = stock > 0;

card.innerHTML = `

    ${sale ? '<div class="flash-label">FLASH SALE</div>' : ""}

    <img
        src="${escapeHTML(image)}"
        alt="${escapeHTML(product.name)}"
        class="product-image"
    >

    <div class="product-card-content">

        <h3>${escapeHTML(product.name)}</h3>

        <div class="product-price">

            <span class="${sale ? "sale-price" : ""}">
                ${formatPrice(price)}
            </span>

            ${
                oldPrice > price
                ? `<span class="product-old-price">
                    ${formatPrice(oldPrice)}
                   </span>`
                : ""
            }

        </div>

        <p class="product-stock">
            ${
                available
                ? `${stock} available`
                : "Out of stock"
            }
        </p>

        ${
            sale
            ? `<p class="flash-countdown"
                data-countdown="${escapeHTML(sale.end_at)}">
                Calculating time...
               </p>`
            : ""
        }

        <button
            class="add-cart-button"
            type="button"
            ${!available ? "disabled" : ""}
        >
            ${available ? "ADD TO CART" : "OUT OF STOCK"}
        </button>

    </div>
`;

card.querySelector(".product-image").addEventListener(
    "click",
    () => openProduct(product.id)
);

card.querySelector("h3").addEventListener(
    "click",
    () => openProduct(product.id)
);

const button = card.querySelector(".add-cart-button");

if (button && available) {
    button.addEventListener("click", () => {
        addToCart(product, price);
    });
}

return card;

}

// ==========================================
// OPEN PRODUCT
// ==========================================

function openProduct(productId) {

window.location.href =
    `product.html?id=${encodeURIComponent(productId)}`;

}

// ==========================================
// DISPLAY PRODUCTS
// ==========================================

function displayProducts() {

if (!productGrid) return;

productGrid.innerHTML = "";

let filteredProducts = [...allProducts];

if (activeCategory) {

    filteredProducts = filteredProducts.filter(product => {

        const productCategory =
            getCategoryName(product).trim().toLowerCase();

        return productCategory ===
            activeCategory.trim().toLowerCase();

    });

}

if (searchTerm) {

    filteredProducts = filteredProducts.filter(product => {

        const name =
            String(product.name || "").toLowerCase();

        const description =
            String(product.description || "").toLowerCase();

        const category =
            getCategoryName(product).toLowerCase();

        return (
            name.includes(searchTerm) ||
            description.includes(searchTerm) ||
            category.includes(searchTerm)
        );

    });

}

if (filteredProducts.length === 0) {

    productGrid.innerHTML =
        '<p class="empty-message">No products found in this category.</p>';

    return;
}

filteredProducts.forEach(product => {

    productGrid.appendChild(
        createProductCard(product)
    );

});

}

// ==========================================
// CATEGORY FILTER
// ==========================================

function updateCategoryAppearance() {

document.querySelectorAll(
    ".filter-buttons button[data-category]"
).forEach(button => {

    const category = button.dataset.category;

    const isActive = activeCategory
        ? category.toLowerCase() === activeCategory.toLowerCase()
        : category.toLowerCase() === "all";

    button.classList.toggle("active", isActive);

});

document.querySelectorAll(
    ".category-card[data-category]"
).forEach(card => {

    const category = card.dataset.category;

    card.classList.toggle(
        "active",
        Boolean(
            activeCategory &&
            category.toLowerCase() === activeCategory.toLowerCase()
        )
    );

});

}

function selectCategory(category) {

if (!category || category.toLowerCase() === "all") {
    activeCategory = null;
} else {
    activeCategory = category.trim();
}

searchTerm = "";

if (searchInput) {
    searchInput.value = "";
}

hideSearchSuggestions();

updateCategoryAppearance();

displayProducts();

document.getElementById("shop")?.scrollIntoView({
    behavior: "smooth"
});

}

function setupCategories() {

document.querySelectorAll(
    ".category-card[data-category]"
).forEach(card => {

    card.addEventListener("click", () => {
        selectCategory(card.dataset.category);
    });

});

document.querySelectorAll(
    ".filter-buttons button[data-category]"
).forEach(button => {

    button.addEventListener("click", () => {
        selectCategory(button.dataset.category);
    });

});

}

// ==========================================
// ADD TO CART
// ==========================================

function addToCart(product, price = product.price) {

const cart = getCart();

const stock = getProductStock(product);

const existingItem = cart.find(
    item => String(item.id) === String(product.id)
);

if (existingItem) {

    if (Number(existingItem.quantity) >= stock) {
        showToast("You have reached the available stock quantity.");
        return;
    }

    existingItem.quantity =
        Number(existingItem.quantity) + 1;

    existingItem.price = Number(price);
    existingItem.stock = stock;

} else {

    if (stock <= 0) {
        showToast("This product is currently out of stock.");
        return;
    }

    cart.push({

        id: product.id,
        name: product.name,
        price: Number(price),
        image: getProductImage(product),
        quantity: 1,
        stock: stock

    });

}

saveCart(cart);

showToast(`${product.name} added to cart.`);

}

// ==========================================
// SEARCH SUGGESTION STYLES
// ==========================================

function setupSearchStyles() {

const style = document.createElement("style");

style.textContent = `

    .search-area {
        position: relative;
    }

    .search-suggestions {
        position: absolute;
        top: calc(100% + 5px);
        left: 0;
        right: 0;
        background: #151515;
        color: white;
        z-index: 10000;
        max-height: 350px;
        overflow-y: auto;
        box-shadow: 0 5px 18px rgba(0,0,0,.2);
    }

    .search-suggestion {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px;
        cursor: pointer;
        border-bottom: 1px solid #333;
    }

    .search-suggestion:hover {
        background: #252525;
    }

    .search-suggestion img {
        width: 55px;
        height: 55px;
        object-fit: cover;
    }

    .search-suggestion-info {
        display: flex;
        flex-direction: column;
        gap: 5px;
    }

    .search-suggestion-info strong {
        font-size: 13px;
    }

    .search-suggestion-info span {
        color: red;
        font-weight: bold;
        font-size: 13px;
    }

    .add-cart-button:disabled {
        background: #777;
        cursor: not-allowed;
    }

    .category-card.active {
        border: 2px solid red;
    }

    .product-image,
    .product-card h3 {
        cursor: pointer;
    }

    .product-old-price {
        text-decoration: line-through !important;
        color: #999 !important;
        font-size: 13px !important;
        font-weight: normal;
        margin-left: 7px;
    }

    .sale-price {
        color: red !important;
        font-weight: bold;
    }

    .seasonal-label {
        background: red;
        color: white;
        padding: 7px 10px;
        font-size: 11px;
        font-weight: bold;
        text-align: center;
    }

    .seasonal-sale-name {
        color: red;
        font-size: 12px;
        font-weight: bold;
        margin-bottom: 7px;
    }

    .seasonal-description {
        color: #bbb;
        font-size: 12px;
        line-height: 1.5;
        margin-bottom: 8px;
    }

    .seasonal-quantity {
        color: #ccc;
        font-size: 11px;
        margin-top: 7px;
    }

    .seasonal-countdown,
    .flash-countdown {
        color: red;
        font-size: 12px;
        font-weight: bold;
        margin-top: 8px;
    }

    #geowisToast {
        position: fixed;
        bottom: 25px;
        left: 50%;
        transform: translate(-50%, 20px);
        background: #222;
        color: #fff;
        border-left: 4px solid red;
        padding: 12px 20px;
        border-radius: 6px;
        font-size: 13px;
        font-weight: 600;
        z-index: 999999;
        opacity: 0;
        visibility: hidden;
        transition: all 0.3s ease;
        box-shadow: 0 4px 15px rgba(0,0,0,0.4);
        width: max-content;
        max-width: 85%;
        text-align: center;
    }

    #geowisToast.show {
        opacity: 1;
        visibility: visible;
        transform: translate(-50%, 0);
    }

`;

document.head.appendChild(style);

}

// ==========================================
// SEARCH SUGGESTIONS
// ==========================================

let suggestionsBox = null;

function createSearchSuggestions() {

if (!searchInput) return;

suggestionsBox = document.createElement("div");

suggestionsBox.className = "search-suggestions";

suggestionsBox.style.display = "none";

searchInput.parentElement.appendChild(suggestionsBox);

}

function hideSearchSuggestions() {

if (suggestionsBox) {
    suggestionsBox.style.display = "none";
}

}

function showSearchSuggestions(term) {

if (!suggestionsBox) return;

suggestionsBox.innerHTML = "";

const matches = allProducts.filter(product => {

    const name =
        String(product.name || "").toLowerCase();

    const description =
        String(product.description || "").toLowerCase();

    const category =
        getCategoryName(product).toLowerCase();

    return (
        name.includes(term) ||
        description.includes(term) ||
        category.includes(term)
    );

}).slice(0, 8);

if (matches.length === 0) {

    suggestionsBox.innerHTML = `
        <div class="search-suggestion">
            No matching products found.
        </div>
    `;

    suggestionsBox.style.display = "block";
    return;
}

matches.forEach(product => {

    const suggestion = document.createElement("div");

    suggestion.className = "search-suggestion";

    suggestion.innerHTML = `

        <img
            src="${escapeHTML(getProductImage(product))}"
            alt="${escapeHTML(product.name)}"
        >

        <div class="search-suggestion-info">

            <strong>${escapeHTML(product.name)}</strong>

            <span>${formatPrice(product.price)}</span>

        </div>

    `;

    suggestion.addEventListener("click", () => {
        openProduct(product.id);
    });

    suggestionsBox.appendChild(suggestion);

});

suggestionsBox.style.display = "block";

}

// ==========================================
// SEARCH
// ==========================================

function setupSearch() {

if (!searchInput) return;

createSearchSuggestions();

searchInput.addEventListener("input", () => {

    searchTerm =
        searchInput.value.trim().toLowerCase();

    activeCategory = null;

    updateCategoryAppearance();

    displayProducts();

    if (searchTerm.length > 0) {
        showSearchSuggestions(searchTerm);
    } else {
        hideSearchSuggestions();
    }

});

searchButton?.addEventListener("click", () => {

    searchTerm =
        searchInput.value.trim().toLowerCase();

    activeCategory = null;

    updateCategoryAppearance();

    displayProducts();

    hideSearchSuggestions();

    document.getElementById("shop")?.scrollIntoView({
        behavior: "smooth"
    });

});

document.addEventListener("click", event => {

    if (!event.target.closest(".search-area")) {
        hideSearchSuggestions();
    }

});

}

// ==========================================
// LOAD FLASH SALES
// ==========================================

async function loadFlashSales() {

if (!flashSaleProducts) return;

flashSaleProducts.innerHTML =
    '<p class="loading-message">Loading available offers...</p>';

const { data, error } = await db
    .from("flash_sales")
    .select("*")
    .eq("is_active", true);

if (error) {

    console.error("Flash sales error:", error);

    flashSaleProducts.innerHTML =
        '<p class="empty-message">Unable to load Flash Sales.</p>';

    return;
}

const now = new Date();

allFlashSales = (data || []).filter(sale => {

    const start = new Date(sale.start_at);
    const end = new Date(sale.end_at);

    const remaining =
        Number(sale.sale_quantity || 0) -
        Number(sale.quantity_sold || 0);

    return (
        start <= now &&
        end > now &&
        remaining > 0
    );

});

displayFlashSales();

}

// ==========================================
// DISPLAY FLASH SALES
// ==========================================

function displayFlashSales() {

if (!flashSaleProducts) return;

flashSaleProducts.innerHTML = "";

const sales = allFlashSales.filter(sale => {

    const product = allProducts.find(
        item => String(item.id) === String(sale.product_id)
    );

    return Boolean(product);

});

if (sales.length === 0) {

    flashSaleProducts.innerHTML =
        '<p class="empty-message">No active Flash Sales at the moment.</p>';

    return;
}

sales.forEach(sale => {

    const product = allProducts.find(
        item => String(item.id) === String(sale.product_id)
    );

    flashSaleProducts.appendChild(
        createProductCard(product, sale)
    );

});

updateFlashCountdowns();

}

// ==========================================
// FLASH SALE COUNTDOWN
// ==========================================

function updateFlashCountdowns() {

document.querySelectorAll("[data-countdown]").forEach(timer => {

    const endTime = new Date(
        timer.dataset.countdown
    ).getTime();

    const remaining = endTime - Date.now();

    if (remaining <= 0) {

        timer.textContent = "SALE ENDED";

        const card = timer.closest(".product-card");

        const button = card?.querySelector(".add-cart-button");

        if (button) {
            button.disabled = true;
            button.textContent = "SALE ENDED";
        }

        return;
    }

    const days = Math.floor(
        remaining / (1000 * 60 * 60 * 24)
    );

    const hours = Math.floor(
        (remaining / (1000 * 60 * 60)) % 24
    );

    const minutes = Math.floor(
        (remaining / (1000 * 60)) % 60
    );

    const seconds = Math.floor(
        (remaining / 1000) % 60
    );

    timer.textContent =
        `Ends in: ${days}d ${hours}h ${minutes}m ${seconds}s`;

});

}

// ==========================================
// LOAD SEASONAL SALES
// ==========================================

async function loadSeasonalSales() {

if (!seasonalSaleProducts) return;

seasonalSaleProducts.innerHTML =
    '<p class="loading-message">Loading seasonal sales...</p>';

const { data, error } = await db
    .from("products")
    .select("*")
    .eq("is_active", true)
    .eq("seasonal_is_active", true);

if (error) {

    console.error("Seasonal sales error:", error);

    seasonalSaleProducts.innerHTML =
        '<p class="empty-message">Unable to load Seasonal Sales.</p>';

    return;
}

const now = new Date();

allSeasonalSales = (data || []).filter(product => {

    const start = product.seasonal_start_date
        ? new Date(product.seasonal_start_date)
        : null;

    const end = product.seasonal_end_date
        ? new Date(product.seasonal_end_date)
        : null;

    const quantity =
        Number(product.seasonal_sale_quantity || 0);

    const sold =
        Number(product.seasonal_quantity_sold || 0);

    const remaining = quantity - sold;

    const price =
        Number(product.seasonal_sale_price || 0);

    return (
        (!start || start <= now) &&
        (!end || end > now) &&
        remaining > 0 &&
        price > 0 &&
        price < Number(product.price)
    );

});

displaySeasonalSales();

}

// ==========================================
// SEASONAL PRODUCT CARD
// ==========================================

function createSeasonalProductCard(product) {

const card = document.createElement("div");

card.className = "product-card seasonal-product-card";

const image = getProductImage(product);

const price = Number(product.seasonal_sale_price);

const oldPrice = Number(product.price);

const stock = getProductStock(product);

const seasonalQuantity =
    Number(product.seasonal_sale_quantity || 0);

const quantitySold =
    Number(product.seasonal_quantity_sold || 0);

const seasonalRemaining = Math.max(
    0,
    seasonalQuantity - quantitySold
);

const available = stock > 0 && seasonalRemaining > 0;

card.innerHTML = `

    <div class="seasonal-label">SEASONAL SALE</div>

    <img
        src="${escapeHTML(image)}"
        alt="${escapeHTML(product.name)}"
        class="product-image"
    >

    <div class="product-card-content">

        <h3>${escapeHTML(product.name)}</h3>

        <p class="seasonal-sale-name">
            ${escapeHTML(product.seasonal_sale_name || "SEASONAL SALE")}
        </p>

        ${
            product.seasonal_sale_description
            ? `<p class="seasonal-description">
                ${escapeHTML(product.seasonal_sale_description)}
               </p>`
            : ""
        }

        <div class="product-price">

            <span class="sale-price">
                ${formatPrice(price)}
            </span>

            ${
                oldPrice > price
                ? `<span class="product-old-price">
                    ${formatPrice(oldPrice)}
                   </span>`
                : ""
            }

        </div>

        <p class="product-stock">
            ${
                available
                ? `${stock} available`
                : "Out of stock"
            }
        </p>

        <p class="seasonal-quantity">
            ${seasonalRemaining} seasonal offer(s) remaining
        </p>

        <p
            class="seasonal-countdown"
            data-seasonal-countdown="${escapeHTML(product.seasonal_end_date || "")}"
        >
            Calculating time...
        </p>

        <button
            class="add-cart-button"
            type="button"
            ${!available ? "disabled" : ""}
        >
            ${available ? "ADD TO CART" : "SOLD OUT"}
        </button>

    </div>
`;

card.querySelector(".product-image").addEventListener(
    "click",
    () => openProduct(product.id)
);

card.querySelector("h3").addEventListener(
    "click",
    () => openProduct(product.id)
);

const button = card.querySelector(".add-cart-button");

if (button && available) {

    button.addEventListener("click", () => {
        addToCart(product, price);
    });

}

return card;

}

// ==========================================
// DISPLAY SEASONAL SALES
// ==========================================

function displaySeasonalSales() {

if (!seasonalSaleProducts) return;

seasonalSaleProducts.innerHTML = "";

if (allSeasonalSales.length === 0) {

    seasonalSaleProducts.innerHTML =
        '<p class="empty-message">No active Seasonal Sales at the moment.</p>';

    return;
}

allSeasonalSales.forEach(product => {

    seasonalSaleProducts.appendChild(
        createSeasonalProductCard(product)
    );

});

updateSeasonalCountdowns();

}

// ==========================================
// SEASONAL SALES COUNTDOWN
// ==========================================

function updateSeasonalCountdowns() {

document.querySelectorAll(
    "[data-seasonal-countdown]"
).forEach(timer => {

    const endValue = timer.dataset.seasonalCountdown;

    if (!endValue) {
        timer.textContent = "";
        return;
    }

    const endTime = new Date(endValue).getTime();

    const remaining = endTime - Date.now();

    if (remaining <= 0) {

        timer.textContent = "SEASONAL SALE ENDED";

        const card = timer.closest(".product-card");

        const button = card?.querySelector(".add-cart-button");

        if (button) {
            button.disabled = true;
            button.textContent = "SALE ENDED";
        }

        return;
    }

    const days = Math.floor(
        remaining / (1000 * 60 * 60 * 24)
    );

    const hours = Math.floor(
        (remaining / (1000 * 60 * 60)) % 24
    );

    const minutes = Math.floor(
        (remaining / (1000 * 60)) % 60
    );

    const seconds = Math.floor(
        (remaining / 1000) % 60
    );

    timer.textContent =
        `Ends in: ${days}d ${hours}h ${minutes}m ${seconds}s`;

});

}

// ==========================================
// INITIALISE STOREFRONT
// ==========================================

async function initialiseStore() {

updateCartCount();

setupSearchStyles();

setupSearch();

setupCategories();

updateCategoryAppearance();

await loadCategories();

await loadProducts();

await loadFlashSales();

await loadSeasonalSales();

}

// ==========================================
// START
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

initialiseStore();

setInterval(() => {

    updateFlashCountdowns();

    updateSeasonalCountdowns();

}, 1000);

});
