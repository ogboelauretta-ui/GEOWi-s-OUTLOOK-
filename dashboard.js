// ==========================================
// GEOWi'S OUTLOOK
// CUSTOMER DASHBOARD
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
return String(value ?? "").replace(/[&<>"']/g, function(char) {
const replacements = {
"&": "&",
"<": "<",
">": ">",
'"': """,
"'": "'"
};

    return replacements[char];
});

}

function formatMoney(amount) {
return "₦" + Number(amount || 0).toLocaleString("en-NG");
}

function formatDate(date) {
if (!date) return "Not available";

return new Date(date).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric"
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
    console.error("Profile error:", error);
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

document.getElementById("customerName").textContent =
    firstName(name);

document.getElementById("profileName").textContent = name;

document.getElementById("profileEmail").textContent = email;

document.getElementById("profilePhone").textContent =
    phone || "Not provided";

document.getElementById("editName").value = name;

document.getElementById("editPhone").value = phone;

}

// ==========================================
// LOAD ORDERS
// ==========================================

async function loadOrders() {
const recent = document.getElementById("recentOrders");
const all = document.getElementById("allOrders");

try {
    const { data, error } = await supabaseClient
        .from("orders")
        .select("*")
        .eq("customer_id", currentUser.id)
        .order("created_at", { ascending: false });

    if (error) throw error;

    customerOrders = data || [];

    displayStatistics();
    displayOrders();

    if (!customerOrders.length) {
        recent.innerHTML = '<div class="empty">You have not placed any orders yet.</div>';
        all.innerHTML = '<div class="empty">You have not placed any orders yet.</div>';
    }

    displayDeliveryDetails();

} catch (error) {
    console.error("Orders error:", error);

    recent.innerHTML =
        '<div class="empty">Unable to load orders: ' +
        escapeHTML(error.message) + '</div>';

    all.innerHTML =
        '<div class="empty">Unable to load orders.</div>';
}

}

// ==========================================
// STATISTICS
// ==========================================

function displayStatistics() {
const total = customerOrders.length;

const pending = customerOrders.filter(order =>
    ["pending", "confirmed", "processing", "shipped", "out_for_delivery"]
    .includes(String(order.status || "").toLowerCase())
).length;

const completed = customerOrders.filter(order =>
    ["completed", "delivered"]
    .includes(String(order.status || "").toLowerCase())
).length;

document.getElementById("totalOrders").textContent = total;
document.getElementById("pendingOrders").textContent = pending;
document.getElementById("completedOrders").textContent = completed;

}

// ==========================================
// ORDER DISPLAY
// ==========================================

function orderCard(order) {
return `
<div class="order-card">
<p><strong>Order Number:</strong>
${escapeHTML(order.order_number || order.id)}
</p>

        <p><strong>Date:</strong>
            ${formatDate(order.created_at)}
        </p>

        <p><strong>Total:</strong>
            ${formatMoney(order.total_amount ?? order.subtotal)}
        </p>

        <p><strong>Status:</strong></p>

        <span class="status">
            ${escapeHTML(order.status || "Pending")}
        </span>
    </div>
`;

}

function displayOrders() {
const recent = document.getElementById("recentOrders");
const all = document.getElementById("allOrders");

if (!customerOrders.length) return;

recent.innerHTML = customerOrders
    .slice(0, 3)
    .map(orderCard)
    .join("");

all.innerHTML = customerOrders
    .map(orderCard)
    .join("");

}

// ==========================================
// DELIVERY DETAILS
// ==========================================

function displayDeliveryDetails() {
const container = document.getElementById("deliveryDetails");

if (!customerOrders.length) {
    container.innerHTML =
        '<div class="empty">Your delivery details will appear here after your first order.</div>';
    return;
}

const order = customerOrders[0];

const details = [
    ["Recipient Name", order.customer_name],
    ["Phone Number", order.customer_phone],
    ["State", order.delivery_state],
    ["City / Town", order.delivery_city],
    ["Area / Street", order.delivery_area],
    ["Address", order.delivery_address],
    ["Landmark", order.delivery_landmark]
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

result.innerHTML = '<div class="empty">Checking order...</div>';

try {
    const { data, error } = await supabaseClient
        .from("orders")
        .select("*")
        .eq("order_number", orderNumber)
        .eq("customer_id", currentUser.id)
        .maybeSingle();

    if (error) throw error;

    if (!data) {
        result.innerHTML =
            '<div class="empty">Order not found. Check your order number.</div>';
        return;
    }

    result.innerHTML = orderCard(data);

} catch (error) {
    console.error("Tracking error:", error);

    result.innerHTML =
        '<div class="empty">Unable to track order: ' +
        escapeHTML(error.message) + '</div>';
}

}

document.getElementById("trackOrderForm").addEventListener("submit", async function(event) {
event.preventDefault();

const number = document.getElementById("trackingOrderNumber").value.trim();

if (!number) {
    showMessage("trackingMessage", "Enter your order number.");
    return;
}

await trackOrder(number);

});

// ==========================================
// UPDATE PROFILE
// ==========================================

document.getElementById("profileForm").addEventListener("submit", async function(event) {
event.preventDefault();

const fullName = document.getElementById("editName").value.trim();
const phone = document.getElementById("editPhone").value.trim();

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

    showMessage("profileMessage", "Profile updated successfully.", true);

} catch (error) {
    console.error("Update error:", error);
    showMessage("profileMessage", error.message);
}

});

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

    document.getElementById(this.dataset.section).classList.add("active");

    this.classList.add("active");
});

});

// ==========================================
// SHOPPING
// ==========================================

document.getElementById("shopBtn").addEventListener("click", function() {
window.location.href = "../index.html";
});

// ==========================================
// LOGOUT
// ==========================================

document.getElementById("logoutBtn").addEventListener("click", async function() {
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

    document.getElementById("customerName").textContent = "Unable to load";
    document.getElementById("recentOrders").innerHTML =
        '<div class="empty">Dashboard error: ' +
        escapeHTML(error.message) + '</div>';
}

}

initializeDashboard();