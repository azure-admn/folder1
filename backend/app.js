
const API = "/api";

let cart = JSON.parse(sessionStorage.getItem("marketCart") || "[]");
let currentUser = null;

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

async function api(path, options = {}) {
    const response = await fetch(API + path, {
        ...options,
        credentials: "same-origin",
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Request failed");
    }

    return data;
}

function message(id, text) {
    document.getElementById(id).textContent = text;
}

function hideAll() {
    ["home", "cart", "account", "seller", "admin"].forEach(id => {
        document.getElementById(id).classList.add("hidden");
    });
}

function showProducts() {
    hideAll();
    document.getElementById("home").classList.remove("hidden");
    loadProducts();
}

function showCart() {
    hideAll();
    document.getElementById("cart").classList.remove("hidden");
    displayCart();
}

async function showAccount() {
    hideAll();
    document.getElementById("account").classList.remove("hidden");

    try {
        await refreshUser();
        await loadMyOrders();
    } catch (error) {
        message("accountMessage", "Please login to view your account.");
    }
}

async function showSeller() {
    hideAll();
    document.getElementById("seller").classList.remove("hidden");

    try {
        await refreshUser();

        const approved = currentUser.role === "seller" &&
            currentUser.sellerStatus === "approved";

        document.getElementById("sellerApply").classList.toggle(
            "hidden", approved
        );

        document.getElementById("sellerTools").classList.toggle(
            "hidden", !approved
        );

        if (approved) {
            await loadSellerProducts();
            await loadSellerOrders();
        } else {
            message(
                "sellerMessage",
                "Your account must be approved before you can sell products."
            );
        }
    } catch (error) {
        message("sellerMessage", "Please login first.");
    }
}

async function refreshUser() {
    currentUser = await api("/auth/me");
    return currentUser;
}

async function loadProducts(category = "", search = "") {
    const params = new URLSearchParams();

    if (category) params.set("category", category);
    if (search) params.set("search", search);

    try {
        const products = await api("/products?" + params.toString());
        const container = document.getElementById("products");

        container.innerHTML = products.map(product => `
            <div class="product">
                <img src="${escapeHTML(product.image)}"
                     alt="${escapeHTML(product.name)}"
                     onerror="this.src='https://placehold.co/300x200?text=Product'">
                <h3>${escapeHTML(product.name)}</h3>
                <p>${escapeHTML(product.category)}</p>
                <p>${escapeHTML(product.seller?.storeName || "Marketplace seller")}</p>
                <p class="price">₹${Number(product.price).toLocaleString("en-IN")}</p>
                <button onclick="addToCart('${product._id}')">
                    Add to Cart
                </button>
            </div>
        `).join("") || "<p>No products found.</p>";

        window.marketProducts = products;
    } catch (error) {
        document.getElementById("products").textContent = error.message;
    }
}

document.getElementById("search").addEventListener("input", event => {
    loadProducts("", event.target.value.trim());
});

function addToCart(id) {
    const product = window.marketProducts?.find(p => p._id === id);

    if (!product) return;

    const item = cart.find(p => p.productId === id);

    if (item) item.quantity++;
    else cart.push({ productId: id, quantity: 1 });

    saveCart();
}

function saveCart() {
    sessionStorage.setItem("marketCart", JSON.stringify(cart));

    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById("cartCount").textContent = count;

    displayCart();
}

async function displayCart() {
    const container = document.getElementById("cartItems");

    if (!cart.length) {
        container.textContent = "Your cart is empty.";
        document.getElementById("cartTotal").textContent = "Total: ₹0";
        return;
    }

    try {
        const products = await api("/products");
        let total = 0;

        container.innerHTML = cart.map(item => {
            const product = products.find(
                p => p._id === item.productId
            );

            if (!product) return "";

            total += product.price * item.quantity;

            return `
                <div class="item">
                    <strong>${escapeHTML(product.name)}</strong>
                    <p>₹${product.price} × ${item.quantity}</p>
                    <button onclick="changeQuantity('${item.productId}', -1)">-</button>
                    <button onclick="changeQuantity('${item.productId}', 1)">+</button>
                    <button onclick="removeCartItem('${item.productId}')">Remove</button>
                </div>
            `;
        }).join("");

        document.getElementById("cartTotal").textContent =
            "Total: ₹" + total.toLocaleString("en-IN");
    } catch (error) {
        container.textContent = error.message;
    }
}

function changeQuantity(id, amount) {
    const item = cart.find(p => p.productId === id);
    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0 || item.quantity > 10) {
        if (item.quantity > 10) item.quantity = 10;
        else cart = cart.filter(p => p.productId !== id);
    }

    saveCart();
}

