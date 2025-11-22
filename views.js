// Product Item View
var ProductItemView = Backbone.View.extend({
  tagName: "div",
  className: "product-item",
  template: _.template(`
        <div class="product-card">
            <div class="model-3d-container"></div>
            <h3><%= name %></h3>
            <p class="description"><%= description %></p>
            <p class="price">$<%= parseFloat(price).toFixed(2) %></p>
            <p class="stock">Stock: <span class="stock-count"><%= stock %></span></p>
            <div class="product-actions">
                <button class="btn-edit" data-id="<%= id %>">Edit</button>
                <button class="btn-delete" data-id="<%= id %>">Delete</button>
            </div>
        </div>
    `),

  events: {
    "click .btn-edit": "editProduct",
    "click .btn-delete": "deleteProduct",
  },

  initialize: function () {
    this.listenTo(this.model, "change", this.render);
    this.listenTo(this.model, "destroy", this.remove);
  },

  render: function () {
    this.$el.html(this.template(this.model.toJSON()));
    this.renderModel();
    return this;
  },

  renderModel: function () {
    var $container = this.$(".model-3d-container");
    $container.html(
      '<img src="' +
        this.model.get("image") +
        '" alt="' +
        this.model.get("name") +
        '" class="product-image">'
    );
  },

  extractModelId: function (url) {
    var match = url.match(/models\/([a-zA-Z0-9]+)/);
    return match ? match[1] : null;
  },

  editProduct: function () {
    app.editProduct(this.model);
  },

  deleteProduct: function () {
    var self = this;
    app.showConfirm(
      "Delete Product",
      "Are you sure you want to delete this product?",
      function () {
        self.model.destroy();
      },
      function () {
        // Cancel: do nothing
      }
    );
  },
});

// Products List View
var ProductsListView = Backbone.View.extend({
  el: "#products-list",

  initialize: function (options) {
    this.collection = options.collection;
    this.listenTo(this.collection, "add", this.addOne);
    this.listenTo(this.collection, "reset", this.render);
    this.render();
  },

  render: function () {
    this.$el.empty();
    if (this.collection.length === 0) {
    } else {
      this.collection.each(this.addOne, this);
    }
    return this;
  },

  addOne: function (product) {
    // Remove any existing empty-message placeholder before appending
    this.$(".empty-message").remove();
    var view = new ProductItemView({ model: product });
    this.$el.append(view.render().el);
  },
});

// Storefront Product View
var StorefrontProductView = Backbone.View.extend({
  tagName: "div",
  className: "storefront-product-card",
  template: _.template(`
        <div class="model-3d-container-sf"></div>
        <h4><%= name %></h4>
        <p class="sf-description"><%= description %></p>
        <p class="sf-price">$<%= parseFloat(price).toFixed(2) %></p>
        <p class="sf-stock">Stock: <span class="sf-stock-count"><%= stock %></span></p>
        <div class="add-to-cart-form">
            <div class="sf-qty-controls">
              <button class="btn-qty-minus-sf" data-id="<%= id %>">−</button>
              <input type="number" class="qtyinput" value="1" min="1" max="<%= stock %>" disabled>
              <button class="btn-qty-plus-sf" data-id="<%= id %>">+</button>
              <button class="btn-add-to-cart" data-id="<%= id %>" <%= stock === 0 ? 'disabled' : '' %>>
                <%= stock === 0 ? 'Out of Stock' : 'Add to Cart' %>
              </button>
            </div>
            
        </div>
    `),

  events: {
    "click .btn-qty-minus-sf": "decreaseQtyBeforeCart",
    "click .btn-qty-plus-sf": "increaseQtyBeforeCart",
    "click .btn-add-to-cart": "addToCart",
  },

  initialize: function () {
    this.listenTo(this.model, "change", this.render);
  },

  render: function () {
    this.$el.html(this.template(this.model.toJSON()));
    this.renderModel();
    return this;
  },

  renderModel: function () {
    var $container = this.$(".model-3d-container-sf");
    $container.html(
      '<img src="' +
        this.model.get("image") +
        '" alt="' +
        this.model.get("name") +
        '" class="sf-product-image">'
    );
  },

  addToCart: function (e) {
    var quantity = parseInt(this.$(".qtyinput").val());
    if (app.cart.addItem(this.model, quantity)) {
      app.showNotification("Success", "Added to cart!", "success");
      app.updateCartDisplay();
    } else {
      app.showNotification("Error", "Not enough stock!", "error");
    }
  },

  increaseQtyBeforeCart: function (e) {
    e.preventDefault();
    var currentQty = parseInt(this.$(".qtyinput").val());
    var maxStock = this.model.get("stock");
    if (currentQty < maxStock) {
      this.$(".qtyinput").val(currentQty + 1);
    }
  },

  decreaseQtyBeforeCart: function (e) {
    e.preventDefault();
    var currentQty = parseInt(this.$(".qtyinput").val());
    if (currentQty > 1) {
      this.$(".qtyinput").val(currentQty - 1);
    }
  },
});

