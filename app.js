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

let activeCategory = null;
let searchTerm = "";

// ==========================================
// ELEMENTS
// ==========================================

const productGrid = document.getElementById("productGrid");
const flashSaleProducts = document.getElementById("flashSaleProducts");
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

function getProductImage(product) {
    return product.image_url ||
        product.image ||
        "https://placehold.co/500x500?text=GEOWi%27S+OUTLOOK";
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

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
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

    displayProducts();
    displayFlashSales();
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

    const stock = Number(product.stock || 0);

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
                    stock > 0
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
                ${stock <= 0 ? "disabled" : ""}
            >
                ${stock <= 0 ? "OUT OF STOCK" : "ADD TO CART"}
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

    if (button && stock > 0) {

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

    // CATEGORY FILTER

    if (activeCategory) {

        filteredProducts = filteredProducts.filter(product => {

            const productCategory =
                getCategoryName(product).trim().toLowerCase();

            return productCategory ===
                activeCategory.trim().toLowerCase();

        });

    }

    // SEARCH FILTER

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

    // Update filter buttons

    document.querySelectorAll(
        ".filter-buttons button[data-category]"
    ).forEach(button => {

        const category = button.dataset.category;

        const isActive = activeCategory
            ? category.toLowerCase() === activeCategory.toLowerCase()
            : category.toLowerCase() === "all";

        button.classList.toggle("active", isActive);

    });

    // Update category pictures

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

    // Clear search when a category is selected

    searchTerm = "";

    if (searchInput) {
        searchInput.value = "";
    }

    hideSearchSuggestions();

    updateCategoryAppearance();

    displayProducts();

    // Move to products

    document.getElementById("shop")?.scrollIntoView({
        behavior: "smooth"
    });

}


function setupCategories() {

    // CATEGORY PICTURES

    document.querySelectorAll(
        ".category-card[data-category]"
    ).forEach(card => {

        card.addEventListener("click", () => {

            const category = card.dataset.category;

            selectCategory(category);

        });

    });


    // FILTER BUTTONS

    document.querySelectorAll(
        ".filter-buttons button[data-category]"
    ).forEach(button => {

        button.addEventListener("click", () => {

            const category = button.dataset.category;

            selectCategory(category);

        });

    });

}


// ==========================================
// ADD TO CART
// ==========================================

function addToCart(product, price = product.price) {

    const cart = getCart();

    const existingItem = cart.find(
        item => String(item.id) === String(product.id)
    );

    if (existingItem) {

        if (
            Number(existingItem.quantity) >=
            Number(product.stock)
        ) {

            alert("You have reached the available stock quantity.");

            return;
        }

        existingItem.quantity =
            Number(existingItem.quantity) + 1;

        existingItem.price = Number(price);

    } else {

        cart.push({

            id: product.id,
            name: product.name,
            price: Number(price),
            image: getProductImage(product),
            quantity: 1,
            stock: Number(product.stock || 0)

        });

    }

    saveCart(cart);

    alert(`${product.name} added to cart.`);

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

        const card = createProductCard(product, sale);

        flashSaleProducts.appendChild(card);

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

}


// ==========================================
// START
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    initialiseStore();

    setInterval(() => {

        updateFlashCountdowns();

    }, 1000);

});