function removeCartItem(id) {
    cart = cart.filter(p => p.productId !== id);
    saveCart();
}

async function register() {
    try {
        const data = await api("/auth/register", {
            method: "POST",
            body: JSON.stringify({
                name: document.getElementById("name").value,
                email: document.getElementById("email").value,
                password: document.getElementById("password").value,
                phone: document.getElementById("phone").value
            })
        });

        message("accountMessage", data.message);
        await refreshUser();
    } catch (error) {
        message("accountMessage", error.message);
    }
}

async function login() {
    try {
        const data = await api("/auth/login", {
            method: "POST",
            body: JSON.stringify({
                email: document.getElementById("email").value,
                password: document.getElementById("password").value
            })
        });

        message("accountMessage", data.message);
        await refreshUser();
        await loadMyOrders();
    } catch (error) {
        message("accountMessage", error.message);
    }
}

async function logout() {
    try {
        await api("/auth/logout", { method: "POST" });
        currentUser = null;
        message("accountMessage", "Logged out successfully.");
    } catch (error) {
        alert(error.message);
    }
}

async function loadMyOrders() {
    const orders = await api("/orders/my");

    document.getElementById("myOrders").innerHTML =
        orders.map(order => `
            <div class="item">
                <p>Order: ${escapeHTML(order._id)}</p>
                <p>Total: ₹${order.totalAmount}</p>
                <p>Status: ${escapeHTML(order.status)}</p>
                <p>Payment: ${escapeHTML(order.paymentStatus)}</p>
            </div>
        `).join("") || "No orders yet.";
}

async function applySeller() {
    try {
        const data = await api("/sellers/apply", {
            method: "POST",
            body: JSON.stringify({
                storeName: document.getElementById("storeName").value
            })
        });

        message("sellerMessage", data.message);
        await refreshUser();
    } catch (error) {
        message("sellerMessage", error.message);
    }
}

async function addProduct() {
    try {
        const data = await api("/products", {
            method: "POST",
            body: JSON.stringify({
                name: document.getElementById("productName").value,
                description: document.getElementById("description").value,
                price: Number(document.getElementById("price").value),
                stock: Number(document.getElementById("stock").value),
                image: document.getElementById("image").value,
                category: document.getElementById("category").value
            })
        });

        message("sellerMessage", data.message);
        await loadSellerProducts();
    } catch (error) {
        message("sellerMessage", error.message);
    }
}

async function loadSellerProducts() {
    const products = await api("/seller/products");

    document.getElementById("sellerProducts").innerHTML =
        products.map(p => `
            <div class="item">
                ${escapeHTML(p.name)} — ₹${p.price}
                <p>Stock: ${p.stock}</p>
                <p>${p.isApproved ? "Approved" : "Awaiting approval"}</p>
            </div>
        `).join("") || "No products yet.";
}

async function loadSellerOrders() {
    const orders = await api("/seller/orders");

    document.getElementById("sellerOrders").innerHTML =
        orders.map(o => `
            <div class="item">
                Order: ${escapeHTML(o.id)}
                <p>${o.items.map(i =>
                    escapeHTML(i.name) + " × " + i.quantity
                ).join(", ")}</p>
                <p>Status: ${escapeHTML(o.status)}</p>
            </div>
        `).join("") || "No orders yet.";
}

