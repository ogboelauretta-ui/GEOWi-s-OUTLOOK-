// ==========================================
// GEOWi'S OUTLOOK
// CUSTOMER DASHBOARD
// ==========================================

// ==========================================
// SUPABASE
// ==========================================

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

let currentUser = null;
let customerProfile = {};
let customerOrders = [];


// ==========================================
// HELPERS
// ==========================================

function escapeHTML(value) {
    const replacements = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    };

    return String(value ?? "").replace(/[&<>"']/g, char => replacements[char]);
}

function formatMoney(amount) {
    return "₦" + Number(amount || 0).toLocaleString("en-NG");
}

function formatDate(date) {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (isNaN(parsedDate.getTime())) {
        return "Not available";
    }

    return parsedDate.toLocaleString("en-NG", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function firstName(name) {
    return String(name || "Customer").trim().split(/\s+/)[0];
}

function showMessage(id, message, success = false) {
    const element = document.getElementById(id);

    if (!element) return;

    element.textContent = message;
    element.style.color = success ? "green" : "#FF0000";
}

function getStatusLabel(status) {
    const labels = {
        pending: "Pending",
        pending_confirmation: "Pending Confirmation",
        payment_confirmed: "Payment Confirmed",
        processing: "Processing",
        confirmed: "Confirmed",
        shipped: "Shipped",
        out_for_delivery: "Out for Delivery",
        delivered: "Delivered",
        completed: "Completed",
        cancelled: "Cancelled"
    };

    const key = String(status || "").toLowerCase();

    return labels[key] || key.replace(/_/g, " ");
}


// ==========================================
// AUTHENTICATION
// ==========================================

async function checkLogin() {
    const { data, error } = await supabaseClient.auth.getUser();

    if (error || !data.user) {
        window.location.href = "login.html";
        return false;
    }

    currentUser = data.user;

    return true;
}


// ==========================================
// LOAD PROFILE
// ==========================================

async function loadProfile() {
    const metadata = currentUser.user_metadata || {};

    let fullName =
        metadata.full_name ||
        metadata.name ||
        "";

    let phone = metadata.phone || "";

    const { data: profile, error } = await supabaseClient
        .from("profiles")
        .select("full_name, phone")
        .eq("id", currentUser.id)
        .maybeSingle();

    if (error) {
        console.error("Profile error:", error.message);
    }

    if (profile) {
        fullName = profile.full_name || fullName;
        phone = profile.phone || phone;
    }

    if (!fullName) {
        fullName = currentUser.email
            ? currentUser.email.split("@")[0]
            : "Customer";
    }

    customerProfile = {
        full_name: fullName,
        phone: phone,
        email: currentUser.email || ""
    };

    displayProfile();
}


// ==========================================
// DISPLAY PROFILE
// ==========================================

function displayProfile() {
    const name = customerProfile.full_name;
    const phone = customerProfile.phone;
    const email = customerProfile.email;

    const customerName = document.getElementById("customerName");
    const profileName = document.getElementById("profileName");
    const profileEmail = document.getElementById("profileEmail");
    const profilePhone = document.getElementById("profilePhone");
    const editName = document.getElementById("editName");
    const editPhone = document.getElementById("editPhone");

    if (customerName) {
        customerName.textContent = firstName(name);
    }

    if (profileName) {
        profileName.textContent = name;
    }

    if (profileEmail) {
        profileEmail.textContent = email;
    }

    if (profilePhone) {
        profilePhone.textContent = phone || "Not provided";
    }

    if (editName) {
        editName.value = name;
    }

    if (editPhone) {
        editPhone.value = phone || "";
    }
}


// ==========================================
// LOAD ORDERS AND ORDER ITEMS
// ==========================================

async function loadOrders() {
    const recent = document.getElementById("recentOrders");
    const all = document.getElementById("allOrders");

    if (recent) {
        recent.innerHTML =
            '<div class="empty">Loading your orders...</div>';
    }

    if (all) {
        all.innerHTML =
            '<div class="empty">Loading your orders...</div>';
    }

    try {
        // Retrieve orders belonging to the logged-in customer.

        const { data: orders, error: ordersError } = await supabaseClient
            .from("orders")
            .select("*")
            .eq("customer_id", currentUser.id)
            .order("created_at", { ascending: false });

        if (ordersError) {
            throw ordersError;
        }

        customerOrders = orders || [];

        // Retrieve order items separately.

        if (customerOrders.length > 0) {
            const orderIds = customerOrders.map(order => order.id);

            const { data: items, error: itemsError } = await supabaseClient
                .from("order_items")
                .select("*")
                .in("order_id", orderIds);

            if (itemsError) {
                throw itemsError;
            }

            // Match products with their respective orders.

            customerOrders = customerOrders.map(order => ({
                ...order,
                order_items: (items || []).filter(item =>
                    item.order_id === order.id
                )
            }));
        }

        console.log("Customer orders:", customerOrders);

        displayStatistics();
        displayOrders();
        displayDeliveryDetails();

        if (customerOrders.length === 0) {
            const emptyMessage =
                '<div class="empty">You have not placed any orders yet.</div>';

            if (recent) recent.innerHTML = emptyMessage;
            if (all) all.innerHTML = emptyMessage;
        }

    } catch (error) {
        console.error("Order loading error:", error);

        if (recent) {
            recent.innerHTML =
                `<div class="empty">Unable to load orders: ${escapeHTML(error.message)}</div>`;
        }

        if (all) {
            all.innerHTML =
                `<div class="empty">Unable to load order details: ${escapeHTML(error.message)}</div>`;
        }
    }
}


// ==========================================
// STATISTICS
// ==========================================

function displayStatistics() {
    const total = customerOrders.length;

    const pending = customerOrders.filter(order =>
        [
            "pending",
            "pending_confirmation",
            "confirmed",
            "payment_confirmed",
            "processing",
            "shipped",
            "out_for_delivery"
        ].includes(String(order.status || "").toLowerCase())
    ).length;

    const completed = customerOrders.filter(order =>
        ["completed", "delivered"].includes(
            String(order.status || "").toLowerCase()
        )
    ).length;

    const totalElement = document.getElementById("totalOrders");
    const pendingElement = document.getElementById("pendingOrders");
    const completedElement = document.getElementById("completedOrders");

    if (totalElement) totalElement.textContent = total;
    if (pendingElement) pendingElement.textContent = pending;
    if (completedElement) completedElement.textContent = completed;
}


// ==========================================
// DISPLAY ORDER ITEMS
// ==========================================

function displayOrderItems(items) {
    if (!items || !items.length) {
        return `
            <p class="empty">
                No product details available for this order.
            </p>
        `;
    }

    return `
        <div class="order-items">

            ${items.map(item => `
                <div class="order-item">

                    ${item.product_image ? `
                        <img
                            src="${escapeHTML(item.product_image)}"
                            alt="${escapeHTML(item.product_name || "Product")}"
                            class="order-item-image"
                        >
                    ` : ""}

                    <div class="order-item-info">

                        <strong>
                            ${escapeHTML(item.product_name || "Product")}
                        </strong>

                        <p>
                            Quantity: ${Number(item.quantity || 0)}
                        </p>

                        <p>
                            Unit Price: ${formatMoney(item.unit_price)}
                        </p>

                        <p>
                            Subtotal: ${formatMoney(item.line_total)}
                        </p>

                    </div>

                </div>
            `).join("")}

        </div>
    `;
}


// ==========================================
// ORDER CARD
// ==========================================

function orderCard(order) {
    const items = order.order_items || [];

    const status = getStatusLabel(order.status);

    return `
        <div class="order-card">

            <h3>
                Order ${escapeHTML(order.order_number || order.id)}
            </h3>

            <p>
                <strong>Date:</strong>
                ${formatDate(order.created_at)}
            </p>

            <p>
                <strong>Subtotal:</strong>
                ${formatMoney(order.subtotal)}
            </p>

            <p>
                <strong>Delivery Fee:</strong>
                ${order.delivery_fee === null
                    ? "To be confirmed"
                    : formatMoney(order.delivery_fee)}
            </p>

            <p>
                <strong>Total:</strong>
                ${formatMoney(order.total_amount)}
            </p>

            <p>
                <strong>Payment / Order Status:</strong>
            </p>

            <span class="status">
                ${escapeHTML(status)}
            </span>

            <h4>Products Ordered</h4>

            ${displayOrderItems(items)}

            <h4>Delivery Information</h4>

            <p>
                <strong>Recipient:</strong>
                ${escapeHTML(order.customer_name || "Not provided")}
            </p>

            <p>
                <strong>Phone:</strong>
                ${escapeHTML(order.customer_phone || "Not provided")}
            </p>

            <p>
                <strong>Address:</strong>
                ${escapeHTML(order.delivery_address || "Not provided")}
            </p>

            <p>
                <strong>Area:</strong>
                ${escapeHTML(order.delivery_area || "Not provided")}
            </p>

            <p>
                <strong>City:</strong>
                ${escapeHTML(order.delivery_city || "Not provided")}
            </p>

            <p>
                <strong>State:</strong>
                ${escapeHTML(order.delivery_state || "Not provided")}
            </p>

            <p>
                <strong>Landmark:</strong>
                ${escapeHTML(order.delivery_landmark || "Not provided")}
            </p>

            ${order.payment_confirmed_at ? `
                <p>
                    <strong>Payment Confirmed:</strong>
                    ${formatDate(order.payment_confirmed_at)}
                </p>
            ` : ""}

        </div>
    `;
}


// ==========================================
// DISPLAY ORDERS
// ==========================================

function displayOrders() {
    const recent = document.getElementById("recentOrders");
    const all = document.getElementById("allOrders");

    if (!customerOrders.length) return;

    if (recent) {
        recent.innerHTML = customerOrders
            .slice(0, 3)
            .map(orderCard)
            .join("");
    }

    if (all) {
        all.innerHTML = customerOrders
            .map(orderCard)
            .join("");
    }
}


// ==========================================
// DELIVERY DETAILS
// ==========================================

function displayDeliveryDetails() {
    const container = document.getElementById("deliveryDetails");

    if (!container) return;

    if (!customerOrders.length) {
        container.innerHTML = `
            <div class="empty">
                Your delivery details will appear here after your first order.
            </div>
        `;

        return;
    }

    const order = customerOrders[0];

    const details = [
        ["Order Number", order.order_number],
        ["Recipient Name", order.customer_name],
        ["Phone Number", order.customer_phone],
        ["State", order.delivery_state],
        ["City / Town", order.delivery_city],
        ["Area / Street", order.delivery_area],
        ["Address", order.delivery_address],
        ["Landmark", order.delivery_landmark],
        ["Current Status", getStatusLabel(order.status)]
    ];

    container.innerHTML = details.map(item => `
        <div class="profile-row">
            <span>${escapeHTML(item[0])}</span>
            <strong>${escapeHTML(item[1] || "Not provided")}</strong>
        </div>
    `).join("");
}


// ==========================================
// TRACK ORDER
// ==========================================

async function trackOrder(orderNumber) {
    const result = document.getElementById("trackingResult");

    if (!result) return;

    result.innerHTML =
        '<div class="empty">Checking your order...</div>';

    try {
        // Retrieve the order belonging to this customer.

        const { data: order, error: orderError } = await supabaseClient
            .from("orders")
            .select("*")
            .eq("order_number", orderNumber)
            .eq("customer_id", currentUser.id)
            .maybeSingle();

        if (orderError) {
            throw orderError;
        }

        if (!order) {
            result.innerHTML = `
                <div class="empty">
                    Order not found. Check your order number.
                </div>
            `;

            return;
        }

        // Retrieve its products separately.

        const { data: items, error: itemsError } = await supabaseClient
            .from("order_items")
            .select("*")
            .eq("order_id", order.id);

        if (itemsError) {
            throw itemsError;
        }

        order.order_items = items || [];

        result.innerHTML = orderCard(order);

    } catch (error) {
        console.error("Tracking error:", error);

        result.innerHTML =
            `<div class="empty">Unable to track order: ${escapeHTML(error.message)}</div>`;
    }
}


// ==========================================
// TRACKING FORM
// ==========================================

const trackingForm = document.getElementById("trackOrderForm");

if (trackingForm) {
    trackingForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const number = document
            .getElementById("trackingOrderNumber")
            ?.value.trim();

        if (!number) {
            showMessage("trackingMessage", "Enter your order number.");
            return;
        }

        await trackOrder(number);
    });
}


// ==========================================
// UPDATE PROFILE
// ==========================================

const profileForm = document.getElementById("profileForm");

if (profileForm) {
    profileForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const fullName = document
            .getElementById("editName")
            .value.trim();

        const phone = document
            .getElementById("editPhone")
            .value.trim();

        if (!fullName || !phone) {
            showMessage("profileMessage", "Please complete all fields.");
            return;
        }

        showMessage("profileMessage", "Saving...", true);

        try {
            const { error } = await supabaseClient
                .from("profiles")
                .upsert({
                    id: currentUser.id,
                    full_name: fullName,
                    phone: phone
                }, {
                    onConflict: "id"
                });

            if (error) throw error;

            const { error: authError } = await supabaseClient.auth.updateUser({
                data: {
                    full_name: fullName,
                    name: fullName,
                    phone: phone
                }
            });

            if (authError) throw authError;

            customerProfile.full_name = fullName;
            customerProfile.phone = phone;

            displayProfile();

            showMessage(
                "profileMessage",
                "Profile updated successfully.",
                true
            );

        } catch (error) {
            console.error("Update error:", error);
            showMessage("profileMessage", error.message);
        }
    });
}


