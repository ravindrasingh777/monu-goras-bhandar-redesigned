type PaymentStatusEmailProps = {
  orderDetails: any;
  orderStatus: string;
  paymentStatus: string;
};

const escapeHTML = (value: unknown) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

const paymentMessages: Record<
  string,
  { title: string; message: string; color: string; bg: string }
> = {
  pending: {
    title: "Payment Verification Pending",
    message:
      "We have received your payment details. Our team is currently reviewing your transaction. We will notify you once the verification is complete.",
    color: "#946200",
    bg: "#fff4d6",
  },
  verified: {
    title: "Payment Successfully Verified!",
    message:
      "Great news! Your payment has been successfully verified. Your order is now confirmed, and we will keep you updated as it moves through the delivery process.",
    color: "#15803d",
    bg: "#dcfce7",
  },
  rejected: {
    title: "Payment Verification Failed",
    message:
      "Unfortunately, we could not verify your payment details. Please contact our support team for assistance. Your order may remain on hold until this issue is resolved.",
    color: "#dc2626",
    bg: "#fee2e2",
  },
  refunded: {
    title: "Payment Refunded",
    message:
      "Your payment has been marked as refunded. Please check your original payment method for the refund. Contact our support team if you need any assistance.",
    color: "#2563eb",
    bg: "#dbeafe",
  },
};

const orderStatusLabels: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  packed: "Packed",
  shipped: "Shipped",
  out_for_delivery: "Out For Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
  refunded: "Refunded",
};

