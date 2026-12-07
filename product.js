// ======================================
// GEOWi'S OUTLOOK
// PRODUCT PAGE
// ======================================

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

let currentProduct = null;
let selectedQuantity = 1;

const productParams = new URLSearchParams(window.location.search);
const currentProductId = productParams.get("id");

// ======================================
// PRICE FORMAT
// ======================================

function productPrice(price) {
    return "₦" + Number(price || 0).toLocaleString("en-NG");
}

// ======================================
// PRODUCT IMAGE
// ======================================

function productImage(product) {
    if (product.image_url) return product.image_url;

    if (Array.isArray(product.images) && product.images.length) {
        return typeof product.images[0] === "string"
            ? product.images[0]
            : product.images[0].url;
    }

    if (typeof product.images === "string") {
        try {
            const images = JSON.parse(product.images);

            if (images.length) {
                return typeof images[0] === "string"
                    ? images[0]
                    : images[0].url;
            }
        } catch (error) {}
    }

    return "https://placehold.co/600x600/f5f2ed/777?text=GEOWi%27S+OUTLOOK";
}

// ======================================
// LOAD PRODUCT
// ======================================

async function fetchProduct() {
    const name = document.getElementById("productName");

    if (!currentProductId) {
        name.textContent = "Product not found";
        return;
    }

    const { data, error } = await supabaseClient
        .from("products")
        .select("*")
        .eq("id", currentProductId)
        .eq("is_active", true)
        .single();

    if (error || !data) {
        name.textContent = "Product not found";
        return;
    }

    currentProduct = data;

    document.title = data.name + " | GEOWi'S OUTLOOK";

    document.getElementById("productName").textContent = data.name;

    document.getElementById("productPrice").textContent =
        productPrice(data.price);

    document.getElementById("productDescription").textContent =
        data.description || "";

    document.getElementById("productCategory").textContent =
        data.category || "";

    const image = document.getElementById("productImage");

    image.src = productImage(data);
    image.alt = data.name;

    image.onerror = () => {
        image.onerror = null;
        image.src =
            "https://placehold.co/600x600/f5f2ed/777?text=GEOWi%27S+OUTLOOK";
    };

    const stock = Number(data.stock_quantity || 0);

    document.getElementById("productStock").textContent =
        stock > 0 ? "In Stock" : "Out of Stock";

    document.getElementById("addToCart").disabled = stock <= 0;

    if (stock <= 0) {
        document.getElementById("addToCart").textContent = "OUT OF STOCK";
    }
}

// ======================================
// EXPANDED IMAGE PREVIEW
// ======================================

const imagePreview = document.getElementById("imagePreview");
const previewImage = document.getElementById("previewImage");
const previewDescription = document.getElementById("previewDescription");

const productImageContainer =
    document.getElementById("productImageContainer");

function openImagePreview() {
    if (!currentProduct) return;

    previewImage.src = productImage(currentProduct);
    previewImage.alt = currentProduct.name;

    previewDescription.textContent =
        currentProduct.description || "No description available.";

    imagePreview.classList.add("active");
    imagePreview.setAttribute("aria-hidden", "false");

    document.body.style.overflow = "hidden";
}

function closeImagePreview() {
    imagePreview.classList.remove("active");
    imagePreview.setAttribute("aria-hidden", "true");

    previewImage.src = "";

    document.body.style.overflow = "";
}

// Make the entire product image area clickable

productImageContainer.addEventListener(
    "click",
    openImagePreview
);

// Close button

document.getElementById("closePreview").addEventListener(
    "click",
    closeImagePreview
);

// Close when customer taps outside the preview content

imagePreview.addEventListener("click", (event) => {
    if (event.target === imagePreview) {
        closeImagePreview();
    }
});

// Close using Escape key

document.addEventListener("keydown", (event) => {
    if (
        event.key === "Escape" &&
        imagePreview.classList.contains("active")
    ) {
        closeImagePreview();
    }
});

// ======================================
// QUANTITY CONTROLS
// ======================================

document.getElementById("increase").addEventListener("click", () => {
    if (!currentProduct) return;

    if (selectedQuantity < Number(currentProduct.stock_quantity)) {
        selectedQuantity++;

        document.getElementById("quantity").textContent =
            selectedQuantity;
    }
});

document.getElementById("decrease").addEventListener("click", () => {
    if (selectedQuantity > 1) {
        selectedQuantity--;

        document.getElementById("quantity").textContent =
            selectedQuantity;
    }
});

// ======================================
// ADD TO CART
// ======================================

document.getElementById("addToCart").addEventListener("click", () => {
    if (!currentProduct) return;

    let cart = JSON.parse(
        localStorage.getItem("geowis_cart") || "[]"
    );

    const existing = cart.find(
        item => String(item.id) === String(currentProduct.id)
    );

    if (existing) {
        if (
            existing.quantity + selectedQuantity >
            Number(currentProduct.stock_quantity)
        ) {
            document.getElementById("message").textContent =
                "Not enough stock available.";

            return;
        }

        existing.quantity += selectedQuantity;

    } else {
        cart.push({
            id: currentProduct.id,
            name: currentProduct.name,
            price: Number(currentProduct.price),
            image: productImage(currentProduct),
            quantity: selectedQuantity
        });
    }

    localStorage.setItem("geowis_cart", JSON.stringify(cart));

    document.getElementById("message").textContent =
        "Product added to your cart.";
});

// ======================================
// START
// ======================================

fetchProduct();
