// Products Collection
var Products = Backbone.Collection.extend({
  model: Product,
  localStorage: new Backbone.LocalStorage("products"),

  initialize: function () {
    this.fetch();
  },

  parse: function (data) {
    // Convert localStorage data to array format for Backbone
    var models = [];
    for (var key in data) {
      if (data.hasOwnProperty(key)) {
        var model = data[key];
        if (!model.id) {
          model.id = key;
        }
        models.push(model);
      }
    }
    return models;
  },

  // Get total value of all products in stock
  getTotalInventoryValue: function () {
    return this.reduce(function (total, product) {
      return total + product.get("price") * product.get("stock");
    }, 0);
  },

  // Find products by name
  findByName: function (name) {
    return this.filter(function (product) {
      return (
        product.get("name").toLowerCase().indexOf(name.toLowerCase()) !== -1
      );
    });
  },
});

// Clients Collection
var Clients = Backbone.Collection.extend({
  model: Client,
  localStorage: new Backbone.LocalStorage("clients"),

  initialize: function () {
    this.fetch();
  },

  parse: function (data) {
    // Convert localStorage data to array format for Backbone
    var models = [];
    for (var key in data) {
      if (data.hasOwnProperty(key)) {
        var model = data[key];
        if (!model.id) {
          model.id = key;
        }
        models.push(model);
      }
    }
    return models;
  },

  // Find client by email
  findByEmail: function (email) {
    return this.findWhere({ email: email });
  },

  // Get all clients from a specific city
  findByCity: function (city) {
    return this.filter(function (client) {
      return client.get("city").toLowerCase() === city.toLowerCase();
    });
  },
});

// Cart Collection (for current shopping session)
var Cart = Backbone.Collection.extend({
  model: CartItem,

  // Get total items in cart
  getItemCount: function () {
    return this.reduce(function (count, item) {
      return count + item.get("quantity");
    }, 0);
  },

  // Get total price of cart
  getTotalPrice: function () {
    return this.reduce(function (total, item) {
      return total + item.get("price") * item.get("quantity");
    }, 0);
  },

  // Add item to cart (or update quantity if exists)
  addItem: function (product, quantity) {
    // Use product.get('id') with fallback to product.cid to ensure
    // a stable, unique identifier for both saved and unsaved products.
    var productId = product.get("id") || product.cid;
    var existingItem = this.findWhere({ productId: productId });

    if (existingItem) {
      var newQty = existingItem.get("quantity") + quantity;
      if (newQty > product.get("stock")) {
        return false; // Not enough stock
      }
      existingItem.set("quantity", newQty);
    } else {
      if (quantity > product.get("stock")) {
        return false; // Not enough stock
      }
      this.add({
        productId: productId,
        productName: product.get("name"),
        price: product.get("price"),
        quantity: quantity,
        image: product.get("image"),
      });
    }
    return true;
  },

  // Update item quantity
  updateItemQuantity: function (productId, quantity) {
    var item = this.findWhere({ productId: productId });
    if (item) {
      if (quantity <= 0) {
        this.remove(item);
      } else {
        item.set("quantity", quantity);
      }
    }
  },

  // Clear cart
  clearCart: function () {
    this.reset();
  },
});
