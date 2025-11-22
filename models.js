// Product Model
var Product = Backbone.Model.extend({
  defaults: {
    name: "Untitled",
    price: 0,
    description: "",
    image: "https://via.placeholder.com/250x200?text=No+Image",
    modelUrl: "",
    stock: 0,
    id: null,
  },

  validate: function (attrs) {
    if (!attrs.name || attrs.name.trim() === "") {
      return "Product name is required";
    }
    if (attrs.price < 0) {
      return "Price cannot be negative";
    }
    if (attrs.stock < 0) {
      return "Stock cannot be negative";
    }
  },
});

// Client Model
var Client = Backbone.Model.extend({
  defaults: {
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    zip: "",
    card: "",
    id: null,
  },

  validate: function (attrs) {
    if (!attrs.name || attrs.name.trim() === "") {
      return "Client name is required";
    }
    if (!attrs.email || attrs.email.trim() === "") {
      return "Email is required";
    }
    if (!attrs.phone || attrs.phone.trim() === "") {
      return "Phone number is required";
    }
    if (!attrs.address || attrs.address.trim() === "") {
      return "Address is required";
    }
    if (!attrs.card || attrs.card.trim() === "") {
      return "Card details are required";
    }
    // Simple email validation
    var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(attrs.email)) {
      return "Invalid email format";
    }
  },
});

// Cart Item Model (for purchases)
var CartItem = Backbone.Model.extend({
  defaults: {
    productId: null,
    productName: "",
    price: 0,
    quantity: 1,
    image: "",
  },
});
