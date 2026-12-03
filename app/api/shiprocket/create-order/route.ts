
import { NextRequest, NextResponse } from "next/server";
import {
  and,
  desc,
  eq,
  isNull,
} from "drizzle-orm";

import { db } from "@/db";
import {
  orders,
  orderAddresses,
  orderItems,
  products,
  paymentDetails,
  shippingDetails,
} from "@/db/schema";
import { getShiprocketToken } from "@/lib/shiprocket";

// export const runtime = "nodejs";

const SHIPROCKET_BASE_URL =
  "https://apiv2.shiprocket.in/v1/external";


/* -------------------------------------------------------------------------- */
/* Shiprocket API request                                                     */
/* -------------------------------------------------------------------------- */

async function createShiprocketOrder(payload: Record<string, any>) {
  let token = await getShiprocketToken();

  let response = await fetch(
    `${SHIPROCKET_BASE_URL}/orders/create/adhoc`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    },
  );

  // If the cached token is rejected, authenticate once more and retry.
  if (response.status === 401) {
    token = await getShiprocketToken();

    response = await fetch(
      `${SHIPROCKET_BASE_URL}/orders/create/adhoc`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        cache: "no-store",
      },
    );
  }

  const result = await response.json();

  if (!response.ok || !result?.shipment_id) {
    throw new Error(
      result?.message ||
        result?.error ||
        "Shiprocket order creation failed.",
    );
  }

  return result;
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function toNumber(value: unknown): number {
  const number = Number(value);

  return Number.isFinite(number) ? number : 0;
}

function formatShiprocketDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

function getAddressLine(address: {
  address: string;
  apartment: string | null;
}) {
  return [address.address, address.apartment]
    .filter(Boolean)
    .join(", ");
}

/* -------------------------------------------------------------------------- */
/* POST                                                                       */
/* -------------------------------------------------------------------------- */

