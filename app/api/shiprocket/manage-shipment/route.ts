import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, isNull } from "drizzle-orm";

import { db } from "@/db";
import { orders, shippingDetails } from "@/db/schema";
import { getShiprocketToken } from "@/lib/shiprocket";

// export const runtime = "nodejs";

const BASE_URL =
  "https://apiv2.shiprocket.in/v1/external";

type ShipmentAction =
  | "assign_awb"
  | "generate_label"
  | "schedule_pickup"
  | "generate_manifest"
  | "sync_tracking";

/* -------------------------------------------------------------------------- */
/* Shiprocket API helper                                                      */
/* -------------------------------------------------------------------------- */

async function shiprocketRequest(
  endpoint: string,
  method: "GET" | "POST",
  payload?: Record<string, any>,
) {
  let token:any = await getShiprocketToken();

  const makeRequest = () =>
    fetch(`${BASE_URL}${endpoint}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      ...(method === "POST"
        ? { body: JSON.stringify(payload ?? {}) }
        : {}),
      cache: "no-store",
    });

  let response = await makeRequest();

  // Retry once if the cached token is expired.
  if (response.status === 401) {
    token = await getShiprocketToken();
    response = await makeRequest();
  }

  const responseText = await response.text();

  let result: any;

  try {
    result = responseText ? JSON.parse(responseText) : {};
  } catch {
    throw new Error(
      `Invalid response from Shiprocket (${response.status}).`,
    );
  }


  if (!response.ok) {
    throw new Error(
      result?.message ||
        result?.error ||
        `Shiprocket request failed with status ${response.status}.`,
    );
  }

  return result;
}

/* -------------------------------------------------------------------------- */
/* Response helper                                                            */
/* -------------------------------------------------------------------------- */

// Searches nested Shiprocket response objects and arrays.
function getNestedValue(
  value: any,
  keys: string[],
  depth = 0,
): any {
  if (!value || depth > 6) return null;

  if (Array.isArray(value)) {
    for (const item of value) {
      const found = getNestedValue(item, keys, depth + 1);
      if (found !== null && found !== undefined && found !== "") {
        return found;
      }
    }

    return null;
  }

  if (typeof value !== "object") return null;

  for (const key of keys) {
    const item = value[key];

    if (
      item !== undefined &&
      item !== null &&
      item !== ""
    ) {
      return item;
    }
  }

  for (const item of Object.values(value)) {
    if (item && typeof item === "object") {
      const found = getNestedValue(item, keys, depth + 1);

      if (found !== null && found !== undefined && found !== "") {
        return found;
      }
    }
  }

  return null;
}

/* -------------------------------------------------------------------------- */
/* Tracking status helper                                                     */
/* -------------------------------------------------------------------------- */

function mapShipmentStatus(status: string) {
  const value = status
    .toLowerCase()
    .replaceAll("_", " ")
    .trim();

  if (value.includes("delivered")) return "delivered";

  if (
    value.includes("out for delivery") ||
    value.includes("out for deliver")
  ) {
    return "out_for_delivery";
  }

  if (
    value.includes("in transit") ||
    value.includes("in-transit")
  ) {
    return "in_transit";
  }

  if (
    value.includes("shipped") ||
    value.includes("picked up") ||
    value.includes("pickedup") ||
    value.includes("handover")
  ) {
    return "shipped";
  }

  if (
    value.includes("cancelled") ||
    value.includes("canceled")
  ) {
    return "cancelled";
  }

  if (
    value.includes("return") ||
    value.includes("rto")
  ) {
    return "returned";
  }

  return null;
}

/* -------------------------------------------------------------------------- */
/* Pickup date validation                                                     */
/* -------------------------------------------------------------------------- */

function isValidPickupDate(value: unknown): value is string {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/* -------------------------------------------------------------------------- */
/* POST                                                                       */
/* -------------------------------------------------------------------------- */

export async function POST(request: NextRequest) {
  try {
    // Keep your existing admin authentication here.
    // For example: await requireAdmin();

    const body = await request.json();

    const { orderId, action, pickupDate } = body as {
      orderId?: string;
      action?: ShipmentAction;
      pickupDate?: string;
    };

    if (!orderId || !action) {
      return NextResponse.json(
        {
          success: false,
          message: "Order ID and action are required.",
        },
        { status: 400 },
      );
    }

    const allowedActions: ShipmentAction[] = [
      "assign_awb",
      "generate_label",
      "schedule_pickup",
      "generate_manifest",
      "sync_tracking",
    ];

    if (!allowedActions.includes(action)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid shipment action.",
        },
        { status: 400 },
      );
    }

    /* ---------------------------------------------------------------------- */
    /* 1. FIND ORDER                                                          */
    /* ---------------------------------------------------------------------- */

    const [order] = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
      })
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!order) {
      return NextResponse.json(
        {
          success: false,
          message: "Order not found.",
        },
        { status: 404 },
      );
    }

    /* ---------------------------------------------------------------------- */
    /* 2. FIND SHIPPING RECORD                                                */
    /* ---------------------------------------------------------------------- */

    const [shipping] = await db
      .select()
      .from(shippingDetails)
      .where(eq(shippingDetails.orderId, orderId))
      .orderBy(desc(shippingDetails.createdAt))
      .limit(1);

    if (!shipping) {
      return NextResponse.json(
        {
          success: false,
          message: "Shipping record not found.",
        },
        { status: 404 },
      );
    }

    if (
      !shipping.shipmentId ||
      !shipping.shiprocketOrderId
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Create the Shiprocket order before managing its shipment.",
        },
        { status: 400 },
      );
    }

    const shipmentId = Number(shipping.shipmentId);

    if (
      !Number.isSafeInteger(shipmentId) ||
      shipmentId <= 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid Shiprocket shipment ID.",
        },
        { status: 400 },
      );
    }

    /* ---------------------------------------------------------------------- */
    /* 3. ASSIGN AWB                                                          */
    /* ---------------------------------------------------------------------- */

    if (action === "assign_awb") {
      // Idempotent response: don't assign another AWB.
      if (shipping.awbCode) {
        return NextResponse.json({
          success: true,
          message: "AWB is already assigned.",
          data: {
            awbCode: shipping.awbCode,
            courierName: shipping.shippingProvider,
            courierId: shipping.shippingPlatformId,
            shipmentId,
          },
        });
      }

      // Your schema: shippingPlatformId = Shiprocket courier_company_id.
      const courierId = Number(shipping.shippingPlatformId);

      if (
        !Number.isSafeInteger(courierId) ||
        courierId <= 0
      ) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Selected Shiprocket courier ID is missing or invalid in shippingPlatformId.",
          },
          { status: 400 },
        );
      }

      const result = await shiprocketRequest(
        "/courier/assign/awb",
        "POST",
        {
          shipment_id: shipmentId,
          courier_id: courierId,
        },
      );

      const awbCode = getNestedValue(result, [
        "awb_code",
      ]);

      const courierName = getNestedValue(result, [
        "courier_name",
      ]);

      if (!awbCode) {
        throw new Error(
          result?.message ||
            "Shiprocket did not return an AWB. Check the Shiprocket response before retrying.",
        );
      }

      const [updated] = await db
        .update(shippingDetails)
        .set({
          awbCode: String(awbCode),
          trackingNumber: String(awbCode),

          // Preserve the selected courier name and courier ID.
          // Do not overwrite shippingProvider or shippingPlatformId.

          updatedAt: new Date(),
        })
        .where(
          and(
            eq(shippingDetails.id, shipping.id),
            isNull(shippingDetails.awbCode),
          ),
        )
        .returning();

      if (!updated) {
        return NextResponse.json(
          {
            success: false,
            message:
              "AWB was assigned by Shiprocket, but the database update failed. Do not assign another AWB. Reconcile the shipment first.",
            data: {
              awbCode: String(awbCode),
              shipmentId,
            },
          },
          { status: 409 },
        );
      }

      return NextResponse.json({
        success: true,
        message: "AWB assigned successfully.",
        data: {
          awbCode: String(awbCode),
          courierName:
            shipping.shippingProvider || courierName,
          courierId,
          shipmentId,
        },
      });
    }

    /* ---------------------------------------------------------------------- */
    /* 4. GENERATE SHIPPING LABEL                                             */
    /* ---------------------------------------------------------------------- */

    if (action === "generate_label") {
      if (!shipping.awbCode) {
        return NextResponse.json(
          {
            success: false,
            message: "Assign AWB before generating the label.",
          },
          { status: 400 },
        );
      }

      if (shipping.labelUrl) {
        return NextResponse.json({
          success: true,
          message: "Shipping label already exists.",
          data: {
            labelUrl: shipping.labelUrl,
          },
        });
      }

      const result = await shiprocketRequest(
        "/courier/generate/label",
        "POST",
        {
          shipment_id: [shipmentId],
        },
      );

      const labelUrl = getNestedValue(result, [
        "label_url",
      ]);

      if (!labelUrl) {
        throw new Error(
          result?.message ||
            "Shiprocket did not return a label URL. Check its response before retrying.",
        );
      }

      const [updated] = await db
        .update(shippingDetails)
        .set({
          labelUrl: String(labelUrl),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(shippingDetails.id, shipping.id),
            isNull(shippingDetails.labelUrl),
          ),
        )
        .returning();

      if (!updated) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Label was generated, but the database update failed. Check the Shiprocket response before retrying.",
            data: { labelUrl: String(labelUrl) },
          },
          { status: 409 },
        );
      }

      return NextResponse.json({
        success: true,
        message: "Shipping label generated successfully.",
        data: {
          labelUrl: String(labelUrl),
        },
      });
    }

    /* ---------------------------------------------------------------------- */
    /* 5. SCHEDULE PICKUP                                                     */
    /* ---------------------------------------------------------------------- */

    if (action === "schedule_pickup") {
      if (!shipping.awbCode) {
        return NextResponse.json(
          {
            success: false,
            message: "Assign AWB before scheduling pickup.",
          },
          { status: 400 },
        );
      }

      if (shipping.pickupScheduledAt) {
        return NextResponse.json({
          success: true,
          message: "Pickup has already been requested.",
          data: {
            pickupScheduledAt: shipping.pickupScheduledAt,
          },
        });
      }

      const payload: Record<string, any> = {
        shipment_id: [shipmentId],
      };

      if (pickupDate !== undefined) {
        if (!isValidPickupDate(pickupDate)) {
          return NextResponse.json(
            {
              success: false,
              message:
                "Pickup date must be a valid date in YYYY-MM-DD format.",
            },
            { status: 400 },
          );
        }

        payload.pickup_date = [pickupDate];
      }

      const result = await shiprocketRequest(
        "/courier/generate/pickup",
        "POST",
        payload,
      );

      // Save the time at which Shiprocket accepted the pickup request.
      const requestedAt = new Date();

      const [updated] = await db
        .update(shippingDetails)
        .set({
          pickupScheduledAt: requestedAt,
          shipmentStatus: "ready_to_ship",
          updatedAt: requestedAt,
        })
        .where(
          and(
            eq(shippingDetails.id, shipping.id),
            isNull(shippingDetails.pickupScheduledAt),
          ),
        )
        .returning();

      if (!updated) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Shiprocket accepted the pickup request, but the database update failed. Do not submit another pickup request. Reconcile the pickup first.",
            pickupResponse: result,
          },
          { status: 409 },
        );
      }

      return NextResponse.json({
        success: true,
        message: "Pickup request submitted successfully.",
        data: {
          pickupScheduledAt: updated.pickupScheduledAt,
          pickupResponse: result,
        },
      });
    }

    /* ---------------------------------------------------------------------- */
    /* 6. GENERATE MANIFEST                                                   */
    /* ---------------------------------------------------------------------- */

    if (action === "generate_manifest") {
      if (!shipping.awbCode) {
        return NextResponse.json(
          {
            success: false,
            message: "Assign AWB before generating the manifest.",
          },
          { status: 400 },
        );
      }

      if (!shipping.pickupScheduledAt) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Submit the pickup request before generating the manifest.",
          },
          { status: 400 },
        );
      }

      if (shipping.manifestUrl) {
        return NextResponse.json({
          success: true,
          message: "Manifest already exists.",
          data: {
            manifestUrl: shipping.manifestUrl,
          },
        });
      }

      const result = await shiprocketRequest(
        "/manifests/generate",
        "POST",
        {
          shipment_id: [shipmentId],
        },
      );

      const manifestUrl = getNestedValue(result, [
        "manifest_url",
      ]);

      if (!manifestUrl) {
        throw new Error(
          result?.message ||
            "Shiprocket did not return a manifest URL. Check its response before retrying.",
        );
      }

      const [updated] = await db
        .update(shippingDetails)
        .set({
          manifestUrl: String(manifestUrl),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(shippingDetails.id, shipping.id),
            isNull(shippingDetails.manifestUrl),
          ),
        )
        .returning();

      if (!updated) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Manifest was generated, but the database update failed. Check Shiprocket before retrying.",
            data: {
              manifestUrl: String(manifestUrl),
            },
          },
          { status: 409 },
        );
      }

      return NextResponse.json({
        success: true,
        message: "Manifest generated successfully.",
        data: {
          manifestUrl: String(manifestUrl),
        },
      });
    }

    /* ---------------------------------------------------------------------- */
    /* 7. SYNC TRACKING                                                       */
    /* ---------------------------------------------------------------------- */

    if (action === "sync_tracking") {
      if (!shipping.awbCode) {
        return NextResponse.json(
          {
            success: false,
            message: "AWB is not available yet.",
          },
          { status: 400 },
        );
      }

      const result = await shiprocketRequest(
        `/courier/track/awb/${encodeURIComponent(
          shipping.awbCode,
        )}`,
        "GET",
      );


      const trackingData =
        result?.tracking_data ||
        result?.data?.tracking_data ||
        result?.data ||
        result;

      const track =
        trackingData?.shipment_track?.[0] ||
        trackingData?.shipment_track ||
        {};

      const currentStatus =
        track?.current_status ||
        trackingData?.shipment_status ||
        trackingData?.current_status ||
        "";

      const mappedStatus = mapShipmentStatus(
        String(currentStatus),
      );

      const trackUrl =
        trackingData?.track_url ||
        track?.track_url ||
        null;

      const now = new Date();

      const updateData: Record<string, any> = {
        updatedAt: now,
      };

      if (mappedStatus) {
        updateData.shipmentStatus = mappedStatus;
      }

      if (trackUrl) {
        updateData.trackingUrl = String(trackUrl);
      }

      if (
        mappedStatus === "shipped" &&
        !shipping.shippedAt
      ) {
        updateData.shippedAt = now;
      }

      if (
        mappedStatus === "delivered" &&
        !shipping.deliveredAt
      ) {
        updateData.deliveredAt = now;
      }

      const [updated] = await db
        .update(shippingDetails)
        .set(updateData)
        .where(eq(shippingDetails.id, shipping.id))
        .returning();

      return NextResponse.json({
        success: true,
        message: "Tracking information refreshed.",
        data: {
          awbCode: shipping.awbCode,
          currentStatus,
          shipmentStatus:
            updated?.shipmentStatus ||
            shipping.shipmentStatus,
          trackingUrl:
            updated?.trackingUrl ||
            shipping.trackingUrl,
          trackingResponse: result,
        },
      });
    }

    return NextResponse.json(
      {
        success: false,
        message: "Unsupported shipment action.",
      },
      { status: 400 },
    );
  } catch (error) {
    console.error("Shiprocket management error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Something went wrong while managing the shipment.";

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