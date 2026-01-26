import React, { useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Printer, Download, X } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { formatCurrency, formatDateTime } from '@/utils/formatters';
import { CartItem } from '@/types/database';
import jsPDF from 'jspdf';

interface ReceiptData {
  receipt_number: string;
  created_at: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  payment_method: string;
}

interface ReceiptModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sale: ReceiptData | null;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  open,
  onOpenChange,
  sale
}) => {
  const receiptRef = useRef<HTMLDivElement>(null);

  if (!sale) return null;

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (printWindow && receiptRef.current) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Receipt - ${sale.receipt_number}</title>
            <style>
              body { font-family: 'Courier New', monospace; max-width: 300px; margin: 0 auto; padding: 20px; }
              .header { text-align: center; margin-bottom: 20px; }
              .header h1 { font-size: 18px; margin: 0; }
              .header p { margin: 5px 0; font-size: 12px; }
              .separator { border-top: 1px dashed #000; margin: 10px 0; }
              .item { display: flex; justify-content: space-between; font-size: 12px; margin: 5px 0; }
              .total { font-weight: bold; font-size: 14px; }
              .footer { text-align: center; margin-top: 20px; font-size: 11px; }
            </style>
          </head>
          <body>
            ${receiptRef.current.innerHTML}
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }
  };

  const handleDownloadPDF = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [80, 200]
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    let y = 10;

    // Header
    doc.setFontSize(14);
    doc.text('InventoryPro', pageWidth / 2, y, { align: 'center' });
    y += 6;
    
    doc.setFontSize(8);
    doc.text('Business Inventory System', pageWidth / 2, y, { align: 'center' });
    y += 4;
    doc.text('123 Business Street', pageWidth / 2, y, { align: 'center' });
    y += 4;
    doc.text('Tel: (555) 123-4567', pageWidth / 2, y, { align: 'center' });
    y += 8;

    // Receipt info
    doc.setFontSize(10);
    doc.text(`Receipt: ${sale.receipt_number}`, 5, y);
    y += 5;
    doc.text(`Date: ${formatDateTime(sale.created_at)}`, 5, y);
    y += 8;

    // Line
    doc.line(5, y, pageWidth - 5, y);
    y += 5;

    // Items
    doc.setFontSize(8);
    sale.items.forEach((item) => {
      doc.text(item.product.name, 5, y);
      y += 4;
      doc.text(`  ${item.quantity} x ${formatCurrency(item.product.selling_price)}`, 5, y);
      doc.text(formatCurrency(item.product.selling_price * item.quantity), pageWidth - 5, y, { align: 'right' });
      y += 5;
    });

    // Line
    doc.line(5, y, pageWidth - 5, y);
    y += 5;

    // Totals
    doc.text('Subtotal:', 5, y);
    doc.text(formatCurrency(sale.subtotal), pageWidth - 5, y, { align: 'right' });
    y += 5;

    if (sale.discount > 0) {
      doc.text('Discount:', 5, y);
      doc.text(`-${formatCurrency(sale.discount)}`, pageWidth - 5, y, { align: 'right' });
      y += 5;
    }

    doc.text('Tax:', 5, y);
    doc.text(formatCurrency(sale.tax), pageWidth - 5, y, { align: 'right' });
    y += 5;

    doc.line(5, y, pageWidth - 5, y);
    y += 5;

    doc.setFontSize(12);
    doc.text('TOTAL:', 5, y);
    doc.text(formatCurrency(sale.total), pageWidth - 5, y, { align: 'right' });
    y += 8;

    doc.setFontSize(8);
    doc.text(`Payment: ${sale.payment_method.toUpperCase()}`, 5, y);
    y += 10;

    // Footer
    doc.text('Thank you for your purchase!', pageWidth / 2, y, { align: 'center' });
    y += 4;
    doc.text('Please come again.', pageWidth / 2, y, { align: 'center' });

    doc.save(`receipt-${sale.receipt_number}.pdf`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <DialogContent className="max-w-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <div className="flex justify-end gap-2 mb-4">
                <Button variant="outline" size="sm" onClick={handlePrint}>
                  <Printer className="h-4 w-4 mr-2" />
                  Print
                </Button>
                <Button variant="outline" size="sm" onClick={handleDownloadPDF}>
                  <Download className="h-4 w-4 mr-2" />
                  PDF
                </Button>
              </div>

              <div ref={receiptRef} className="bg-card p-4 rounded-lg border font-mono text-sm">
                <div className="text-center mb-4">
                  <h1 className="text-lg font-bold">InventoryPro</h1>
                  <p className="text-xs text-muted-foreground">Business Inventory System</p>
                  <p className="text-xs text-muted-foreground">123 Business Street</p>
                  <p className="text-xs text-muted-foreground">Tel: (555) 123-4567</p>
                </div>

                <Separator className="my-3" />

                <div className="space-y-1 mb-3">
                  <p><strong>Receipt:</strong> {sale.receipt_number}</p>
                  <p><strong>Date:</strong> {formatDateTime(sale.created_at)}</p>
                </div>

                <Separator className="my-3" />

                <div className="space-y-2">
                  {sale.items.map((item, index) => (
                    <div key={index}>
                      <p className="font-medium">{item.product.name}</p>
                      <div className="flex justify-between text-xs">
                        <span>{item.quantity} × {formatCurrency(item.product.selling_price)}</span>
                        <span>{formatCurrency(item.product.selling_price * item.quantity)}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <Separator className="my-3" />

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatCurrency(sale.subtotal)}</span>
                  </div>
                  {sale.discount > 0 && (
                    <div className="flex justify-between text-muted-foreground">
                      <span>Discount</span>
                      <span>-{formatCurrency(sale.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Tax</span>
                    <span>{formatCurrency(sale.tax)}</span>
                  </div>
                </div>

                <Separator className="my-3" />

                <div className="flex justify-between font-bold text-lg">
                  <span>TOTAL</span>
                  <span>{formatCurrency(sale.total)}</span>
                </div>

                <div className="mt-3 text-center">
                  <p className="text-xs">Payment: {sale.payment_method.toUpperCase()}</p>
                </div>

                <Separator className="my-3" />

                <div className="text-center text-xs text-muted-foreground">
                  <p>Thank you for your purchase!</p>
                  <p>Please come again.</p>
                </div>
              </div>

              <div className="mt-4">
                <Button className="w-full" onClick={() => onOpenChange(false)}>
                  Done
                </Button>
              </div>
            </motion.div>
          </DialogContent>
        )}
      </AnimatePresence>
    </Dialog>
  );
};