export async function POST(request: NextRequest) {
  try {

    // 2. Read request body
    const body = await request.json();

    const {
      orderId,
      weight,
      length,
      breadth,
      height,
    } = body;

    if (!orderId) {
      return NextResponse.json(
        { success: false, message: "Order ID is required." },
        { status: 400 },
      );
    }

    const packageDetails = {
      weight: toNumber(weight),
      length: toNumber(length),
      breadth: toNumber(breadth),
      height: toNumber(height),
    };

    if (
      Object.values(packageDetails).some(
        (value) => !Number.isFinite(value) || value <= 0,
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Enter valid package weight and dimensions.",
        },
        { status: 400 },
      );
    }

    if (
      packageDetails.length <= 0.5 ||
      packageDetails.breadth <= 0.5 ||
      packageDetails.height <= 0.5
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Package dimensions must be greater than 0.5 CM.",
        },
        { status: 400 },
      );
    }

    // 3. Fetch order
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!order) {
      return NextResponse.json(
        { success: false, message: "Order not found." },
        { status: 404 },
      );
    }

    if (!["confirmed", "processing", "packed"].includes(order.status)) {
      return NextResponse.json(
        {
          success: false,
          message: `Cannot create a shipment for an order with status "${order.status}".`,
        },
        { status: 400 },
      );
    }

    // 4. Fetch shipping and billing addresses
    const addresses = await db
      .select()
      .from(orderAddresses)
      .where(eq(orderAddresses.orderId, order.id));

    const shippingAddress = addresses.find(
      (address) => address.addressType === "shipping",
    );

    const billingAddress =
      addresses.find(
        (address) => address.addressType === "billing",
      ) || shippingAddress;

    if (!shippingAddress || !billingAddress) {
      return NextResponse.json(
        {
          success: false,
          message: "Shipping or billing address is missing.",
        },
        { status: 400 },
      );
    }

    if (!/^\d{6}$/.test(shippingAddress.pincode)) {
      return NextResponse.json(
        {
          success: false,
          message: "Shipping pincode must contain exactly 6 digits.",
        },
        { status: 400 },
      );
    }

    // 5. Fetch order items and current product dimensions/weight
    const items = await db
      .select({
        id: orderItems.id,
        productId: orderItems.productId,
        productName: orderItems.productName,
        sku: orderItems.sku,
        quantity: orderItems.quantity,
        unitPrice: orderItems.unitPrice,
        totalPrice: orderItems.totalPrice,

        productSku: products.sku,
        productWeight: products.weight,
      })
      .from(orderItems)
      .leftJoin(
        products,
        eq(orderItems.productId, products.id),
      )
      .where(eq(orderItems.orderId, order.id));

    if (!items.length) {
      return NextResponse.json(
        { success: false, message: "No products found in this order." },
        { status: 400 },
      );
    }

    // Calculate minimum product weight from all order items.
    const calculatedProductWeight = items.reduce(
      (total, item) => {
        return (
          total +
          toNumber(item.productWeight) *
            Math.max(0, toNumber(item.quantity))
        );
      },
      0,
    );

    if (calculatedProductWeight <= 0) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Product weight is missing. Please update product weights before creating the shipment.",
        },
        { status: 400 },
      );
    }

    if (packageDetails.weight + 0.0001 < calculatedProductWeight) {
      return NextResponse.json(
        {
          success: false,
          message: `Package weight cannot be less than the combined product weight (${calculatedProductWeight.toFixed(2)} KG).`,
        },
        { status: 400 },
      );
    }

    // 6. Fetch latest payment
    const [payment] = await db
      .select()
      .from(paymentDetails)
      .where(eq(paymentDetails.orderId, order.id))
      .orderBy(desc(paymentDetails.createdAt))
      .limit(1);

    if (!payment) {
      return NextResponse.json(
        { success: false, message: "Payment information not found." },
        { status: 400 },
      );
    }

    const isCOD = payment.paymentMethod === "cod";

    const isPaymentVerified =
      payment.paymentStatus === "verified" &&
      payment.paymentVerified === true;

    if (!isCOD && !isPaymentVerified) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Prepaid payment must be verified before creating a Shiprocket order.",
        },
        { status: 400 },
      );
    }

    // 7. Fetch latest shipping record
    const [existingShipping] = await db
      .select()
      .from(shippingDetails)
      .where(eq(shippingDetails.orderId, order.id))
      .orderBy(desc(shippingDetails.createdAt))
      .limit(1);

    if (
      existingShipping?.shiprocketOrderId ||
      existingShipping?.shipmentId
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "A Shiprocket order already exists for this order.",
          shiprocketOrderId: existingShipping.shiprocketOrderId,
          shipmentId: existingShipping.shipmentId,
        },
        { status: 409 },
      );
    }

    // 8. Prepare Shiprocket items
    const shiprocketItems = items.map((item) => {
      const quantity = toNumber(item.quantity);
      const unitPrice = toNumber(item.unitPrice);
      const lineTotal = toNumber(item.totalPrice);

      if (quantity <= 0 || unitPrice < 0 || lineTotal < 0) {
        throw new Error(
          `Invalid quantity or price for ${item.productName}.`,
        );
      }

      // totalPrice is the final line total after product-level discount.
      // Shiprocket's item discount is a per-unit amount.
      const grossLineTotal = unitPrice * quantity;
      const discountPerUnit =
        quantity > 0
          ? Math.max(0, (grossLineTotal - lineTotal) / quantity)
          : 0;

      return {
        name: item.productName,
        sku: item.sku || item.productSku || `ITEM-${item.id}`,
        units: quantity,
        selling_price: Number(unitPrice.toFixed(2)),
        discount: Number(discountPerUnit.toFixed(2)),
        tax: 0,
      };
    });

    // 9. Reconcile the amount breakdown.
    // `subtotal` in your DB is already after product-level discounts.
    // Shiprocket sub_total is sent as the gross sum of unitPrice * quantity.
    const grossItemsSubtotal = items.reduce(
      (total, item) =>
        total +
        toNumber(item.unitPrice) * toNumber(item.quantity),
      0,
    );

    const productDiscount = Math.max(
      0,
      grossItemsSubtotal - items.reduce(
        (total, item) => total + toNumber(item.totalPrice),
        0,
      ),
    );

    const couponDiscount = toNumber(order.discountAmount);
    const totalDiscount = productDiscount + couponDiscount;

    const shippingCharges = toNumber(order.shippingFee);

    const calculatedOrderTotal =
      grossItemsSubtotal - totalDiscount + shippingCharges +
      toNumber(order.taxAmount);

    if (
      Math.abs(calculatedOrderTotal - toNumber(order.totalAmount)) > 0.02
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Order totals do not reconcile. Please review the order's item prices, discounts, shipping fee and tax before creating the shipment.",
          calculation: {
            grossItemsSubtotal,
            productDiscount,
            couponDiscount,
            totalDiscount,
            shippingCharges,
            taxAmount: toNumber(order.taxAmount),
            calculatedOrderTotal,
            storedOrderTotal: toNumber(order.totalAmount),
          },
        },
        { status: 400 },
      );
    }

    // This implementation expects the current order's tax to be zero,
    // because your schema does not store a tax percentage per product.
    if (toNumber(order.taxAmount) !== 0) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This order has tax applied. Add item-level tax percentages before sending it to Shiprocket.",
        },
        { status: 400 },
      );
    }

    // 10. Prepare Shiprocket payload
    const pickupLocation = process.env.SHIPROCKET_PICKUP_LOCATION;

    if (!pickupLocation) {
      throw new Error(
        "SHIPROCKET_PICKUP_LOCATION is not configured.",
      );
    }

    const customerName = [
      shippingAddress.firstName,
      shippingAddress.lastName,
    ]
      .filter(Boolean)
      .join(" ");

    const billingCustomerName = [
      billingAddress.firstName,
      billingAddress.lastName,
    ]
      .filter(Boolean)
      .join(" ");

    const shippingPhone =
      shippingAddress.phone || order.phone;

    const billingPhone =
      billingAddress.phone || order.phone;

    const payload = {
      // Your own unique order reference, not the Shiprocket numeric ID.
      order_id: order.orderNumber,

      order_date: formatShiprocketDate(order.createdAt),

      pickup_location: pickupLocation || "work", // pickupLocation,

      comment: `Monu Goras Bhandar order ${order.orderNumber}`,

      billing_customer_name:
        billingAddress.firstName || billingCustomerName,

      billing_last_name: billingAddress.lastName || "",

      billing_address: getAddressLine(billingAddress),
      billing_address_2: "",

      billing_city: billingAddress.city,
      billing_pincode: billingAddress.pincode,
      billing_state: billingAddress.state,
      billing_country: billingAddress.country,
      billing_email: order.email,
      billing_phone: billingPhone,

      shipping_is_billing: false,

      shipping_customer_name:
        shippingAddress.firstName || customerName,

      shipping_last_name: shippingAddress.lastName || "",

      shipping_address: getAddressLine(shippingAddress),
      shipping_address_2: "",

      shipping_city: shippingAddress.city,
      shipping_pincode: shippingAddress.pincode,
      shipping_state: shippingAddress.state,
      shipping_country: shippingAddress.country,
      shipping_email: order.email,
      shipping_phone: shippingPhone,

      order_items: shiprocketItems,

      payment_method: isCOD ? "COD" : "Prepaid",

      // This is the shipping amount charged to the customer in your order.
      // It is not the courier's live freight quote.
      shipping_charges: Number(shippingCharges.toFixed(2)),

      giftwrap_charges: 0,
      transaction_charges: 0,

      total_discount: Number(totalDiscount.toFixed(2)),

      sub_total: Number(grossItemsSubtotal.toFixed(2)),

      length: packageDetails.length,
      breadth: packageDetails.breadth,
      height: packageDetails.height,
      weight: packageDetails.weight,
    };

    // 11. Create order in Shiprocket
    const shiprocketResult =
      await createShiprocketOrder(payload);

    const shiprocketOrderId = String(shiprocketResult.order_id);
    const shipmentId = String(shiprocketResult.shipment_id);

    // 12. Save Shiprocket IDs in your existing shipping_details row.
    // Keep the existing customer shipping charge unchanged.
    const updatedRows = await db
      .update(shippingDetails)
      .set({
        // shippingProvider: "Shiprocket",
        // shippingPlatformId: null,
        shiprocketOrderId,
        shipmentId,
        awbCode: shiprocketResult.awb_code || null,
        trackingNumber: shiprocketResult.awb_code || null,
        shipmentStatus: "pending",
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(shippingDetails.id, existingShipping.id),
          isNull(shippingDetails.shiprocketOrderId),
          isNull(shippingDetails.shipmentId),
        ),
      )
      .returning();

    if (!updatedRows.length) {
      // Shiprocket has already created the order, but the local record
      // was changed by another request. Do not create another order.
      return NextResponse.json(
        {
          success: false,
          message:
            "Shiprocket created the order, but the local shipping record could not be updated. Do not retry creation. Reconcile this order in your Shiprocket panel.",
          shiprocketOrderId,
          shipmentId,
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Shiprocket order created successfully.",
        data: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          shiprocketOrderId,
          shipmentId,
          awbCode: shiprocketResult.awb_code || null,
          courierName: shiprocketResult.courier_name || null,
          shipmentStatus: "pending",
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Shiprocket create order error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Something went wrong while creating the Shiprocket order.";

    const unauthorized =
      message.toLowerCase().includes("unauthorized") ||
      message.toLowerCase().includes("session") ||
      message.toLowerCase().includes("token");

    return NextResponse.json(
      {
        success: false,
        message,
      },
      { status: unauthorized ? 401 : 500 },
    );
  }
}
