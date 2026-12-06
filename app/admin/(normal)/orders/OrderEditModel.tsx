"use client";

import { useEffect, useState } from "react";
import { Package, CreditCard, Save, RefreshCw } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { updateOrderStatus } from "@/helper/order/action";
import { toast } from "@/components/ui/toast";
import { useRouter } from "next/navigation";

type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "packed"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | "returned"
  | "refunded";

type PaymentStatus = "pending" | "verified" | "rejected" | "refunded";

const orderStatusOptions: {
  label: string;
  value: OrderStatus;
}[] = [
  { label: "Pending", value: "pending" },
  { label: "Confirmed", value: "confirmed" },
  { label: "Processing", value: "processing" },
  { label: "Packed", value: "packed" },
  { label: "Shipped", value: "shipped" },
  { label: "Out For Delivery", value: "out_for_delivery" },
  { label: "Delivered", value: "delivered" },
  { label: "Cancelled", value: "cancelled" },
  { label: "Returned", value: "returned" },
  { label: "Refunded", value: "refunded" },
];

const paymentStatusOptions: {
  label: string;
  value: PaymentStatus;
}[] = [
  { label: "Pending", value: "pending" },
  { label: "Verified", value: "verified" },
  { label: "Rejected", value: "rejected" },
  { label: "Refunded", value: "refunded" },
];

export default function OrderEditModel({ orderDetails, open, onClose }: any) {
  const router = useRouter();
  const [orderStatus, setOrderStatus] = useState<OrderStatus>(
    orderDetails?.status || "pending",
  );

  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(
    orderDetails?.paymentStatus || "pending",
  );

  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!orderDetails?.id) return;

    try {
      setIsSaving(true);
      const data = {
        orderId: orderDetails.id,
        orderStatus,
        paymentStatus,
      };
      const response = await updateOrderStatus(data);
      if (response.success) {
        toast.add({
          title: "Order updated successfully",
          type: "success",
          description: `Order #${orderDetails.orderNumber} has been updated.`,
        });
        await fetch("/api/sendPaymentVerificationMail", {
          method: "POST",
          body: JSON.stringify({ ...data, orderDetails }),
          headers: {
            "Content-Type": "application/json",
          },
        });
        onClose(false); // Close the modal after successful update
        router.refresh(); // Refresh the page to reflect changes
      } else {
        console.error("Failed to update order:", response.message);
        toast.add({
          title: "Failed to update order",
          type: "error",
          description: `Failed to update order #${orderDetails.orderNumber}.`,
        });
      }
    } catch (error) {
      console.error("Error updating order:", error);
      toast.add({
        title: "Error updating order",
        type: "error",
        description: `An error occurred while updating order #${orderDetails.orderNumber}.`,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="w-[calc(100vw-2rem)] sm:max-w-[480px] max-h-[90dvh] overflow-y-auto p-0">
        {/* Header */}
        <DialogHeader className="border-b px-5 py-4 sm:px-6">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <RefreshCw className="h-5 w-5 text-primary" />
            Update Order
          </DialogTitle>

          <DialogDescription>
            Change order and payment status.
            {orderDetails?.orderNumber && (
              <span className="mt-1 block font-medium text-foreground">
                Order #{orderDetails.orderNumber}
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        {/* Form */}
        <div className="space-y-6 px-5 py-5 sm:px-6">
          {/* Order Status */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-100 text-orange-700">
                <Package className="h-5 w-5" />
              </div>

              <div>
                <Label className="text-sm font-semibold">Order Status</Label>
                <p className="text-xs text-muted-foreground">
                  Select the current order status.
                </p>
              </div>
            </div>

            <Select
              value={orderStatus}
              onValueChange={(value) => setOrderStatus(value as OrderStatus)}
              disabled={isSaving}
            >
              <SelectTrigger className="h-11 w-full">
                <SelectValue placeholder="Select order status" />
              </SelectTrigger>

              <SelectContent>
                {orderStatusOptions.map((status) => (
                  <SelectItem key={status.value} value={status.value}>
                    {status.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Separator />

          {/* Payment Status */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-100 text-green-700">
                <CreditCard className="h-5 w-5" />
              </div>

              <div>
                <Label className="text-sm font-semibold">Payment Status</Label>
                <p className="text-xs text-muted-foreground">
                  Update payment verification status.
                </p>
              </div>
            </div>

            <Select
              value={paymentStatus}
              onValueChange={(value) =>
                setPaymentStatus(value as PaymentStatus)
              }
              disabled={isSaving}
            >
              <SelectTrigger className="h-11 w-full">
                <SelectValue placeholder="Select payment status" />
              </SelectTrigger>

              <SelectContent>
                {paymentStatusOptions.map((status) => (
                  <SelectItem key={status.value} value={status.value}>
                    {status.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse gap-2 border-t bg-muted/30 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <Button
            type="button"
            variant="outline"
            className="w-full sm:w-auto"
            onClick={() => onClose(false)}
            disabled={isSaving}
          >
            Cancel
          </Button>

          <Button
            type="button"
            className="w-full sm:w-auto"
            onClick={handleSave}
            disabled={isSaving || !orderDetails}
          >
            {isSaving ? (
              <>
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                Updating...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
