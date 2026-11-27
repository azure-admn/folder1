
let products = JSON.parse(localStorage.getItem("products")) || [
    {
        id: 1,
        name: "Smartphone",
        price: 14999,
        category: "Electronics",
        image: "https://placehold.co/300x200?text=Smartphone"
    },
    {
        id: 2,
        name: "Headphones",
        price: 1999,
        category: "Electronics",
        image: "https://placehold.co/300x200?text=Headphones"
    },
    {
        id: 3,
        name: "Men T-Shirt",
        price: 599,
        category: "Fashion",
        image: "https://placehold.co/300x200?text=T-Shirt"
    },
    {
        id: 4,
        name: "Watch",
        price: 2499,
        category: "Accessories",
        image: "https://placehold.co/300x200?text=Watch"
    },
    {
        id: 5,
        name: "Home Lamp",
        price: 899,
        category: "Home",
        image: "https://placehold.co/300x200?text=Lamp"
    }
];

let cart = JSON.parse(localStorage.getItem("cart")) || [];
let currentUser = JSON.parse(localStorage.getItem("user")) || null;

function saveData() {
    localStorage.setItem("products", JSON.stringify(products));
    localStorage.setItem("cart", JSON.stringify(cart));
}

function displayProducts(items = products) {
    const list = document.getElementById("productList");
    list.innerHTML = "";

    items.forEach(product => {
        list.innerHTML += `
            <div class="product">
                <img src="${product.image}"
                     alt="${product.name}"
                     onerror="this.src='https://placehold.co/300x200?text=Product'">
                <h3>${product.name}</h3>
                <p>${product.category}</p>
                <p class="price">₹${product.price}</p>
                <button onclick="addToCart(${product.id})">
                    Add to Cart
                </button>
            </div>
        `;
    });
}

function filterCategory(category) {
    const filtered = category === "All"
        ? products
        : products.filter(p => p.category === category);

    displayProducts(filtered);
}

document.getElementById("search").addEventListener("input", function() {
    const keyword = this.value.toLowerCase();

    const filtered = products.filter(p =>
        p.name.toLowerCase().includes(keyword) ||
        p.category.toLowerCase().includes(keyword)
    );

    displayProducts(filtered);
});

function addToCart(id) {
    const product = products.find(p => p.id === id);
    if (!product) return;

    const existing = cart.find(item => item.id === id);

    if (existing) {
        existing.quantity++;
    } else {
        cart.push({...product, quantity: 1});
    }

    saveData();
    updateCart();
    alert("Product added to cart!");
}

function updateCart() {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);

    document.getElementById("cartCount").innerText = count;

    const cartItems = document.getElementById("cartItems");
    cartItems.innerHTML = "";

    cart.forEach(item => {
        cartItems.innerHTML += `
            <div class="cart-item">
                <span>${item.name} - ₹${item.price}</span>
                <span>
                    <button onclick="changeQuantity(${item.id}, -1)">-</button>
                    ${item.quantity}
                    <button onclick="changeQuantity(${item.id}, 1)">+</button>
                    <button onclick="removeItem(${item.id})">Remove</button>
                </span>
            </div>
        `;
    });

    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity, 0
    );

    document.getElementById("cartTotal").innerText =
        "Total: ₹" + total;
}

function changeQuantity(id, amount) {
    const item = cart.find(p => p.id === id);
    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {
        cart = cart.filter(p => p.id !== id);
    }

    saveData();
    updateCart();
}

function removeItem(id) {
    cart = cart.filter(p => p.id !== id);
    saveData();
    updateCart();
}

function hideSections() {
    document.querySelectorAll(".container").forEach(section => {
        section.classList.add("hidden");
    });

    document.getElementById("products").classList.remove("hidden");
    window.scrollTo(0, 0);
}

function showCart() {
    hideSections();
    document.getElementById("cartSection").classList.remove("hidden");
}

function showLogin() {
    hideSections();
    document.getElementById("loginSection").classList.remove("hidden");
}

function showAdmin() {
    hideSections();
    document.getElementById("adminSection").classList.remove("hidden");
}

function login() {
    const name = document.getElementById("username").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    if (!name || !email || password.length < 6) {
        document.getElementById("loginMessage").innerText =
            "Enter your name, valid email and password (minimum 6 characters).";
        return;
    }

    currentUser = {name, email};

    localStorage.setItem("user", JSON.stringify(currentUser));

    document.getElementById("loginMessage").innerText =
        "Welcome " + name + "! Login demo successful.";
}

function checkout() {
    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    hideSections();
    document.getElementById("checkoutSection").classList.remove("hidden");
}

document.getElementById("checkoutForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const name = document.getElementById("customerName").value;
    const phone = document.getElementById("customerPhone").value;
    const address = document.getElementById("customerAddress").value;
    const payment = document.getElementById("paymentMethod").value;

    if (!/^\d{10}$/.test(phone)) {
        alert("Enter a valid 10-digit phone number.");
        return;
    }

    const orderId = "ORD" + Date.now();
    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity, 0
    );

    const order = {
        orderId,
        name,
        phone,
        address,
        payment,
        total,
        items: cart,
        date: new Date().toISOString()
    };

    const orders = JSON.parse(localStorage.getItem("orders")) || [];
    orders.push(order);
    localStorage.setItem("orders", JSON.stringify(orders));

    cart = [];
    saveData();
    updateCart();

    hideSections();

    document.getElementById("orderSection").classList.remove("hidden");
    document.getElementById("orderMessage").innerText =
        "Order ID: " + orderId +
        " | Total: ₹" + total +
        " | Payment: " + payment;
});

function addProduct() {
    const name = document.getElementById("newName").value.trim();
    const price = Number(document.getElementById("newPrice").value);
    const image = document.getElementById("newImage").value.trim();
    const category = document.getElementById("newCategory").value;

    if (!name || !Number.isFinite(price) || price <= 0 || !image) {
        document.getElementById("adminMessage").innerText =
            "Please enter valid product details and an image URL.";
        return;
    }

    const newProduct = {
        id: Date.now(),
        name,
        price,
        image,
        category
    };

    products.push(newProduct);
    saveData();
    displayProducts();

    document.getElementById("adminMessage").innerText =
        "Product added successfully!";

    document.getElementById("newName").value = "";
    document.getElementById("newPrice").value = "";
    document.getElementById("newImage").value = "";
}

displayProducts();
updateCart();
