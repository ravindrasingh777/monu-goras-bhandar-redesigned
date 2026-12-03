type ShiprocketAction =
  | "assign_awb"
  | "generate_label"
  | "schedule_pickup"
  | "generate_manifest"
  | "sync_tracking";

export const handleShiprocketAction = async (
  orderId: string,
  action: ShiprocketAction,
  pickupDate?: string,
) => {
  const response = await fetch(
    "/api/shiprocket/manage-shipment",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        orderId,
        action,
        pickupDate,
      }),
    },
  );

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(
      result.message || "Shiprocket operation failed.",
    );
  }

  // Open generated documents.
  if (action === "generate_label" && result.data?.labelUrl) {
    window.open(result.data.labelUrl, "_blank", "noopener,noreferrer");
  }

  if (
    action === "generate_manifest" &&
    result.data?.manifestUrl
  ) {
    window.open(
      result.data.manifestUrl,
      "_blank",
      "noopener,noreferrer",
    );
  }

  // Refresh your orders table.
//   setRefreshTable((previous) => !previous);

  return result;
};