// ==========================================
// NAVIGATION
// ==========================================

document.querySelectorAll("[data-section]").forEach(button => {
    button.addEventListener("click", function() {
        document.querySelectorAll(".section").forEach(section => {
            section.classList.remove("active");
        });

        document.querySelectorAll("[data-section]").forEach(item => {
            item.classList.remove("active");
        });

        const target = document.getElementById(this.dataset.section);

        if (target) {
            target.classList.add("active");
        }

        this.classList.add("active");
    });
});


// ==========================================
// VIEW ALL ORDERS
// ==========================================

document.querySelectorAll("[data-open]").forEach(button => {
    button.addEventListener("click", function() {
        const sectionId = this.dataset.open;

        document.querySelectorAll(".section").forEach(section => {
            section.classList.remove("active");
        });

        document.querySelectorAll("[data-section]").forEach(item => {
            item.classList.remove("active");
        });

        const target = document.getElementById(sectionId);

        if (target) {
            target.classList.add("active");
        }

        const navButton = document.querySelector(
            `[data-section="${sectionId}"]`
        );

        if (navButton) {
            navButton.classList.add("active");
        }

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    });
});


// ==========================================
// SHOPPING
// ==========================================

document.getElementById("shopBtn")?.addEventListener("click", function() {
    window.location.href = "../index.html";
});


// ==========================================
// LOGOUT
// ==========================================

document.getElementById("logoutBtn")?.addEventListener("click", async function() {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert(error.message);
        return;
    }

    window.location.href = "login.html";
});


// ==========================================
// START DASHBOARD
// ==========================================

async function initializeDashboard() {
    try {
        const loggedIn = await checkLogin();

        if (!loggedIn) return;

        await loadProfile();

        await loadOrders();

    } catch (error) {
        console.error("Dashboard error:", error);

        const customerName = document.getElementById("customerName");
        const recentOrders = document.getElementById("recentOrders");

        if (customerName) {
            customerName.textContent = "Unable to load";
        }

        if (recentOrders) {
            recentOrders.innerHTML =
                `<div class="empty">Dashboard error: ${escapeHTML(error.message)}</div>`;
        }
    }
}

initializeDashboard();
