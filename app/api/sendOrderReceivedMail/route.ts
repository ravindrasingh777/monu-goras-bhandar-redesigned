import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

const escapeHTML = (value: any) => {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

const formatPrice = (price: any) =>
  `₹${Number(price || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

export async function POST(request: Request) {
  try {
    const order = await request.json();

    const {
      orderNumber,
      email,
      phone,
      subtotal,
      discountAmount,
      shippingFee,
      taxAmount,
      totalAmount,
      currency,
      createdAt,
      addresses = [],
      items = [],
      payment,
      shipping,
    } = order;

    // Validate required information
    if (!orderNumber || !email || !Array.isArray(items) || !items.length) {
      return NextResponse.json(
        {
          flag: 0,
          msg: "Required order information is missing.",
        },
        { status: 400 },
      );
    }

    // Customer address
    const shippingAddress = addresses.find(
      (address: any) => address.addressType === "shipping",
    );

    const billingAddress = addresses.find(
      (address: any) => address.addressType === "billing",
    );

    const customerName = shippingAddress
      ? `${shippingAddress.firstName || ""} ${shippingAddress.lastName || ""}`.trim()
      : "Valued Customer";

    const orderDate = createdAt ? formatDate(createdAt) : "Not available";

    // Payment information
    const paymentMethod =
      payment?.paymentMethod === "qr_code"
        ? "UPI / QR Code"
        : payment?.paymentMethod || "Not available";

    const isPaymentVerified = payment?.paymentVerified === true;

    // Delivery address
    const address = shippingAddress || billingAddress;

    const formattedAddress = address
      ? [
          address.address,
          address.apartment,
          address.city,
          address.state,
          `PIN: ${address.pincode || ""}`,
          address.country,
        ]
          .filter(Boolean)
          .map(escapeHTML)
          .join("<br/>")
      : "Address not available";

    // Product HTML
    const productsHTML = items
      .map((item: any) => {
        const productName = escapeHTML(item.productName);
        const productImage = item.productImage
          ? escapeHTML(item.productImage)
          : "";

        const quantity = Number(item.quantity || 0);
        const unitPrice = Number(item.unitPrice || 0);
        const itemTotal = Number(item.totalPrice || 0);

        return `
          <tr>
            <td style="padding:14px 8px; border-bottom:1px solid #eee; vertical-align:middle;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  ${
                    productImage
                      ? `
                        <td width="65" style="vertical-align:middle; padding-right:10px;">
                          <img
                            src="${productImage}"
                            alt="${productName}"
                            width="55"
                            height="55"
                            style="width:55px; height:55px; object-fit:contain; border-radius:6px; background:#fbf8f2;"
                          />
                        </td>
                      `
                      : ""
                  }
                  <td style="vertical-align:middle;">
                    <strong style="color:#333; font-size:12px;">
                      ${productName}
                    </strong>
                    <div style="color:#888; font-size:11px; margin-top:5px;">
                      SKU: ${escapeHTML(item.sku || "N/A")}
                    </div>
                  </td>
                </tr>
              </table>
            </td>

            <td style="padding:14px 5px; border-bottom:1px solid #eee; text-align:center; font-size:12px;">
              ${quantity}
            </td>

            <td style="padding:14px 5px; border-bottom:1px solid #eee; text-align:right; font-size:12px; white-space:nowrap;">
              ${formatPrice(unitPrice)}
            </td>

            <td style="padding:14px 5px; border-bottom:1px solid #eee; text-align:right; font-weight:bold; font-size:12px; white-space:nowrap;">
              ${formatPrice(itemTotal)}
            </td>
          </tr>
        `;
      })
      .join("");

    // Shipping information
    const expectedDelivery = shipping?.expectedDelivery
      ? formatDate(shipping.expectedDelivery)
      : null;

    const paymentStatusHTML = isPaymentVerified
      ? `
        <div style="background:#edf7ed; border-left:4px solid #27833b; padding:16px; border-radius:5px;">
          <h3 style="margin:0 0 8px; color:#27833b; font-size:15px;">
            Payment Verified Successfully
          </h3>
          <p style="margin:0; color:#48654b; font-size:13px; line-height:1.7;">
            Your payment has been verified. We will keep you updated
            about your order shipment.
          </p>
        </div>
      `
      : `
        <div style="background:#fff8e8; border-left:4px solid #d9a441; padding:16px; border-radius:5px;">
          <h3 style="margin:0 0 8px; color:#8a5a00; font-size:15px;">
            Payment Verification In Progress
          </h3>

          <p style="margin:0; color:#66552f; font-size:13px; line-height:1.8;">
            Your order has been received successfully!
            Our team will manually verify your payment details.
            Once your payment is verified, we will process your order
            and notify you when your order is shipped.
          </p>
        </div>
      `;

    const userMail = process.env.EMAIL_USER;
    const userPass = process.env.EMAIL_PASS;

    if (!userMail || !userPass) {
      throw new Error("Email credentials are not configured.");
    }

    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: userMail,
        pass: userPass,
      },
    });

    const mailOptions = {
      from: `"Monu Goras Bhandar" <${userMail}>`,
      to: email,
      subject: `Order Received Successfully | ${orderNumber}`,

      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">

  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #f8f5ef;
      font-family: Arial, Helvetica, sans-serif;
    }

    table {
      border-spacing: 0;
    }

    img {
      border: 0;
      display: block;
    }

    @media only screen and (max-width: 600px) {
      .main-wrapper {
        padding: 12px 5px !important;
      }

      .email-container {
        width: 100% !important;
        border-radius: 8px !important;
      }

      .content-padding {
        padding-left: 14px !important;
        padding-right: 14px !important;
      }

      .header-title {
        font-size: 22px !important;
      }

      .product-table {
        font-size: 11px !important;
      }

      .product-table th,
      .product-table td {
        padding: 10px 4px !important;
      }
    }
  </style>
</head>

<body>

  <div class="main-wrapper" style="padding:30px 10px; background:#f8f5ef;">

    <table
      class="email-container"
      width="100%"
      cellpadding="0"
      cellspacing="0"
      align="center"
      style="max-width:650px; margin:0 auto; background:#ffffff; border-radius:12px; overflow:hidden;"
    >

      <!-- HEADER -->
      <tr>
        <td style="background:#A1351B; padding:28px 15px; text-align:center;">

          <h1 class="header-title" style="margin:0; color:#ffffff; font-size:27px;">
            Monu Goras Bhandar
          </h1>

          <p style="margin:8px 0 0; color:#f6ead0; font-size:13px;">
            Pure Taste, Trusted Quality
          </p>

        </td>
      </tr>

      <!-- SUCCESS MESSAGE -->
      <tr>
        <td class="content-padding" style="padding:32px 25px 15px; text-align:center;">

          <div style="display:inline-block; width:55px; height:55px; line-height:55px; border-radius:50%; background:#edf7ed; color:#27833b; font-size:30px;">
            &#10003;
          </div>

          <h2 style="color:#A1351B; margin:18px 0 8px; font-size:23px;">
            Your Order Has Been Received!
          </h2>

          <p style="color:#555; font-size:14px; line-height:1.8; margin:0;">
            Hello <strong>${escapeHTML(customerName)}</strong>,
            <br/>
            Thank you for shopping with Monu Goras Bhandar!
            We have successfully received your order.
          </p>

        </td>
      </tr>

      <!-- ORDER INFORMATION -->
      <tr>
        <td class="content-padding" style="padding:15px 25px;">

          <table width="100%" cellpadding="0" cellspacing="0"
            style="background:#fbf8f2; border-radius:8px;">

            <tr>
              <td style="padding:16px 15px;">

                <table width="100%" cellpadding="0" cellspacing="0">

                  <tr>
                    <td style="color:#777; font-size:12px; padding:6px 0;">
                      Order Number
                    </td>
                    <td style="text-align:right; color:#A1351B; font-size:13px; font-weight:bold;">
                      ${escapeHTML(orderNumber)}
                    </td>
                  </tr>

                  <tr>
                    <td style="color:#777; font-size:12px; padding:6px 0;">
                      Order Date
                    </td>
                    <td style="text-align:right; color:#333; font-size:12px;">
                      ${escapeHTML(orderDate)}
                    </td>
                  </tr>

                  <tr>
                    <td style="color:#777; font-size:12px; padding:6px 0;">
                      Order Status
                    </td>
                    <td style="text-align:right; color:#d18a13; font-size:12px; font-weight:bold;">
                      ${escapeHTML(order.status || "pending").toUpperCase()}
                    </td>
                  </tr>

                </table>

              </td>
            </tr>
          </table>

        </td>
      </tr>

      <!-- PAYMENT STATUS -->
      <tr>
        <td class="content-padding" style="padding:10px 25px;">

          ${paymentStatusHTML}

          <table width="100%" cellpadding="0" cellspacing="0"
            style="margin-top:12px;">

            <tr>
              <td style="padding:6px 0; color:#777; font-size:12px;">
                Payment Method
              </td>
              <td style="padding:6px 0; text-align:right; color:#333; font-size:12px;">
                ${escapeHTML(paymentMethod)}
              </td>
            </tr>

            <tr>
              <td style="padding:6px 0; color:#777; font-size:12px;">
                Payment Status
              </td>
              <td style="padding:6px 0; text-align:right; color:${isPaymentVerified ? "#27833b" : "#d18a13"}; font-size:12px; font-weight:bold;">
                ${isPaymentVerified ? "VERIFIED" : "PENDING"}
              </td>
            </tr>

            ${
              payment?.transactionId
                ? `
                  <tr>
                    <td style="padding:6px 0; color:#777; font-size:12px;">
                      Transaction ID
                    </td>
                    <td style="padding:6px 0; text-align:right; color:#333; font-size:12px;">
                      ${escapeHTML(payment.transactionId)}
                    </td>
                  </tr>
                `
                : ""
            }

          </table>

        </td>
      </tr>

      <!-- ORDER DETAILS -->
      <tr>
        <td class="content-padding" style="padding:20px 25px 10px;">

          <h3 style="color:#A1351B; font-size:17px; margin:0 0 15px;">
            Your Order Details
          </h3>

          <table class="product-table" width="100%" cellpadding="0" cellspacing="0"
            style="border-collapse:collapse; font-size:12px;">

            <thead>
              <tr style="background:#A1351B; color:#ffffff;">

                <th style="padding:12px 8px; text-align:left;">
                  Product
                </th>

                <th style="padding:12px 5px; text-align:center;">
                  Qty
                </th>

                <th style="padding:12px 5px; text-align:right;">
                  Price
                </th>

                <th style="padding:12px 5px; text-align:right;">
                  Total
                </th>

              </tr>
            </thead>

            <tbody>
              ${productsHTML}
            </tbody>

          </table>

        </td>
      </tr>

      <!-- PRICE SUMMARY -->
      <tr>
        <td class="content-padding" style="padding:15px 25px 20px;">

          <table width="100%" cellpadding="0" cellspacing="0"
            style="font-size:13px;">

            <tr>
              <td style="padding:8px 0; color:#666;">
                Subtotal
              </td>
              <td style="padding:8px 0; text-align:right;">
                ${formatPrice(subtotal)}
              </td>
            </tr>

            <tr>
              <td style="padding:8px 0; color:#27833b;">
                Discount
              </td>
              <td style="padding:8px 0; text-align:right; color:#27833b;">
                - ${formatPrice(discountAmount)}
              </td>
            </tr>

            <tr>
              <td style="padding:8px 0; color:#666;">
                Shipping Fee
              </td>
              <td style="padding:8px 0; text-align:right;">
                ${formatPrice(shippingFee)}
              </td>
            </tr>

            <tr>
              <td style="padding:8px 0; color:#666;">
                Tax
              </td>
              <td style="padding:8px 0; text-align:right;">
                ${formatPrice(taxAmount)}
              </td>
            </tr>

            <tr>
              <td colspan="2" style="border-top:1px solid #eee;"></td>
            </tr>

            <tr>
              <td style="padding:13px 0; font-size:16px; font-weight:bold; color:#A1351B;">
                Total Amount
              </td>
              <td style="padding:13px 0; text-align:right; font-size:19px; font-weight:bold; color:#A1351B;">
                ${formatPrice(totalAmount)}
              </td>
            </tr>

          </table>

          <p style="margin:0; text-align:right; color:#999; font-size:10px;">
            Currency: ${escapeHTML(currency || "INR")}
          </p>

        </td>
      </tr>

      <!-- DELIVERY ADDRESS -->
      <tr>
        <td class="content-padding" style="padding:5px 25px 20px;">

          <table width="100%" cellpadding="0" cellspacing="0"
            style="background:#fbf8f2; border-radius:8px;">

            <tr>
              <td style="padding:18px;">

                <h3 style="margin:0 0 12px; color:#A1351B; font-size:16px;">
                  Delivery Address
                </h3>

                <p style="margin:0; color:#555; font-size:13px; line-height:1.9;">

                  <strong>${escapeHTML(customerName)}</strong>
                  <br/>

                  ${formattedAddress}

                  <br/>
                  Mobile: ${escapeHTML(address?.phone || phone || "N/A")}

                </p>

              </td>
            </tr>

          </table>

        </td>
      </tr>

      <!-- DELIVERY INFORMATION -->
      ${
        expectedDelivery
          ? `
            <tr>
              <td class="content-padding" style="padding:0 25px 25px;">

                <div style="background:#f0f6fc; border-left:4px solid #4779ae; padding:15px; border-radius:5px;">

                  <h3 style="margin:0 0 7px; color:#315f91; font-size:14px;">
                    Expected Delivery
                  </h3>

                  <p style="margin:0; color:#4e6380; font-size:13px; line-height:1.7;">
                    Your estimated delivery date is
                    <strong>${escapeHTML(expectedDelivery)}</strong>.
                    This is an estimated date and may change depending on shipment processing.
                  </p>

                </div>

              </td>
            </tr>
          `
          : ""
      }

      <!-- FOOTER -->
      <tr>
        <td style="background:#f8f5ef; padding:27px 20px; text-align:center;">

          <h3 style="margin:0 0 8px; color:#A1351B; font-size:17px;">
            Thank You for Choosing Us!
          </h3>

          <p style="margin:0; color:#666; font-size:12px; line-height:1.8;">
            We truly appreciate your trust in Monu Goras Bhandar.
            <br/>
            We look forward to serving you again!
          </p>

          <div style="height:1px; background:#e7dfd2; margin:20px 0;"></div>

          <p style="margin:0; color:#999; font-size:11px; line-height:1.8;">
            This is an automated order confirmation email.
            <br/>
            For assistance, please contact our support team.
            <br/><br/>
            &copy; ${new Date().getFullYear()} Monu Goras Bhandar.
            All rights reserved.
          </p>

        </td>
      </tr>

    </table>

  </div>

</body>
</html>
      `,
    };

    await transporter.sendMail(mailOptions);

    return NextResponse.json({
      msg: "Order confirmation email sent successfully.",
      flag: 1,
    });
  } catch (error: any) {
    console.error("Order email error:", error);

    return NextResponse.json(
      {
        msg: error.message || "Failed to send order confirmation email.",
        flag: 0,
      },
      { status: 500 },
    );
  }
}
