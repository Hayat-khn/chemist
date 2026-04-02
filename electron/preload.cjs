const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electron", {
  platform: process.platform,
});

contextBridge.exposeInMainWorld("db", {
  addProduct: (product) =>
    ipcRenderer.invoke("products:add", product),

  getProducts: () =>
    ipcRenderer.invoke("products:getAll"),
});

contextBridge.exposeInMainWorld("printer", {
  printInvoice: (invoice) =>
    ipcRenderer.invoke("print:invoice", invoice),
});
