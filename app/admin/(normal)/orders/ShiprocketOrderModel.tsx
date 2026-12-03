"use client";

import { useEffect, useMemo, useState } from "react";
import {
  X,
  Package,
  MapPin,
  Truck,
  Loader2,
  CreditCard,
  AlertCircle,
} from "lucide-react";
import { getOrderByOrderId } from "@/helper/order/action";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  productImage: string | null;
  sku: string | null;
  quantity: number;
  unitPrice: string;
  totalPrice: string;
  length?: string | number | null;
  width?: string | number | null;
  height?: string | number | null;
  weight?: string | number | null;
}

export interface OrderAddress {
  id: string;
  addressType: string;
  country: string;
  firstName: string;
  lastName: string;
  address: string;
  apartment: string | null;
  city: string;
  state: string;
  pincode: string;
  phone: string;
}

export interface OrderPayment {
  id: string;
  paymentMethod: string;
  paymentStatus: string;
  amount: string;
  transactionId: string | null;
  paymentVerified: boolean;
  nameOfSender: string | null;
}

export interface OrderShipping {
  id: string;
  shippingProvider: string | null;
  shippingPlatformId: string | null;
  shiprocketOrderId: string | null;
  shipmentId: string | null;
  awbCode: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  shippingCost: string;
  shipmentStatus: string;
  expectedDelivery: string | null;
}

export interface ShiprocketOrder {
  id: string;
  orderNumber: string;
  email: string;
  phone: string;
  subtotal: string;
  discountAmount: string;
  shippingFee: string;
  taxAmount: string;
  totalAmount: string;
  currency: string;
  status: string;
  addresses: OrderAddress[];
  shippingAddress: OrderAddress | null;
  billingAddress: OrderAddress | null;
  items: OrderItem[];
  payments: OrderPayment[];
  payment: OrderPayment | null;
  shipments: OrderShipping[];
  shipping: OrderShipping | null;
  couponCode: string | null;
}

