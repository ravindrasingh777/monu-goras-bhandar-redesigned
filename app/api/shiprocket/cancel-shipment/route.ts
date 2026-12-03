
import { NextRequest, NextResponse } from "next/server";
import { getShiprocketToken } from "@/lib/shiprocket";

const SHIPROCKET_BASE_URL =
  "https://apiv2.shiprocket.in/v1/external";

export async function POST(req: NextRequest) {
  try {
    const { awbCode, shiprocketOrderId } = await req.json();

    if (!awbCode) {
      return NextResponse.json(
        { success: false, message: "AWB number is required" },
        { status: 400 }
      );
    }

    const token = await getShiprocketToken();

    const response = await fetch(
      `${SHIPROCKET_BASE_URL}/orders/cancel/shipment/awbs`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          awbs: [String(awbCode)],
        }),
      }
    );

    const result = await response.json().catch(() => null);

    if (!response.ok) {
      return NextResponse.json(
        {
          success: false,
          message: result?.message || "Shipment cancellation failed",
          data: result,
        },
        { status: response.status }
      );
    }

     await fetch(
      `${SHIPROCKET_BASE_URL}/orders/cancel`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ids: [Number(shiprocketOrderId)],
        }),
      }
    );

    return NextResponse.json({
      success: true,
      message: result?.message || "Cancellation request submitted",
      data: result,
    });
  } catch (error) {
    console.error("Shiprocket cancellation error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Something went wrong",
      },
      { status: 500 }
    );
  }
}
