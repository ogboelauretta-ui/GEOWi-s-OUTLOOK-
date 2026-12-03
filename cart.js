// ======================================
// GEOWi'S OUTLOOK
// SHOPPING CART
// ======================================

let cart = JSON.parse(
  localStorage.getItem("geowis_cart") || "[]"
);

const cartItemsContainer = document.getElementById("cartItems");
const subtotalElement = document.getElementById("subtotal");
const totalElement = document.getElementById("total");
const itemCountElement = document.getElementById("itemCount");
const checkoutButton = document.getElementById("checkoutButton");


// ======================================
// FORMAT PRICE
// ======================================

function formatPrice(price) {
  return "₦" + Number(price || 0).toLocaleString("en-NG");
}


// ======================================
// SAVE CART
// ======================================

function saveCart() {
  localStorage.setItem("geowis_cart", JSON.stringify(cart));
  displayCart();
}


// ======================================
// DISPLAY CART
// ======================================

function displayCart() {
  
  cartItemsContainer.innerHTML = "";
  
  if (cart.length === 0) {
    
    cartItemsContainer.innerHTML = `
            <div class="empty">
                <h2>Your cart is empty</h2>
                <p>You haven't added any products yet.</p>

                <a href="index.html" class="checkout-btn">
                    START SHOPPING
                </a>
            </div>
        `;
    
    subtotalElement.textContent = formatPrice(0);
    totalElement.textContent = formatPrice(0);
    itemCountElement.textContent = 0;
    
    checkoutButton.disabled = true;
    checkoutButton.style.opacity = "0.5";
    
    return;
  }
  
  checkoutButton.disabled = false;
  checkoutButton.style.opacity = "1";
  
  let subtotal = 0;
  let totalQuantity = 0;
  
  cart.forEach((item, index) => {
    
    const quantity = Number(item.quantity);
    const price = Number(item.price);
    const itemTotal = price * quantity;
    
    subtotal += itemTotal;
    totalQuantity += quantity;
    
    const itemElement = document.createElement("div");
    
    itemElement.className = "cart-item";
    
    const image = document.createElement("img");
    image.src = item.image || "https://placehold.co/600x600/f5f2ed/777?text=GEOWi";
    image.alt = item.name;
    
    image.onerror = () => {
      image.src = "https://placehold.co/600x600/f5f2ed/777?text=GEOWi";
    };
    
    const details = document.createElement("div");
    details.className = "item-details";
    
    const name = document.createElement("h3");
    name.textContent = item.name;
    
    const priceElement = document.createElement("p");
    priceElement.className = "item-price";
    priceElement.textContent = formatPrice(price);
    
    const quantityControls = document.createElement("div");
    quantityControls.className = "quantity-controls";
    
    const decrease = document.createElement("button");
    decrease.textContent = "-";
    
    const quantityDisplay = document.createElement("span");
    quantityDisplay.textContent = quantity;
    
    const increase = document.createElement("button");
    increase.textContent = "+";
    
    decrease.onclick = () => changeQuantity(index, -1);
    increase.onclick = () => changeQuantity(index, 1);
    
    quantityControls.append(
      decrease,
      quantityDisplay,
      increase
    );
    
    const remove = document.createElement("button");
    remove.className = "remove";
    remove.textContent = "REMOVE";
    remove.onclick = () => removeItem(index);
    
    details.append(
      name,
      priceElement,
      quantityControls,
      remove
    );
    
    itemElement.append(image, details);
    
    cartItemsContainer.appendChild(itemElement);
    
  });
  
  subtotalElement.textContent = formatPrice(subtotal);
  totalElement.textContent = formatPrice(subtotal);
  itemCountElement.textContent = totalQuantity;
  
}


// ======================================
// CHANGE QUANTITY
// ======================================

function changeQuantity(index, amount) {
  
  if (!cart[index]) return;
  
  cart[index].quantity += amount;
  
  if (cart[index].quantity <= 0) {
    cart.splice(index, 1);
  }
  
  saveCart();
}


// ======================================
// REMOVE ITEM
// ======================================

function removeItem(index) {
  
  cart.splice(index, 1);
  
  saveCart();
  
}


// ======================================
// CHECKOUT BUTTON
// ======================================

checkoutButton.addEventListener("click", () => {
  
  if (cart.length === 0) {
    alert("Your cart is empty.");
    return;
  }
  
  window.location.href = "checkout.html";
  
});


// ======================================
// INITIALIZE CART
// ======================================

displayCart();