"use client";

import React, { useEffect } from "react";
import {
  Package,
  CreditCard,
  Truck,
  CalendarDays,
  ShoppingBag,
  ReceiptText,
  Phone,
  Mail,
  ExternalLink,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  AddressCard,
  formatCurrency,
  formatDate,
  getStatusColor,
} from "@/components/OrderReceived";
import { getOrderByOrderId } from "@/helper/order/action";

interface Props {
  orderId: any;
  open: boolean;
  onClose: () => void;
}

function DetailRow({
  label,
  value,
  className = "",
}: {
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className={`font-medium text-right break-all ${className}`}>
        {value || "Not available"}
      </span>
    </div>
  );
}

export default function OrderViewModel({ orderId, open, onClose }: Props) {
  const [orderDetails, setOrderDetails] = React.useState<any>(null);
  const [loading, setLoading] = React.useState<boolean>(false);

  useEffect(() => {
    const fetchOrderDetails = async () => {
      try {
        setLoading(true);
        const response = await getOrderByOrderId(orderId);
        console.log("Fetched order details:", response.order); // Log the response for debugging
        if (response.success) {
          setOrderDetails(response.order);
        } else {
          console.error("Failed to fetch order details:", response.message);
        }
      } catch (error) {
        console.error("Error fetching order details:", error);
      } finally {
        setLoading(false);
      }
    };

    if (open) {
      fetchOrderDetails();
    }
  }, [open, orderId]);

  if (!orderDetails) return null;

  const order = orderDetails;
  const payment = order.payment;
  const shipping = order.shipping;

  const isPaymentVerified =
    payment?.paymentVerified || payment?.paymentStatus === "paid";

  return (
    <>
      {loading ? (
        <p>Loading order details...</p>
      ) : (
        <>
          <Dialog open={open} onOpenChange={onClose}>
            <DialogContent
              className="
    w-[calc(100vw-2rem)]
    max-w-5xl
    sm:max-w-5xl
    max-h-[90dvh]
    overflow-scroll
    p-0
    gap-0
  "
            >
              {/* Header */}
              <DialogHeader className="border-b px-5 py-4 sm:px-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <DialogTitle className="flex items-center gap-2 text-xl">
                      <ReceiptText className="h-5 w-5 text-primary" />
                      Order Details
                    </DialogTitle>

                    <DialogDescription className="mt-1">
                      Order #{order.orderNumber}
                    </DialogDescription>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Badge
                      variant="outline"
                      className={`capitalize ${getStatusColor(order.status)}`}
                    >
                      {order.status || "Pending"}
                    </Badge>

                    <Badge
                      variant="outline"
                      className={`capitalize ${getStatusColor(
                        payment?.paymentStatus,
                      )}`}
                    >
                      Payment: {payment?.paymentStatus || "Pending"}
                    </Badge>
                  </div>
                </div>
              </DialogHeader>

              {/* Scrollable Content */}
              <div className="overflow-y-auto px-4 py-5 sm:px-6">
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  {/* Left Content */}
                  <div className="space-y-5 lg:col-span-2">
                    {/* Order Information */}
                    <Card className="shadow-none">
                      <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-base">
                          <ReceiptText className="h-4 w-4 text-primary" />
                          Order Information
                        </CardTitle>
                      </CardHeader>

                      <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <DetailRow
                          label="Order Number"
                          value={order.orderNumber}
                        />

                        <DetailRow
                          label="Order Date"
                          value={formatDate(order.createdAt)}
                        />

                        <DetailRow
                          label="Customer Email"
                          value={
                            <span className="inline-flex items-center gap-1">
                              <Mail className="h-3.5 w-3.5" />
                              {order.email}
                            </span>
                          }
                        />

                        <DetailRow
                          label="Phone Number"
                          value={
                            <span className="inline-flex items-center gap-1">
                              <Phone className="h-3.5 w-3.5" />
                              {order.phone}
                            </span>
                          }
                        />
                      </CardContent>
                    </Card>

                    {/* Products */}
                    <Card className="shadow-none">
                      <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-base">
                          <ShoppingBag className="h-4 w-4 text-primary" />
                          Ordered Products ({order.items?.length || 0})
                        </CardTitle>
                      </CardHeader>

                      <CardContent className="space-y-4">
                        {order.items?.length ? (
                          order.items.map((item: any) => (
                            <div
                              key={item.id}
                              className="flex flex-col gap-3 border-b pb-4 last:border-0 last:pb-0 sm:flex-row sm:items-center"
                            >
                              <div className="flex min-w-0 flex-1 items-center gap-3">
                                {item.productImage ? (
                                  <img
                                    src={item.productImage}
                                    alt={item.productName}
                                    loading="lazy"
                                    className="h-16 w-16 shrink-0 rounded-lg border object-cover"
                                  />
                                ) : (
                                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-muted">
                                    <Package className="h-7 w-7 text-muted-foreground" />
                                  </div>
                                )}

                                <div className="min-w-0">
                                  <p className="font-semibold">
                                    {item.productName}
                                  </p>

                                  {item.sku && (
                                    <p className="text-xs text-muted-foreground">
                                      SKU: {item.sku}
                                    </p>
                                  )}

                                  <p className="mt-1 text-xs text-muted-foreground">
                                    {item.quantity} ×{" "}
                                    {formatCurrency(item.unitPrice)}
                                  </p>
                                </div>
                              </div>

                              <p className="font-semibold sm:text-right">
                                {formatCurrency(item.totalPrice)}
                              </p>
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-muted-foreground">
                            No products found.
                          </p>
                        )}
                      </CardContent>
                    </Card>

                    {/* Addresses */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <AddressCard
                        title="Shipping Address"
                        address={order.shippingAddress}
                      />

                      <AddressCard
                        title="Billing Address"
                        address={order.billingAddress}
                      />
                    </div>

                    {/* Payment Details */}
                    <Card className="shadow-none">
                      <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-base">
                          <CreditCard className="h-4 w-4 text-primary" />
                          Payment Details
                        </CardTitle>
                      </CardHeader>

                      <CardContent className="space-y-4">
                        <DetailRow
                          label="Payment Method"
                          value={payment?.paymentMethod}
                        />

                        <DetailRow
                          label="Payment Status"
                          value={
                            <Badge
                              variant="outline"
                              className={`capitalize ${getStatusColor(
                                payment?.paymentStatus,
                              )}`}
                            >
                              {payment?.paymentStatus || "Pending"}
                            </Badge>
                          }
                        />

                        <DetailRow
                          label="Transaction ID"
                          value={payment?.transactionId || "Not submitted"}
                        />

                        {payment?.nameOfSender && (
                          <DetailRow
                            label="Sender Name"
                            value={payment.nameOfSender}
                          />
                        )}

                        <DetailRow
                          label="Verification"
                          value={
                            <Badge
                              variant="outline"
                              className={
                                isPaymentVerified
                                  ? "bg-green-100 text-green-700"
                                  : "bg-yellow-100 text-yellow-700"
                              }
                            >
                              {isPaymentVerified
                                ? "Verified"
                                : "Awaiting verification"}
                            </Badge>
                          }
                        />

                        {payment?.paymentImage && (
                          <div className="border-t pt-3">
                            <p className="mb-2 text-sm text-muted-foreground">
                              Payment Screenshot
                            </p>

                            <a
                              href={payment.paymentImage}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                            >
                              View Payment Screenshot
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Shipping Details */}
                    <Card className="shadow-none">
                      <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-base">
                          <Truck className="h-4 w-4 text-primary" />
                          Shipping Information
                        </CardTitle>
                      </CardHeader>

                      <CardContent className="space-y-4">
                        <DetailRow
                          label="Shipping Provider"
                          value={shipping?.shippingProvider || "Not assigned"}
                        />

                        <DetailRow
                          label="Shipping Method"
                          value={shipping?.shippingMethod || "Standard"}
                        />

                        <DetailRow
                          label="Tracking Number"
                          value={shipping?.trackingNumber || "Not available"}
                        />

                        <DetailRow
                          label="Shipment Status"
                          value={
                            <Badge
                              variant="outline"
                              className={`capitalize ${getStatusColor(
                                shipping?.shipmentStatus,
                              )}`}
                            >
                              {shipping?.shipmentStatus || "Pending"}
                            </Badge>
                          }
                        />

                        {shipping?.expectedDelivery && (
                          <DetailRow
                            label="Expected Delivery"
                            value={formatDate(shipping.expectedDelivery)}
                          />
                        )}

                        {shipping?.trackingUrl && (
                          <a
                            href={shipping.trackingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex w-fit items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted"
                          >
                            Track Shipment
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  {/* Right Content - Summary */}
                  <div className="lg:col-span-1">
                    <Card className="shadow-none lg:sticky lg:top-0">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base">
                          Order Summary
                        </CardTitle>
                      </CardHeader>

                      <CardContent className="space-y-4">
                        <DetailRow
                          label="Subtotal"
                          value={formatCurrency(order.subtotal)}
                        />

                        <DetailRow
                          label="Discount"
                          value={
                            <span className="text-green-600">
                              -{formatCurrency(order.discountAmount)}
                            </span>
                          }
                        />

                        {order.couponCode && (
                          <DetailRow
                            label="Coupon"
                            value={
                              <Badge variant="secondary">
                                {order.couponCode}
                              </Badge>
                            }
                          />
                        )}

                        <DetailRow
                          label="Shipping Fee"
                          value={formatCurrency(order.shippingFee)}
                        />

                        <DetailRow
                          label="Tax"
                          value={formatCurrency(order.taxAmount)}
                        />

                        <Separator />

                        <div className="flex items-center justify-between gap-3">
                          <span className="font-semibold">Total Amount</span>
                          <span className="text-xl font-bold text-primary">
                            {formatCurrency(order.totalAmount)}
                          </span>
                        </div>

                        <Separator />

                        <div className="rounded-lg bg-muted p-4">
                          <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
                            <CalendarDays className="h-4 w-4" />
                            Order Status
                          </p>

                          <p className="text-sm text-muted-foreground">
                            {isPaymentVerified
                              ? "Payment verified. Order is ready for processing."
                              : "Order received. Payment verification is pending."}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </>
      )}
    </>
  );
}