export const generatePaymentStatusEmail = ({
  orderDetails,
  orderStatus,
  paymentStatus,
}: PaymentStatusEmailProps) => {
  const payment = paymentMessages[paymentStatus?.toLowerCase()] ?? {
    title: "Payment Status Updated",
    message:
      "Your payment status has been updated. Please contact our support team if you have any questions.",
    color: "#57534e",
    bg: "#f5f5f4",
  };

  const customerName =
    [
      orderDetails?.addresses?.find(
        (address: any) => address.addressType === "shipping",
      )?.firstName,
      orderDetails?.addresses?.find(
        (address: any) => address.addressType === "shipping",
      )?.lastName,
    ]
      .filter(Boolean)
      .join(" ") || "Customer";

  const formatPrice = (amount: unknown) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: orderDetails?.currency || "INR",
    }).format(Number(amount || 0));

  const items = orderDetails?.items || [];

  const productsHTML = items
    .map(
      (item: any) => `
        <tr>
          <td style="padding:14px 0;border-bottom:1px solid #eee;">
            <strong style="color:#292524;font-size:14px;">
              ${escapeHTML(item.productName)}
            </strong>
            ${
              item.sku
                ? `<div style="font-size:12px;color:#78716c;margin-top:4px;">SKU: ${escapeHTML(item.sku)}</div>`
                : ""
            }
            <div style="font-size:13px;color:#78716c;margin-top:4px;">
              Quantity: ${escapeHTML(item.quantity)}
            </div>
          </td>
          <td align="right" style="padding:14px 0;border-bottom:1px solid #eee;white-space:nowrap;color:#292524;font-size:14px;">
            ${formatPrice(item.totalPrice)}
          </td>
        </tr>
      `,
    )
    .join("");

  const shippingAddress = orderDetails?.addresses?.find(
    (address: any) => address.addressType === "shipping",
  );

  const addressHTML = shippingAddress
    ? `
      <p style="margin:0;color:#57534e;font-size:14px;line-height:1.8;">
        ${escapeHTML(shippingAddress.firstName)} ${escapeHTML(shippingAddress.lastName)}<br/>
        ${escapeHTML(shippingAddress.address)}
        ${shippingAddress.apartment ? `, ${escapeHTML(shippingAddress.apartment)}` : ""}<br/>
        ${escapeHTML(shippingAddress.city)}, ${escapeHTML(shippingAddress.state)}
        - ${escapeHTML(shippingAddress.pincode)}<br/>
        ${escapeHTML(shippingAddress.country)}<br/>
        Phone: ${escapeHTML(shippingAddress.phone)}
      </p>
    `
    : `<p style="color:#78716c;font-size:14px;">Shipping address not available.</p>`;

  const subject = `${payment.title} | Order #${orderDetails.orderNumber}`;

  const html = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="UTF-8"/>
    <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
    <style>
      @media only screen and (max-width: 600px) {
        .email-wrapper { padding: 10px !important; }
        .email-card { padding: 22px 16px !important; }
        .email-heading { font-size: 22px !important; }
        .mobile-full { width: 100% !important; }
      }
    </style>
  </head>

  <body style="margin:0;padding:0;background:#f8f6f1;font-family:Arial,Helvetica,sans-serif;color:#292524;">

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f8f6f1;">
      <tr>
        <td align="center" class="email-wrapper" style="padding:35px 15px;">

          <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" class="mobile-full" style="max-width:600px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden;">

            <!-- Header -->
            <tr>
              <td align="center" style="padding:30px 20px;background:#a1351b;">
                <h1 style="margin:0;color:#ffffff;font-size:25px;letter-spacing:0.5px;">
                  Monu Goras Bhandar
                </h1>
                <p style="margin:8px 0 0;color:#f6ead0;font-size:13px;">
                  Pure Quality, Delivered With Care
                </p>
              </td>
            </tr>

            <!-- Main content -->
            <tr>
              <td class="email-card" style="padding:35px 30px;">

                <p style="margin:0 0 12px;color:#57534e;font-size:15px;">
                  Hello ${escapeHTML(customerName)},
                </p>

                <h2 class="email-heading" style="margin:0 0 16px;font-size:25px;color:#292524;">
                  ${escapeHTML(payment.title)}
                </h2>

                <p style="margin:0 0 24px;color:#57534e;font-size:14px;line-height:1.8;">
                  ${escapeHTML(payment.message)}
                </p>

                <!-- Payment status -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:${payment.bg};border-radius:10px;margin-bottom:25px;">
                  <tr>
                    <td style="padding:17px;">
                      <p style="margin:0 0 6px;font-size:12px;color:#57534e;">
                        PAYMENT STATUS
                      </p>
                      <strong style="font-size:17px;color:${payment.color};">
                        ${escapeHTML(paymentStatus.toUpperCase())}
                      </strong>
                    </td>
                  </tr>
                </table>

                <!-- Order information -->
                <h3 style="margin:0 0 15px;font-size:17px;color:#292524;">
                  Order Information
                </h3>

                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #eee;border-radius:9px;">
                  <tr>
                    <td style="padding:13px;font-size:13px;color:#78716c;">Order Number</td>
                    <td align="right" style="padding:13px;font-size:13px;font-weight:bold;color:#292524;">
                      ${escapeHTML(orderDetails.orderNumber)}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:13px;font-size:13px;color:#78716c;border-top:1px solid #eee;">Order Status</td>
                    <td align="right" style="padding:13px;font-size:13px;font-weight:bold;color:#292524;border-top:1px solid #eee;">
                      ${escapeHTML(orderStatusLabels[orderStatus?.toLowerCase()] || orderStatus)}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:13px;font-size:13px;color:#78716c;border-top:1px solid #eee;">Order Date</td>
                    <td align="right" style="padding:13px;font-size:13px;color:#292524;border-top:1px solid #eee;">
                      ${
                        orderDetails.createdAt &&
                        !Number.isNaN(
                          new Date(orderDetails.createdAt).getTime(),
                        )
                          ? escapeHTML(
                              new Date(
                                orderDetails.createdAt,
                              ).toLocaleDateString("en-IN"),
                            )
                          : "N/A"
                      }
                    </td>
                  </tr>
                </table>

                <!-- Products -->
                <h3 style="margin:28px 0 12px;font-size:17px;color:#292524;">
                  Order Summary
                </h3>

                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  ${productsHTML}

                  <tr>
                    <td style="padding:12px 0;font-size:13px;color:#78716c;">Subtotal</td>
                    <td align="right" style="padding:12px 0;font-size:13px;color:#292524;">
                      ${formatPrice(orderDetails.subtotal)}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:7px 0;font-size:13px;color:#78716c;">Shipping Fee</td>
                    <td align="right" style="padding:7px 0;font-size:13px;color:#292524;">
                      ${formatPrice(orderDetails.shippingFee)}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:7px 0;font-size:13px;color:#78716c;">Discount</td>
                    <td align="right" style="padding:7px 0;font-size:13px;color:#15803d;">
                      -${formatPrice(orderDetails.discountAmount)}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:14px 0;border-top:1px solid #ddd;font-size:16px;font-weight:bold;color:#292524;">
                      Total Amount
                    </td>
                    <td align="right" style="padding:14px 0;border-top:1px solid #ddd;font-size:17px;font-weight:bold;color:#a1351b;">
                      ${formatPrice(orderDetails.totalAmount)}
                    </td>
                  </tr>
                </table>

                <!-- Shipping address -->
                <h3 style="margin:28px 0 12px;font-size:17px;color:#292524;">
                  Delivery Address
                </h3>

                <div style="padding:16px;background:#fbf8f2;border-radius:9px;">
                  ${addressHTML}
                </div>

                <p style="margin:28px 0 0;color:#57534e;font-size:14px;line-height:1.8;">
                  Thank you for shopping with <strong style="color:#a1351b;">Monu Goras Bhandar</strong>.
                  We appreciate your trust in us!
                </p>

              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td align="center" style="padding:22px;background:#fbf8f2;border-top:1px solid #eee;">
                <p style="margin:0 0 7px;color:#a1351b;font-size:14px;font-weight:bold;">
                  Monu Goras Bhandar
                </p>
                <p style="margin:0;color:#78716c;font-size:12px;line-height:1.7;">
                  This is an automated order update email.<br/>
                  Please contact our support team if you have any questions.
                </p>
                <p style="margin:12px 0 0;color:#a8a29e;font-size:11px;">
                  © ${new Date().getFullYear()} Monu Goras Bhandar. All rights reserved.
                </p>
              </td>
            </tr>

          </table>
        </td>
      </tr>
    </table>

  </body>
  </html>
  `;

  return { subject, html };
};
