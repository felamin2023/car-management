// Main App Object
var app = {
  // Initialize collections
  products: new Products(),
  clients: new Clients(),
  cart: new Cart(),

  // Views
  productsListView: null,
  storefrontView: null,
  cartListView: null,
  clientsListView: null,

  // Current editing product
  currentEditingProduct: null,
  currentEditingClient: null,

  // Notification IDs for auto-hide
  notificationTimeout: null,

  // Show modal dialog
  showModal: function (title, message) {
    $("#modal-title").text(title);
    $("#modal-message").text(message);
    // Default modal as simple informational dialog (only OK)
    $("#modal-btn-cancel").hide().off("click");
    $("#modal-btn-ok")
      .off("click")
      .on("click", function () {
        app.closeModal();
      });
    $("#modal-dialog").show();
  },

  // Close modal dialog
  closeModal: function () {
    $("#modal-dialog").hide();
  },

  // Show confirmation modal with callbacks
  showConfirm: function (title, message, onConfirm, onCancel) {
    $("#modal-title").text(title);
    $("#modal-message").text(message);
    // Show Cancel and attach handlers
    $("#modal-btn-cancel")
      .show()
      .off("click")
      .on("click", function () {
        if (onCancel && typeof onCancel === "function") {
          onCancel();
        }
        app.closeModal();
      });
    $("#modal-btn-ok")
      .off("click")
      .on("click", function () {
        // Close modal first so further modals can be opened by onConfirm
        app.closeModal();
        if (onConfirm && typeof onConfirm === "function") {
          onConfirm();
        }
      });
    $("#modal-dialog").show();
  },

  // Show client selector modal: choose existing client or create a new one
  showClientSelector: function (summary, onSelect, onCancel) {
    // Allow calling with (onSelect, onCancel) signature - shift args
    if (typeof summary === "function") {
      onCancel = onSelect;
      onSelect = summary;
      summary = null;
    }
    var self = this;
    var html = '<div class="client-selector">';
    if (summary) {
      html +=
        '<div class="order-summary" style="margin-bottom:10px; font-size: 14px;">' +
        _.escape(summary).replace(/\n/g, "<br/>") +
        "</div>";
    }
    // If we have clients, render select
    if (this.clients && this.clients.length > 0) {
      html += '<div id="modal-existing-client-wrapper">';
      html +=
        '<label id="modal-client-existing-label" for="modal-client-select">Choose an existing client:</label>';
      html +=
        '<select id="modal-client-select" class="modal-input modal-select">';
      this.clients.each(function (client) {
        html +=
          '<option value="' +
          (client.id || client.get("id")) +
          '">' +
          _.escape(client.get("name")) +
          " - " +
          _.escape(client.get("email")) +
          "</option>";
      });
      html += "</select>";
      html += "</div>";
    } else {
      html +=
        "<p>No clients registered yet. Please create a new client below.</p>";
    }

    html += '<div style="margin-top:10px;">';
    html +=
      '<button id="modal-btn-new-client" class="modal-btn modal-btn-secondary" type="button">Create New Client</button>';
    html += "</div>";

    // New client form (hidden by default)
    html +=
      '<div id="modal-new-client-form" style="display:none; margin-top:12px;">';
    html +=
      '<input id="modal-client-name" placeholder="Full Name" style="width:100%; margin-bottom:6px;">';
    html +=
      '<input id="modal-client-email" placeholder="Email" style="width:100%; margin-bottom:6px;">';
    html +=
      '<input id="modal-client-phone" placeholder="Phone" style="width:100%; margin-bottom:6px;">';
    html +=
      '<input id="modal-client-address" placeholder="Address" style="width:100%; margin-bottom:6px;">';
    html +=
      '<input id="modal-client-city" placeholder="City" style="width:100%; margin-bottom:6px;">';
    html +=
      '<input id="modal-client-zip" placeholder="ZIP" style="width:100%; margin-bottom:6px;">';
    html +=
      '<input id="modal-client-card" placeholder="Card Last 4" style="width:100%; margin-bottom:6px;">';
    html +=
      '<div id="modal-client-error" style="color:#c0392b; font-weight:bold; display:none; margin-top:6px;"></div>';
    html += "</div>";

    html += "</div>";

    $("#modal-title").text("Select or Create Client");
    $("#modal-message").html(html);

    // Show cancel and hook handlers
    $("#modal-btn-cancel")
      .show()
      .off("click")
      .on("click", function () {
        $("#modal-new-client-form").hide();
        if (onCancel && typeof onCancel === "function") onCancel();
        self.closeModal();
      });

    // Toggle new client form - switch between new client form and existing client select
    $("#modal-btn-new-client")
      .off("click")
      .on("click", function () {
        var newFormVisible = $("#modal-new-client-form").is(":visible");
        if (!newFormVisible) {
          // Show new-client form, hide existing client select
          $("#modal-client-error").hide();
          $("#modal-existing-client-wrapper").hide();
          $("#modal-new-client-form").show();
          $(this).text("Use Existing Client");
        } else {
          // Hide new-client form, show existing client select
          $("#modal-client-error").hide();
          $("#modal-new-client-form").hide();
          $("#modal-existing-client-wrapper").show();
          $(this).text("Create New Client");
        }
      });

    // If no clients exist, show the new client form by default and hide the toggle
    if (!this.clients || this.clients.length === 0) {
      $("#modal-existing-client-wrapper").hide();
      $("#modal-new-client-form").show();
      $("#modal-btn-new-client").hide();
    }

    $("#modal-btn-ok")
      .off("click")
      .on("click", function () {
        var newFormVisible = $("#modal-new-client-form").is(":visible");
        if (newFormVisible) {
          var clientData = {
            name: $("#modal-client-name").val(),
            email: $("#modal-client-email").val(),
            phone: $("#modal-client-phone").val(),
            address: $("#modal-client-address").val(),
            city: $("#modal-client-city").val(),
            zip: $("#modal-client-zip").val(),
            card: $("#modal-client-card").val(),
          };
          var tempClient = new Client(clientData);
          if (!tempClient.isValid()) {
            var err =
              tempClient.validationError || "Please fill required fields.";
            $("#modal-client-error").text(err).show();
            return;
          }
          // Create the client via collection
          var created = self.clients.create(clientData);
          if (created === false) {
            $("#modal-client-error")
              .text("Failed to create client locally.")
              .show();
            return;
          }
          // Success
          self.showNotification(
            "Success",
            "Client created successfully",
            "success"
          );
          if (onSelect && typeof onSelect === "function") onSelect(created);
          self.closeModal();
        } else {
          var selectedId = $("#modal-client-select").val();
          var selectedClient = self.clients.get(selectedId);
          if (!selectedClient) {
            $("#modal-client-error")
              .text("Please select a valid client or create a new one.")
              .show();
            return;
          }
          if (onSelect && typeof onSelect === "function")
            onSelect(selectedClient);
          self.closeModal();
        }
      });

    $("#modal-dialog").show();
  },

  // Show notification
  showNotification: function (title, message, type) {
    type = type || "info"; // info, success, error, warning
    var icons = {
      success: "✓",
      error: "✕",
      warning: "⚠",
      info: "ℹ",
    };

    var notification = $('<div class="notification ' + type + '">').html(
      '<div class="notification-icon">' +
        icons[type] +
        "</div>" +
        '<div class="notification-content">' +
        '<div class="notification-title">' +
        title +
        "</div>" +
        '<div class="notification-message">' +
        message +
        "</div>" +
        "</div>" +
        "<div class=\"notification-close\" onclick=\"$(this).closest('.notification').addClass('hide').delay(300).remove();\">×</div>"
    );

    $("#notification-container").append(notification);

    // Auto-hide after 5 seconds
    setTimeout(function () {
      notification.addClass("hide").delay(300).remove();
    }, 5000);
  },

  // Clear error messages
  clearErrors: function (formType) {
    var prefix = formType === "product" ? "product" : "client";
    $("[id^='" + prefix + "-'][id$='-error']")
      .removeClass("show")
      .text("");
    $("#" + prefix + "-form input, #" + prefix + "-form textarea").removeClass(
      "error"
    );
  },

  // Show error message
  showError: function (fieldId, message) {
    $("#" + fieldId).addClass("error");
    $("#" + fieldId + "-error")
      .text(message)
      .addClass("show");
  },

  // Validate product form
  validateProductForm: function () {
    this.clearErrors("product");
    var isValid = true;

    var name = $("#product-name").val().trim();
    if (!name) {
      this.showError("product-name", "Car model name is required");
      isValid = false;
    } else if (name.length < 3) {
      this.showError(
        "product-name",
        "Car model name must be at least 3 characters"
      );
      isValid = false;
    }

    var price = parseFloat($("#product-price").val());
    if (isNaN(price) || price === "") {
      this.showError("product-price", "Price is required");
      isValid = false;
    } else if (price < 0) {
      this.showError("product-price", "Price cannot be negative");
      isValid = false;
    } else if (price > 10000000) {
      this.showError("product-price", "Price exceeds maximum limit");
      isValid = false;
    }

    var description = $("#product-description").val().trim();
    if (!description) {
      this.showError("product-description", "Description is required");
      isValid = false;
    } else if (description.length < 10) {
      this.showError(
        "product-description",
        "Description must be at least 10 characters"
      );
      isValid = false;
    }

    var fileInput = document.getElementById("product-image");
    if (
      !this.currentEditingProduct &&
      (!fileInput.files || !fileInput.files[0])
    ) {
      this.showError("product-image", "Please select a car image");
      isValid = false;
    }

    var stock = parseInt($("#product-stock").val());
    if (isNaN(stock) || stock === "") {
      this.showError("product-stock", "Stock quantity is required");
      isValid = false;
    } else if (stock < 0) {
      this.showError("product-stock", "Stock cannot be negative");
      isValid = false;
    } else if (stock > 10000) {
      this.showError("product-stock", "Stock exceeds maximum limit");
      isValid = false;
    }

    return isValid;
  },

  // Validate client form
  validateClientForm: function () {
    this.clearErrors("client");
    var isValid = true;

    var name = $("#client-name").val().trim();
    if (!name) {
      this.showError("client-name", "Full name is required");
      isValid = false;
    } else if (name.length < 3) {
      this.showError("client-name", "Name must be at least 3 characters");
      isValid = false;
    } else if (!/^[a-zA-Z\s]+$/.test(name)) {
      this.showError("client-name", "Name can only contain letters and spaces");
      isValid = false;
    }

    var email = $("#client-email").val().trim();
    if (!email) {
      this.showError("client-email", "Email is required");
      isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.showError("client-email", "Please enter a valid email address");
      isValid = false;
    }

    var phone = $("#client-phone").val().trim();
    if (!phone) {
      this.showError("client-phone", "Phone number is required");
      isValid = false;
    } else if (!/^\d{10,}$/.test(phone.replace(/\D/g, ""))) {
      this.showError(
        "client-phone",
        "Phone number must contain at least 10 digits"
      );
      isValid = false;
    }

    var address = $("#client-address").val().trim();
    if (!address) {
      this.showError("client-address", "Street address is required");
      isValid = false;
    } else if (address.length < 5) {
      this.showError("client-address", "Address must be at least 5 characters");
      isValid = false;
    }

    var city = $("#client-city").val().trim();
    if (!city) {
      this.showError("client-city", "City is required");
      isValid = false;
    } else if (city.length < 2) {
      this.showError("client-city", "City must be at least 2 characters");
      isValid = false;
    }

    var zip = $("#client-zip").val().trim();
    if (!zip) {
      this.showError("client-zip", "ZIP code is required");
      isValid = false;
    } else if (!/^\d{5,}$/.test(zip.replace(/\D/g, ""))) {
      this.showError("client-zip", "ZIP code must contain at least 5 digits");
      isValid = false;
    }

    var card = $("#client-card").val().trim();
    if (!card) {
      this.showError("client-card", "Card number is required");
      isValid = false;
    } else if (!/^\d{4}$/.test(card)) {
      this.showError("client-card", "Please enter the last 4 digits of card");
      isValid = false;
    }

    return isValid;
  },

  // Initialize the application
  init: function () {
    // Initialize views
    this.productsListView = new ProductsListView({ collection: this.products });
    this.storefrontView = new StorefrontView({ collection: this.products });
    this.cartListView = new CartListView({ collection: this.cart });
    this.clientsListView = new ClientsListView({ collection: this.clients });

    // Setup event handlers
    this.setupEventHandlers();

    // Load sample data if empty
    if (this.products.length === 0) {
      this.loadSampleData();
    }
  },

  // Setup event handlers
  setupEventHandlers: function () {
    // Product form submission
    $("#product-form").on("submit", _.bind(this.handleProductSubmit, this));

    // Client form submission
    $("#client-form").on("submit", _.bind(this.handleClientSubmit, this));

    // Real-time validation for product form
    $("#product-name").on("input", _.bind(this.validateProductName, this));
    $("#product-price").on("input", _.bind(this.validateProductPrice, this));
    $("#product-description").on(
      "input",
      _.bind(this.validateProductDescription, this)
    );
    $("#product-image").on("change", _.bind(this.validateProductImage, this));
    $("#product-stock").on("input", _.bind(this.validateProductStock, this));

    // Real-time validation for client form
    $("#client-name").on("input", _.bind(this.validateClientName, this));
    $("#client-email").on("input", _.bind(this.validateClientEmail, this));
    $("#client-phone").on("input", _.bind(this.validateClientPhone, this));
    $("#client-address").on("input", _.bind(this.validateClientAddress, this));
    $("#client-city").on("input", _.bind(this.validateClientCity, this));
    $("#client-zip").on("input", _.bind(this.validateClientZip, this));
    $("#client-card").on("input", _.bind(this.validateClientCard, this));

    // Initialize with products view
    this.showView("products");
  },

  // Product field validators
  validateProductName: function () {
    var name = $("#product-name").val().trim();
    if (!name) {
      this.showError("product-name", "Car model name is required");
    } else if (name.length < 3) {
      this.showError(
        "product-name",
        "Car model name must be at least 3 characters"
      );
    } else {
      this.clearFieldError("product-name");
    }
  },

  validateProductPrice: function () {
    var price = parseFloat($("#product-price").val());
    if ($("#product-price").val() === "") {
      this.showError("product-price", "Price is required");
    } else if (isNaN(price)) {
      this.showError("product-price", "Price must be a valid number");
    } else if (price < 0) {
      this.showError("product-price", "Price cannot be negative");
    } else if (price > 10000000) {
      this.showError("product-price", "Price exceeds maximum limit");
    } else {
      this.clearFieldError("product-price");
    }
  },

  validateProductDescription: function () {
    var description = $("#product-description").val().trim();
    if (!description) {
      this.showError("product-description", "Description is required");
    } else if (description.length < 10) {
      this.showError(
        "product-description",
        "Description must be at least 10 characters"
      );
    } else {
      this.clearFieldError("product-description");
    }
  },

  validateProductImage: function () {
    var fileInput = document.getElementById("product-image");
    if (
      !this.currentEditingProduct &&
      (!fileInput.files || !fileInput.files[0])
    ) {
      this.showError("product-image", "Please select a car image");
    } else {
      this.clearFieldError("product-image");
      // Show image preview
      if (fileInput.files && fileInput.files[0]) {
        var reader = new FileReader();
        reader.onload = function (e) {
          $("#image-preview").attr("src", e.target.result);
          $("#image-preview-container").show();
        };
        reader.readAsDataURL(fileInput.files[0]);
      }
    }
  },

  validateProductStock: function () {
    var stock = parseInt($("#product-stock").val());
    if ($("#product-stock").val() === "") {
      this.showError("product-stock", "Stock quantity is required");
    } else if (isNaN(stock)) {
      this.showError("product-stock", "Stock must be a valid number");
    } else if (stock < 0) {
      this.showError("product-stock", "Stock cannot be negative");
    } else if (stock > 10000) {
      this.showError("product-stock", "Stock exceeds maximum limit");
    } else {
      this.clearFieldError("product-stock");
    }
  },

  // Client field validators
  validateClientName: function () {
    var name = $("#client-name").val().trim();
    if (!name) {
      this.showError("client-name", "Full name is required");
    } else if (name.length < 3) {
      this.showError("client-name", "Name must be at least 3 characters");
    } else if (!/^[a-zA-Z\s]+$/.test(name)) {
      this.showError("client-name", "Name can only contain letters and spaces");
    } else {
      this.clearFieldError("client-name");
    }
  },

  validateClientEmail: function () {
    var email = $("#client-email").val().trim();
    if (!email) {
      this.showError("client-email", "Email is required");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.showError("client-email", "Please enter a valid email address");
    } else {
      this.clearFieldError("client-email");
    }
  },

  validateClientPhone: function () {
    var phone = $("#client-phone").val().trim();
    if (!phone) {
      this.showError("client-phone", "Phone number is required");
    } else if (!/^\d{10,}$/.test(phone.replace(/\D/g, ""))) {
      this.showError(
        "client-phone",
        "Phone number must contain at least 10 digits"
      );
    } else {
      this.clearFieldError("client-phone");
    }
  },

  validateClientAddress: function () {
    var address = $("#client-address").val().trim();
    if (!address) {
      this.showError("client-address", "Street address is required");
    } else if (address.length < 5) {
      this.showError("client-address", "Address must be at least 5 characters");
    } else {
      this.clearFieldError("client-address");
    }
  },

  validateClientCity: function () {
    var city = $("#client-city").val().trim();
    if (!city) {
      this.showError("client-city", "City is required");
    } else if (city.length < 2) {
      this.showError("client-city", "City must be at least 2 characters");
    } else {
      this.clearFieldError("client-city");
    }
  },

  validateClientZip: function () {
    var zip = $("#client-zip").val().trim();
    if (!zip) {
      this.showError("client-zip", "ZIP code is required");
    } else if (!/^\d{5,}$/.test(zip.replace(/\D/g, ""))) {
      this.showError("client-zip", "ZIP code must contain at least 5 digits");
    } else {
      this.clearFieldError("client-zip");
    }
  },

  validateClientCard: function () {
    var card = $("#client-card").val().trim();
    if (!card) {
      this.showError("client-card", "Card number is required");
    } else if (!/^\d{4}$/.test(card)) {
      this.showError("client-card", "Please enter the last 4 digits of card");
    } else {
      this.clearFieldError("client-card");
    }
  },

  // Clear single field error
  clearFieldError: function (fieldId) {
    $("#" + fieldId).removeClass("error");
    $("#" + fieldId + "-error")
      .removeClass("show")
      .text("");
  },

  // Handle product form submission
  handleProductSubmit: function (e) {
    e.preventDefault();

    // Validate before processing
    if (!this.validateProductForm()) {
      this.showNotification(
        "Validation Error",
        "Please correct the errors in the form",
        "error"
      );
      return;
    }

    var self = this;
    var productId = $("#product-id").val();
    var fileInput = document.getElementById("product-image");
    var file = fileInput.files[0];

    var handleProductData = function (imageData) {
      var productData = {
        name: $("#product-name").val(),
        price: parseFloat($("#product-price").val()),
        description: $("#product-description").val(),
        image: imageData,
        stock: parseInt($("#product-stock").val()),
      };

      // Check if updating or adding
      if (self.currentEditingProduct) {
        // Update existing product - use the stored reference
        self.currentEditingProduct.set(productData);
        self.currentEditingProduct.save();
        self.showNotification(
          "Success",
          "Product updated successfully!",
          "success"
        );
      } else {
        // Add new product via collection.create so it is saved and added in one step
        var created = self.products.create(productData);
        if (created === false) {
          self.showNotification(
            "Error",
            "Failed to save product locally. You may have exceeded local storage quota.",
            "error"
          );
        } else {
          self.showNotification(
            "Success",
            "Product added successfully!",
            "success"
          );
        }
      }

      self.currentEditingProduct = null;
      self.resetProductForm();
    };

    if (file) {
      // Read the file as data URL
      var reader = new FileReader();
      reader.onload = function (e) {
        handleProductData(e.target.result);
      };
      reader.readAsDataURL(file);
    } else if (this.currentEditingProduct) {
      // For updates without new image, proceed with existing image
      handleProductData(this.currentEditingProduct.get("image"));
    } else {
      this.showNotification("Error", "Please select an image file", "error");
    }
  },

  // Handle client form submission
  handleClientSubmit: function (e) {
    e.preventDefault();

    // Validate before processing
    if (!this.validateClientForm()) {
      this.showNotification(
        "Validation Error",
        "Please correct the errors in the form",
        "error"
      );
      return;
    }

    var clientId = $("#client-id").val();
    var clientData = {
      name: $("#client-name").val(),
      email: $("#client-email").val(),
      phone: $("#client-phone").val(),
      address: $("#client-address").val(),
      city: $("#client-city").val(),
      zip: $("#client-zip").val(),
      card: $("#client-card").val(),
    };

    if (this.currentEditingClient) {
      // Update existing client - use the stored reference and validate changes
      if (!this.currentEditingClient.set(clientData, { validate: true })) {
        var err =
          this.currentEditingClient.validationError ||
          "Unknown validation error";
        console.warn("Client update validation failed:", err);
        this.showNotification("Validation Error", err, "error");
        return;
      }
      this.currentEditingClient.save();
      this.showNotification(
        "Success",
        "Client updated successfully!",
        "success"
      );
    } else {
      // Add new client via collection.create so it is saved and added in one step
      var tempClient = new Client(clientData);
      // Trigger validation before adding
      if (!tempClient.isValid()) {
        var err = tempClient.validationError || "Unknown validation error";
        console.warn("Client create validation failed:", err);
        this.showNotification("Validation Error", err, "error");
        return;
      }
      var createdClient = this.clients.create(clientData);
      if (createdClient === false) {
        this.showNotification(
          "Error",
          "Failed to save client locally. You may have exceeded local storage quota.",
          "error"
        );
      } else {
        this.showNotification(
          "Success",
          "Client added successfully!",
          "success"
        );
      }
    }

    this.currentEditingClient = null;
    this.resetClientForm();
  },

  // Edit product
  editProduct: function (product) {
    this.currentEditingProduct = product;
    // Use both product.id and product.get('id') to handle different Backbone versions
    var productId = product.id || product.get("id");
    $("#product-id").val(productId);
    $("#product-name").val(product.get("name"));
    $("#product-price").val(product.get("price"));
    $("#product-description").val(product.get("description"));
    // Note: File input cannot be pre-populated for security reasons
    $("#product-stock").val(product.get("stock"));
    // Show preview image when editing
    var imageUrl = product.get("image");
    if (imageUrl) {
      $("#image-preview").attr("src", imageUrl);
      $("#image-preview-container").show();
    }
    $("#product-btn").text("Update Product");
    this.showView("products");
  },

  // Edit client
  editClient: function (client) {
    this.currentEditingClient = client;
    // Use both client.id and client.get('id') to handle different Backbone versions
    var clientId = client.id || client.get("id");
    $("#client-id").val(clientId);
    $("#client-name").val(client.get("name"));
    $("#client-email").val(client.get("email"));
    $("#client-phone").val(client.get("phone"));
    $("#client-address").val(client.get("address"));
    $("#client-city").val(client.get("city"));
    $("#client-zip").val(client.get("zip"));
    $("#client-card").val(client.get("card"));
    $("#client-btn").text("Update Client");
    this.showView("clients");
  },

  // Reset product form
  resetProductForm: function () {
    $("#product-form")[0].reset();
    $("#product-id").val("");
    $("#product-btn").text("Add Product");
    $("#image-preview-container").hide();
    this.currentEditingProduct = null;
  },

  // Reset client form
  resetClientForm: function () {
    $("#client-form")[0].reset();
    $("#client-id").val("");
    $("#client-btn").text("Add Client");
    this.currentEditingClient = null;
  },

  // Show specific view
  showView: function (viewName) {
    // Hide all views
    $(".view").hide();

    // Remove active class from all nav links
    $(".nav-menu a").removeClass("active");

    // Show selected view and add active class to nav link
    switch (viewName) {
      case "products":
        $("#products-view").show();
        $(".nav-menu a:contains('Products')").addClass("active");
        break;
      case "storefront":
        $("#storefront-view").show();
        $(".nav-menu a:contains('Storefront')").addClass("active");
        break;
      case "clients":
        $("#clients-view").show();
        $(".nav-menu a:contains('Clients')").addClass("active");
        break;
    }
  },

  // Update cart display
  updateCartDisplay: function () {
    var total = this.cart.getTotalPrice();
    $("#cart-total").text(total.toFixed(2));
  },

  // Checkout
  checkout: function () {
    if (this.cart.length === 0) {
      this.showNotification("Error", "Your cart is empty!", "error");
      return;
    }

    // We allow client creation during checkout: don't block if none exist.

    // Create a simple checkout form
    var clientSelect = "";
    this.clients.each(function (client) {
      clientSelect +=
        '<option value="' + client.id + '">' + client.get("name") + "</option>";
    });

    var clientOptions =
      '<select id="checkout-client">' + clientSelect + "</select>";
    var message =
      "Select a client to complete the purchase:\n\n" + clientOptions;

    // Default selected client id will be handled by client selector.
    var selectedClientId = null;

    // Show order summary
    var cartSummary = "Order Summary:\n\n";
    this.cart.each(function (item) {
      cartSummary +=
        "• " +
        item.get("productName") +
        " x" +
        item.get("quantity") +
        " = $" +
        (item.get("price") * item.get("quantity")).toFixed(2) +
        "\n";
    });
    cartSummary += "\nTotal: $" + this.cart.getTotalPrice().toFixed(2);

    var self = this;
    this.showConfirm(
      "Confirm Purchase",
      cartSummary,
      function () {
        // After user confirms purchase, ask which client to use or allow creating a new one
        self.showClientSelector(
          cartSummary,
          function (selectedClient) {
            // Create order (in a real app, this would be saved and associated with client)
            self.showNotification(
              "Success",
              "Order placed successfully for " +
                selectedClient.get("name") +
                ".\n\nThank you for your purchase.",
              "success"
            );
            // Clear cart
            self.cart.clearCart();
            self.updateCartDisplay();
          },
          function () {
            // Cancelled client selection: do nothing
          }
        );
      },
      function () {
        // Cancelled purchase: do nothing
      }
    );
  },

  // Load sample data
  loadSampleData: function () {
    var sampleProducts = [
      {
        name: "Toyota AE86 Trueno",
        price: 85000,
        description: "Classic drift-ready sports coupe",
        image: "images/ToyotaAE86Trueno.jpg",
        stock: 5,
      },
      {
        name: "Mazda FD3S RX-7",
        price: 120000,
        description: "High-performance rotary engine sports car",
        image: "images/MazdaFD3SRX-7.jpg",
        stock: 3,
      },
      {
        name: "Mazda FD3S RX-7 Yellow",
        price: 125000,
        description: "Iconic yellow rotary-powered machine",
        image: "images/MazdaFD3SRX-7yellow.jpg",
        stock: 2,
      },
      {
        name: "Mitsubishi Lancer EVO V",
        price: 110000,
        description: "Rally-bred performance sedan",
        image: "images/MitsubishiLancerEVOV(CP9A).jpg",
        stock: 4,
      },
      {
        name: "Nissan R32 Skyline GT-R",
        price: 150000,
        description: "Legendary Japanese sports car icon",
        image: "images/NissanR32SkylineGT-R.jpg",
        stock: 1,
      },
    ];

    sampleProducts.forEach(
      _.bind(function (productData) {
        var created = this.products.create(productData);
        if (created === false) {
          console.warn(
            "Failed to create sample product in localStorage",
            productData
          );
        }
      }, this)
    );
  },

  // View 3D Model
  view3DModel: function (product) {
    if (!product.get("modelUrl")) {
      this.showNotification(
        "Error",
        "No 3D model available for this product.",
        "error"
      );
      return;
    }

    var modelUrl = product.get("modelUrl");

    // Check if modelUrl is already full embed code (contains iframe)
    if (modelUrl.indexOf("<iframe") !== -1) {
      // It's already embed code, use it directly
      $("#model-title").text(product.get("name") + " - 3D Model");
      $("#model-viewer-container").html(modelUrl);
      $("#model-viewer-modal").show();
      return;
    }

    var modelId = this.extractSketchfabId(modelUrl);

    if (!modelId) {
      this.showNotification(
        "Error",
        "Invalid Sketchfab URL. Please use a valid Sketchfab model URL, share link, or embed code.",
        "error"
      );
      return;
    }

    // Create iframe embed
    var embedUrl;
    if (modelUrl.indexOf("skfb.ly") !== -1) {
      // Handle shortened share links differently
      embedUrl = modelUrl.replace(/\/$/, "") + "/embed";
    } else {
      embedUrl = "https://sketchfab.com/models/" + modelId + "/embed";
    }

    var iframeHtml =
      '<iframe title="' +
      product.get("name") +
      '" frameborder="0" allowfullscreen mozallowfullscreen="true" webkitallowfullscreen="true" style="width: 100%; height: 600px; border: none;" src="' +
      embedUrl +
      '" allow="autoplay; fullscreen; xr-spatial-tracking" xr-spatial-tracking execution-while-out-of-viewport execution-while-not-rendered web-share></iframe>';

    $("#model-title").text(product.get("name") + " - 3D Model");
    $("#model-viewer-container").html(iframeHtml);
    $("#model-viewer-modal").show();
  },

  // Extract Sketchfab model ID from URL
  extractSketchfabId: function (url) {
    // Handle different Sketchfab URL formats:
    // https://sketchfab.com/models/MODEL_ID
    // https://sketchfab.com/models/MODEL_ID/embed
    // https://sketchfab.com/models/MODEL_ID/something-else
    // https://skfb.ly/SHORTCODE (share links)

    var match;

    // Try to match regular Sketchfab model URLs first
    match = url.match(/sketchfab\.com\/models\/([a-zA-Z0-9]+)/);
    if (match) {
      return match[1];
    }

    // Try to match shortened share links (skfb.ly)
    match = url.match(/skfb\.ly\/([a-zA-Z0-9]+)/);
    if (match) {
      // For share links, we'll use them as-is in the embed URL
      // Sketchfab redirects will handle the resolution
      var shortCode = match[1];
      return shortCode;
    }

    return null;
  },

  // Close 3D viewer
  close3DViewer: function () {
    $("#model-viewer-modal").hide();
    $("#model-viewer-container").html("");
  },
};

// Initialize app when DOM is ready
$(document).ready(function () {
  app.init();
});