// CHECKOUT
async function checkout() {
    if (!cart.length) {
        alert("Your cart is empty.");
        return;
    }

    const address = document.getElementById("address").value.trim();

    if (!address) {
        alert("Enter your delivery address.");
        return;
    }

    try {
        await refreshUser();

        const payment = await api("/payments/create", {
            method: "POST",
            body: JSON.stringify({ items: cart, address })
        });

        const options = {
            key: payment.key,
            amount: payment.amount,
            currency: payment.currency,
            name: "MarketHub",
            description: "Marketplace purchase",
            order_id: payment.orderId,

            handler: async function(response) {
                try {
                    const result = await api("/payments/verify", {
                        method: "POST",
                        body: JSON.stringify(response)
                    });

                    cart = [];
                    saveCart();

                    alert(result.message);
                    await loadMyOrders();
                    showAccount();
                } catch (error) {
                    alert(
                        "Payment verification needs attention. " +
                        "Do not pay again until your order is checked. " +
                        error.message
                    );
                }
            },

            prefill: {
                name: currentUser.name,
                email: currentUser.email
            },

            theme: {
                color: "#172337"
            },

            modal: {
                ondismiss: function() {
                    alert("Checkout closed. Check your orders before retrying.");
                }
            }
        };

        const checkoutWindow = new Razorpay(options);

        checkoutWindow.on("payment.failed", function(response) {
            alert("Payment failed. " +
                (response.error?.description || "Please check your payment status."));
        });

        checkoutWindow.open();
    } catch (error) {
        alert(error.message);
    }
}

// ADMIN DASHBOARD
async function showAdmin() {
    hideAll();
    document.getElementById("admin").classList.remove("hidden");

    try {
        await refreshUser();

        if (currentUser.role !== "admin") {
            throw new Error("Admin permission required");
        }

        const [stats, users, orders, products] = await Promise.all([
            api("/admin/dashboard"),
            api("/admin/users"),
            api("/admin/orders"),
            api("/products")
        ]);

        document.getElementById("adminStats").innerHTML = `
            <div class="stat">Users: ${stats.users}</div>
            <div class="stat">Sellers: ${stats.sellers}</div>
            <div class="stat">Products: ${stats.products}</div>
            <div class="stat">Orders: ${stats.orders}</div>
            <div class="stat">Sales: ₹${stats.sales}</div>
        `;

        const applications = users.filter(
            u => u.sellerStatus === "pending"
        );

        document.getElementById("sellerApplications").innerHTML =
            applications.map(u => `
                <div class="item">
                    ${escapeHTML(u.name)} — ${escapeHTML(u.storeName)}
                    <button onclick="approveSeller('${u._id}', 'approved')">Approve</button>
                    <button onclick="approveSeller('${u._id}', 'rejected')">Reject</button>
                </div>
            `).join("") || "No pending applications.";

        document.getElementById("pendingProducts").innerHTML =
            products.map(p => `
                <div class="item">
                    ${escapeHTML(p.name)} — ₹${p.price}
                    <button onclick="approveProduct('${p._id}', true)">Approve</button>
                </div>
            `).join("") || "No products awaiting review.";

        document.getElementById("adminUsers").innerHTML =
            users.map(u => `
                <div class="item">
                    ${escapeHTML(u.name)} — ${escapeHTML(u.email)}
                    (${escapeHTML(u.role)})
                </div>
            `).join("");

        document.getElementById("adminOrders").innerHTML =
            orders.map(o => `
                <div class="item">
                    Order: ${escapeHTML(o._id)}
                    <p>Customer: ${escapeHTML(o.customer?.name || "Unknown")}</p>
                    <p>Amount: ₹${o.totalAmount}</p>
                    <p>Status: ${escapeHTML(o.status)}</p>
                    <button onclick="updateOrder('${o._id}', 'processing')">Processing</button>
                    <button onclick="updateOrder('${o._id}', 'shipped')">Shipped</button>
                    <button onclick="updateOrder('${o._id}', 'delivered')">Delivered</button>
                </div>
            `).join("");
    } catch (error) {
        document.getElementById("adminStats").textContent = error.message;
    }
}

async function approveSeller(id, status) {
    try {
        await api("/admin/sellers/" + id, {
            method: "PATCH",
            body: JSON.stringify({ status })
        });
        showAdmin();
    } catch (error) {
        alert(error.message);
    }
}

async function approveProduct(id, approved) {
    try {
        await api("/admin/products/" + id, {
            method: "PATCH",
            body: JSON.stringify({ approved })
        });
        showAdmin();
    } catch (error) {
        alert(error.message);
    }
}

async function updateOrder(id, status) {
    try {
        await api("/admin/orders/" + id, {
            method: "PATCH",
            body: JSON.stringify({ status })
        });
        showAdmin();
    } catch (error) {
        alert(error.message);
    }
}

document.getElementById("cartCount").textContent =
    cart.reduce((sum, item) => sum + item.quantity, 0);

showProducts();
