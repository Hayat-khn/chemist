const escpos = require("escpos");
escpos.USB = require("escpos-usb");

/**
 * Prints a sales invoice on thermal printer
 * @param {Object} invoice
 */
function printInvoice(invoice) {
  const device = new escpos.USB();
  const printer = new escpos.Printer(device);

  device.open(() => {
    printer
      .align("CT")
      .style("B")
      .size(1, 1)
      .text("CHE PHARMACY ERP")
      .text("--------------")
      .align("LT");

    invoice.items.forEach((item) => {
      printer.text(
        `${item.name}  x${item.qty}   Rs ${item.price}`
      );
    });

    printer
      .text("--------------")
      .align("RT")
      .text(`TOTAL: Rs ${invoice.total}`)
      .align("CT")
      .text("Thank you!")
      .cut()
      .close();
  });
}

module.exports = { printInvoice };