// Storefront View
var StorefrontView = Backbone.View.extend({
  el: "#storefront-products",

  initialize: function (options) {
    this.collection = options.collection;
    this.listenTo(this.collection, "add change remove", this.render);
    this.render();
  },

  render: function () {
    this.$el.empty();
    if (this.collection.length === 0) {
      this.$el.append('<p class="empty-message">No products available.</p>');
    } else {
      this.collection.each(function (product) {
        var view = new StorefrontProductView({ model: product });
        this.$el.append(view.render().el);
      }, this);
    }
    return this;
  },
});

// Cart Item View
var CartItemView = Backbone.View.extend({
  tagName: "div",
  className: "cart-item",
  template: _.template(`
        <div class="cart-item-content">
            <button class="btn-remove" data-id="<%= productId %>">X</button>
            <img src="<%= image %>" alt="<%= productName %>">
            <div class="cart-item-info">
                <h5><%= productName %></h5>
                <p>Price: $<%= parseFloat(price).toFixed(2) %></p>
            </div>
            <div class="cart-item-actions">
                <label class="qtylabel">Qty: 
                    <div class="qty-controls">
                      <button class="btn-qty-minus" data-id="<%= productId %>">−</button>
                      <input type="number" class="qty-input" value="<%= quantity %>" min="1" disabled>
                      <button class="btn-qty-plus" data-id="<%= productId %>">+</button>
                    </div>
                </label>
                <div class="cart-item-footer">
                  <p class="item-total">Total= $<%= (price * quantity).toFixed(2) %></p>
                </div>
            </div>
        </div>
    `),

  events: {
    "click .btn-qty-minus": "decreaseQuantity",
    "click .btn-qty-plus": "increaseQuantity",
    "click .btn-remove": "removeItem",
  },

  initialize: function () {
    this.listenTo(this.model, "change", this.render);
  },

  render: function () {
    this.$el.html(this.template(this.model.toJSON()));
    return this;
  },

  increaseQuantity: function (e) {
    e.preventDefault();
    var currentQty = parseInt(this.$(".qty-input").val());
    var newQty = currentQty + 1;
    app.cart.updateItemQuantity(this.model.get("productId"), newQty);
    app.updateCartDisplay();
  },

  decreaseQuantity: function (e) {
    e.preventDefault();
    var currentQty = parseInt(this.$(".qty-input").val());
    if (currentQty > 1) {
      var newQty = currentQty - 1;
      app.cart.updateItemQuantity(this.model.get("productId"), newQty);
      app.updateCartDisplay();
    }
  },

  removeItem: function () {
    this.model.destroy();
    app.updateCartDisplay();
  },
});

// Cart List View
var CartListView = Backbone.View.extend({
  el: "#cart-items",

  initialize: function (options) {
    this.collection = options.collection;
    this.listenTo(this.collection, "add remove reset", this.render);
    this.render();
  },

  render: function () {
    this.$el.empty();
    if (this.collection.length === 0) {
      this.$el.append('<p class="empty-message">Your cart is empty.</p>');
    } else {
      this.collection.each(function (item) {
        var view = new CartItemView({ model: item });
        this.$el.append(view.render().el);
      }, this);
    }
    return this;
  },
});

// Client Item View
var ClientItemView = Backbone.View.extend({
  tagName: "div",
  className: "client-item",
  template: _.template(`
        <div class="client-card">
            <h3><%= name %></h3>
            <p><strong>Email:</strong> <%= email %></p>
            <p><strong>Phone:</strong> <%= phone %></p>
            <p><strong>Address:</strong> <%= address %>, <%= city %> <%= zip %></p>
            <p><strong>Card:</strong> ****-****-****-<%= card %></p>
            <div class="client-actions">
                <button class="btn-edit" data-id="<%= id %>">Edit</button>
                <button class="btn-delete" data-id="<%= id %>">Delete</button>
            </div>
        </div>
    `),

  events: {
    "click .btn-edit": "editClient",
    "click .btn-delete": "deleteClient",
  },

  initialize: function () {
    this.listenTo(this.model, "change", this.render);
    this.listenTo(this.model, "destroy", this.remove);
  },

  render: function () {
    this.$el.html(this.template(this.model.toJSON()));
    return this;
  },

  editClient: function () {
    app.editClient(this.model);
  },

  deleteClient: function () {
    var self = this;
    app.showConfirm(
      "Delete Client",
      "Are you sure you want to delete this client?",
      function () {
        self.model.destroy();
      },
      function () {
        // Cancel: do nothing
      }
    );
  },
});

// Clients List View
var ClientsListView = Backbone.View.extend({
  el: "#clients-list",

  initialize: function (options) {
    this.collection = options.collection;
    this.listenTo(this.collection, "add", this.addOne);
    this.listenTo(this.collection, "reset", this.render);
    this.render();
  },

  render: function () {
    this.$el.empty();
    if (this.collection.length === 0) {
      this.$el.append(
        '<p class="empty-message">No clients registered yet.</p>'
      );
    } else {
      this.collection.each(this.addOne, this);
    }
    return this;
  },

  addOne: function (client) {
    // Remove any existing empty-message placeholder before appending
    this.$(".empty-message").remove();
    var view = new ClientItemView({ model: client });
    this.$el.append(view.render().el);
  },
});