interface Props {
  orderId: string;
  open: boolean;
  onClose: () => void;
  onCreate: (data: {
    orderId: string;
    weight: number;
    length: number;
    breadth: number;
    height: number;
  }) => Promise<void>;
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const toNumber = (value: unknown): number => {
  if (value === null || value === undefined || value === "") return 0;

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getPositiveValues = (values: unknown[]) =>
  values.map(toNumber).filter((value) => value > 0);

const getSuggestedDimension = (
  items: OrderItem[],
  field: "length" | "width" | "height",
) => {
  const values = getPositiveValues(items.map((item) => item[field]));
  return values.length ? Math.max(...values) : 0;
};

const getSuggestedWeight = (items: OrderItem[]) =>
  items.reduce((total, item) => {
    return total + toNumber(item.weight) * Math.max(0, toNumber(item.quantity));
  }, 0);

const formatMoney = (value: string | number, currency = "INR") => {
  const amount = toNumber(value);

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

const formatLabel = (value?: string | null) =>
  value ? value.replaceAll("_", " ").replaceAll("-", " ") : "N/A";

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function ShiprocketOrderModal({
  orderId,
  open,
  onClose,
  onCreate,
}: Props) {
  const [orderDetails, setOrderDetails] = useState<ShiprocketOrder | null>(
    null,
  );

  const [weight, setWeight] = useState("");
  const [length, setLength] = useState("");
  const [breadth, setBreadth] = useState("");
  const [height, setHeight] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /* ------------------------------------------------------------------------ */
  /* Fetch complete order details                                             */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    if (!open || !orderId) return;

    let cancelled = false;

    const fetchOrderDetails = async () => {
      try {
        setLoading(true);
        setError("");
        setOrderDetails(null);

        const response = await getOrderByOrderId(orderId);

        if (cancelled) return;

        if (!response?.success || !response?.order) {
          throw new Error(
            response?.message || "Unable to fetch order details.",
          );
        }

        const order = response.order as ShiprocketOrder;

        setOrderDetails(order);

        // Calculate suggested parcel weight using all order items.
        const suggestedWeight = getSuggestedWeight(order.items || []);

        setWeight(suggestedWeight > 0 ? suggestedWeight.toFixed(2) : "");

        // Suggest maximum product dimensions as an initial estimate.
        // These must be checked against the actual packed parcel.
        const suggestedLength = getSuggestedDimension(
          order.items || [],
          "length",
        );
        const suggestedBreadth = getSuggestedDimension(
          order.items || [],
          "width",
        );
        const suggestedHeight = getSuggestedDimension(
          order.items || [],
          "height",
        );

        setLength(suggestedLength > 0 ? String(suggestedLength) : "");
        setBreadth(suggestedBreadth > 0 ? String(suggestedBreadth) : "");
        setHeight(suggestedHeight > 0 ? String(suggestedHeight) : "");
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong while fetching the order.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchOrderDetails();

    return () => {
      cancelled = true;
    };
  }, [open, orderId]);

  /* ------------------------------------------------------------------------ */
  /* Derived order data                                                      */
  /* ------------------------------------------------------------------------ */

  const payment = useMemo(
    () => orderDetails?.payment || orderDetails?.payments?.[0] || null,
    [orderDetails],
  );

  const shipping = useMemo(
    () => orderDetails?.shipping || orderDetails?.shipments?.[0] || null,
    [orderDetails],
  );

  const address = useMemo(
    () =>
      orderDetails?.shippingAddress ||
      orderDetails?.addresses?.find(
        (item) => item.addressType?.toLowerCase() === "shipping",
      ) ||
      null,
    [orderDetails],
  );

  const items = orderDetails?.items || [];

  const paymentMethod = payment?.paymentMethod?.toLowerCase() || "";
  const paymentStatus = payment?.paymentStatus?.toLowerCase() || "";

  const isCOD = ["cod", "cash_on_delivery"].includes(paymentMethod);

  const isPrepaid = Boolean(paymentMethod) && !isCOD;

  const paymentConfirmed =
    isCOD ||
    (isPrepaid &&
      paymentStatus === "verified" &&
      payment?.paymentVerified === true);

  const alreadyCreated = Boolean(
    shipping?.shiprocketOrderId || shipping?.shipmentId,
  );

  const totalQuantity = items.reduce(
    (total, item) => total + Math.max(0, toNumber(item.quantity)),
    0,
  );

  /* ------------------------------------------------------------------------ */
  /* Submit                                                                   */
  /* ------------------------------------------------------------------------ */

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!orderDetails) {
      setError("Order details are not available.");
      return;
    }

    if (!address) {
      setError("Shipping address is missing.");
      return;
    }

    if (!payment) {
      setError("Payment information is missing.");
      return;
    }

    if (!items.length) {
      setError("No products found in this order.");
      return;
    }

    if (!paymentConfirmed) {
      setError(
        "Prepaid payment must be verified before creating the shipment.",
      );
      return;
    }

    const dimensions = {
      weight: toNumber(weight),
      length: toNumber(length),
      breadth: toNumber(breadth),
      height: toNumber(height),
    };

    if (
      Object.values(dimensions).some(
        (value) => !Number.isFinite(value) || value <= 0,
      )
    ) {
      setError("Please enter valid package weight and dimensions.");
      return;
    }

    try {
      setLoading(true);

      await onCreate({
        orderId: orderDetails.id,
        ...dimensions,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create Shiprocket order.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  /* ------------------------------------------------------------------------ */
  /* Loading state                                                            */
  /* ------------------------------------------------------------------------ */

  if (loading && !orderDetails) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
        <div className="flex items-center gap-3 rounded-xl bg-white p-6 shadow-xl">
          <Loader2 className="animate-spin text-[#A1351B]" size={22} />
          <span className="text-sm font-medium text-gray-700">
            Loading order details...
          </span>
        </div>
      </div>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* UI                                                                       */
  /* ------------------------------------------------------------------------ */

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div className="flex max-h-[95dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-4 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-bold text-gray-900 sm:text-xl">
              Create Shiprocket Order
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Review all order details before creating the shipment.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-full p-2 hover:bg-gray-100 disabled:opacity-50"
          >
            <X size={21} />
          </button>
        </div>

        {!orderDetails ? (
          <div className="p-6 text-sm text-red-600">
            {error || "Unable to load order details."}
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
              {/* Order Summary */}
              <section className="rounded-xl border bg-gray-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-gray-500">Order Number</p>
                    <h3 className="mt-1 font-bold text-gray-900">
                      {orderDetails.orderNumber}
                    </h3>
                  </div>

                  <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold capitalize text-blue-700">
                    {formatLabel(orderDetails.status)}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-gray-500">Subtotal</p>
                    <p className="mt-1 font-semibold">
                      {formatMoney(
                        orderDetails.subtotal,
                        orderDetails.currency,
                      )}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Discount</p>
                    <p className="mt-1 font-semibold text-green-600">
                      -
                      {formatMoney(
                        orderDetails.discountAmount,
                        orderDetails.currency,
                      )}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Shipping Fee</p>
                    <p className="mt-1 font-semibold">
                      {formatMoney(
                        orderDetails.shippingFee,
                        orderDetails.currency,
                      )}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Tax</p>
                    <p className="mt-1 font-semibold">
                      {formatMoney(
                        orderDetails.taxAmount,
                        orderDetails.currency,
                      )}
                    </p>
                  </div>

                  <div className="col-span-2 rounded-lg bg-white p-3 sm:col-span-1">
                    <p className="text-xs text-gray-500">Total Amount</p>
                    <p className="mt-1 text-lg font-bold text-[#A1351B]">
                      {formatMoney(
                        orderDetails.totalAmount,
                        orderDetails.currency,
                      )}
                    </p>
                  </div>
                </div>

                {orderDetails.couponCode && (
                  <p className="mt-3 text-xs text-gray-500">
                    Coupon: <strong>{orderDetails.couponCode}</strong>
                  </p>
                )}
              </section>

              {/* Delivery Address */}
              <section>
                <div className="mb-3 flex items-center gap-2">
                  <MapPin size={18} className="text-[#A1351B]" />
                  <h3 className="font-semibold text-gray-900">
                    Delivery Address
                  </h3>
                </div>

                {address ? (
                  <div className="rounded-xl border p-4">
                    <h4 className="font-semibold">
                      {address.firstName} {address.lastName}
                    </h4>

                    <p className="mt-2 text-sm leading-6 text-gray-600">
                      {address.address}
                      {address.apartment && `, ${address.apartment}`}
                      <br />
                      {address.city}, {address.state}
                      <br />
                      {address.pincode}, {address.country}
                    </p>

                    <p className="mt-3 text-sm text-gray-600">
                      Phone: {address.phone || orderDetails.phone}
                    </p>

                    <p className="break-all text-sm text-gray-600">
                      Email: {orderDetails.email}
                    </p>
                  </div>
                ) : (
                  <p className="rounded-xl border p-4 text-sm text-red-600">
                    Shipping address not found.
                  </p>
                )}
              </section>

              {/* Products */}
              <section>
                <div className="mb-3 flex items-center gap-2">
                  <Package size={18} className="text-[#A1351B]" />
                  <h3 className="font-semibold text-gray-900">
                    Ordered Products ({items.length})
                  </h3>
                  <span className="text-xs text-gray-500">
                    {totalQuantity} total units
                  </span>
                </div>

                {items.length > 0 ? (
                  <div className="overflow-hidden rounded-xl border">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 border-b p-3 last:border-0 sm:p-4"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          {item.productImage ? (
                            <img
                              src={item.productImage}
                              alt={item.productName}
                              className="h-12 w-12 shrink-0 rounded-lg border object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border bg-gray-50">
                              <Package size={20} className="text-gray-400" />
                            </div>
                          )}

                          <div className="min-w-0">
                            <p className="text-sm font-semibold">
                              {item.productName}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              SKU: {item.sku || "N/A"} · Qty: {item.quantity}
                            </p>

                            <p className="text-xs text-gray-500">
                              Unit price:{" "}
                              {formatMoney(
                                item.unitPrice,
                                orderDetails.currency,
                              )}
                            </p>

                            <p className="text-xs text-gray-500">
                              Weight: {toNumber(item.weight) || "N/A"} KG
                            </p>
                          </div>
                        </div>

                        <p className="shrink-0 text-sm font-semibold">
                          {formatMoney(item.totalPrice, orderDetails.currency)}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl border p-4 text-sm text-red-600">
                    No products found.
                  </p>
                )}
              </section>

              {/* Payment */}
              <section className="rounded-xl border p-4">
                <div className="mb-3 flex items-center gap-2">
                  <CreditCard size={18} className="text-[#A1351B]" />
                  <h3 className="font-semibold">Payment Information</h3>
                </div>

                {payment ? (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-gray-500">Payment Method</p>
                        <p className="mt-1 text-sm font-semibold uppercase">
                          {formatLabel(payment.paymentMethod)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Payment Status</p>
                        <p className="mt-1 text-sm font-semibold capitalize">
                          {formatLabel(payment.paymentStatus)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Transaction ID</p>
                        <p className="mt-1 break-all text-sm">
                          {payment.transactionId || "N/A"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Sender Name</p>
                        <p className="mt-1 text-sm">
                          {payment.nameOfSender || "N/A"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Payment Amount</p>
                        <p className="mt-1 text-sm font-semibold">
                          {formatMoney(payment.amount, orderDetails.currency)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">
                          Payment Verified
                        </p>
                        <p
                          className={`mt-1 text-sm font-semibold ${
                            payment.paymentVerified
                              ? "text-green-600"
                              : "text-red-600"
                          }`}
                        >
                          {payment.paymentVerified ? "Yes" : "No"}
                        </p>
                      </div>
                    </div>

                    {!paymentConfirmed && (
                      <div className="mt-4 flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                        <AlertCircle size={18} className="shrink-0" />
                        <p>
                          Payment verification is incomplete. Verify the prepaid
                          payment before creating the shipment.
                        </p>
                      </div>
                    )}

                    <div className="mt-4 flex items-center justify-between border-t pt-3">
                      <span className="text-sm text-gray-500">
                        Shiprocket payment mode
                      </span>

                      <span
                        className={`rounded-lg px-3 py-1.5 text-sm font-bold ${
                          isCOD
                            ? "bg-orange-100 text-orange-700"
                            : "bg-green-100 text-green-700"
                        }`}
                      >
                        {isCOD ? "COD" : "PREPAID"}
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-red-600">
                    Payment information not found.
                  </p>
                )}
              </section>

              {/* Existing Shipping */}
              <section className="rounded-xl border p-4">
                <div className="mb-3 flex items-center gap-2">
                  <Truck size={18} className="text-[#A1351B]" />
                  <h3 className="font-semibold">Existing Shipping Details</h3>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-gray-500">Current Provider</p>
                    <p className="mt-1 font-semibold">
                      {shipping?.shippingProvider || "Not assigned"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Shipping Status</p>
                    <p className="mt-1 font-semibold capitalize">
                      {formatLabel(shipping?.shipmentStatus || "pending")}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Shipping Fee</p>
                    <p className="mt-1 font-semibold">
                      {formatMoney(
                        shipping?.shippingCost || 0,
                        orderDetails.currency,
                      )}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">AWB</p>
                    <p className="mt-1 font-semibold">
                      {shipping?.awbCode || "Not generated"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Shiprocket Order ID</p>
                    <p className="mt-1 break-all font-semibold">
                      {shipping?.shiprocketOrderId || "Not created"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Shipment ID</p>
                    <p className="mt-1 break-all font-semibold">
                      {shipping?.shipmentId || "Not created"}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-xs text-amber-700">
                  The existing provider/platform ID is from your current
                  shipping record. It is not automatically a Shiprocket courier
                  ID.
                </p>
              </section>

              {/* Package Dimensions */}
              <section>
                <div className="mb-2 flex items-center gap-2">
                  <Package size={18} className="text-[#A1351B]" />
                  <h3 className="font-semibold">Package Information</h3>
                </div>

                <p className="mb-3 text-xs text-gray-500">
                  Weight in KG and dimensions in CM. Weight is initially
                  calculated from all products and quantities. Dimensions are
                  suggested from product dimensions; verify and update them
                  using the final packed parcel.
                </p>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    {
                      label: "Weight (KG)",
                      value: weight,
                      setter: setWeight,
                    },
                    {
                      label: "Length (CM)",
                      value: length,
                      setter: setLength,
                    },
                    {
                      label: "Breadth (CM)",
                      value: breadth,
                      setter: setBreadth,
                    },
                    {
                      label: "Height (CM)",
                      value: height,
                      setter: setHeight,
                    },
                  ].map((field) => (
                    <div key={field.label}>
                      <label className="mb-2 block text-xs font-medium text-gray-600">
                        {field.label}
                      </label>

                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        value={field.value}
                        onChange={(e) => field.setter(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-[#A1351B] focus:ring-2 focus:ring-[#A1351B]/10"
                      />
                    </div>
                  ))}
                </div>
              </section>

              {/* Already created */}
              {alreadyCreated && (
                <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
                  This order already has a Shiprocket order or shipment ID.
                  <strong className="ml-1">
                    {shipping?.shiprocketOrderId || shipping?.shipmentId}
                  </strong>
                </div>
              )}

              {/* Error */}
              {error && (
                <div className="flex gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle size={18} className="shrink-0" />
                  <p>{error}</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex flex-col-reverse gap-2 border-t bg-white p-4 sm:flex-row sm:justify-end sm:px-6">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="rounded-lg border px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={
                  loading ||
                  alreadyCreated ||
                  !paymentConfirmed ||
                  !address ||
                  !items.length
                }
                className="flex items-center justify-center gap-2 rounded-lg bg-[#A1351B] px-5 py-3 text-sm font-semibold text-white hover:bg-[#852b17] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Processing...
                  </>
                ) : alreadyCreated ? (
                  "Already Created"
                ) : (
                  <>
                    <Package size={17} />
                    Create Shiprocket Order
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
