// Backbone LocalStorage Extension
Backbone.LocalStorage = function (name) {
  this.name = name;
};

_.extend(Backbone.LocalStorage.prototype, {
  save: function (model) {
    var data = this.findAll();
    // Use model.id as key if available, otherwise use cid
    var key = model.id || model.cid;
    data[key] = model.toJSON();
    try {
      localStorage.setItem(this.name, JSON.stringify(data));
    } catch (e) {
      console.error("Backbone.LocalStorage.save: failed to setItem", e);
      return false;
    }
  },

  create: function (model) {
    if (!model.id) {
      model.id = _.uniqueId("model");
    }
    var ok = this.save(model);
    return ok === false ? false : model;
  },

  update: function (model) {
    var ok = this.save(model);
    return ok === false ? false : model;
  },

  find: function (model) {
    var data = this.findAll();
    return data[model.id];
  },

  destroy: function (model) {
    var data = this.findAll();
    var key = model.id || model.cid;
    delete data[key];
    try {
      localStorage.setItem(this.name, JSON.stringify(data));
    } catch (e) {
      console.error("Backbone.LocalStorage.destroy: failed to setItem", e);
      return false;
    }
    return model;
  },

  findAll: function () {
    var data = localStorage.getItem(this.name);
    if (!data) return {};
    try {
      return JSON.parse(data);
    } catch (e) {
      console.error(
        "Backbone.LocalStorage.findAll: failed to parse JSON",
        e,
        data
      );
      return {};
    }
  },
});

// Override Backbone.sync to use localStorage
var originalSync = Backbone.sync;
Backbone.sync = function (method, model, options) {
  options = options || {};

  // If this is a collection (Backbone.Collection instance) with localStorage assigned
  if (model && model instanceof Backbone.Collection && model.localStorage) {
    switch (method) {
      case "read":
        var all = model.localStorage.findAll();
        if (options.success) options.success(all);
        return all;
      default:
        // For other methods (create/update/delete), they are typically called with a Model instance
        break;
    }
  }

  // If this is a model that belongs to a collection using localStorage
  if (model && model.collection && model.collection.localStorage) {
    switch (method) {
      case "create":
        var created = model.collection.localStorage.create(model);
        if (created === false) {
          if (options.error) options.error("LocalStorage save failed");
          return false;
        }
        if (options.success) options.success(created);
        return created;
      case "read":
        var found = model.collection.localStorage.find(model);
        if (options.success) options.success(found);
        return found;
      case "update":
        var updated = model.collection.localStorage.update(model);
        if (updated === false) {
          if (options.error) options.error("LocalStorage save failed");
          return false;
        }
        if (options.success) options.success(updated);
        return updated;
      case "delete":
        var destroyed = model.collection.localStorage.destroy(model);
        if (destroyed === false) {
          if (options.error) options.error("LocalStorage remove failed");
          return false;
        }
        if (options.success) options.success(destroyed);
        return destroyed;
    }
  }

  // Otherwise, if the model itself has its own localStorage, use it
  if (model && model.localStorage) {
    switch (method) {
      case "create":
        var created = model.localStorage.create(model);
        if (created === false) {
          if (options.error) options.error("LocalStorage save failed");
          return false;
        }
        if (options.success) options.success(created);
        return created;
      case "read":
        var found = model.localStorage.find(model);
        if (options.success) options.success(found);
        return found;
      case "update":
        var updated = model.localStorage.update(model);
        if (updated === false) {
          if (options.error) options.error("LocalStorage save failed");
          return false;
        }
        if (options.success) options.success(updated);
        return updated;
      case "delete":
        var destroyed = model.localStorage.destroy(model);
        if (destroyed === false) {
          if (options.error) options.error("LocalStorage remove failed");
          return false;
        }
        if (options.success) options.success(destroyed);
        return destroyed;
    }
  }

  // Fall back to original sync for non-localStorage models/collections
  return originalSync.apply(this, arguments);
};
