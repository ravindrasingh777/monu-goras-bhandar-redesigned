"use client";
import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Eye,
  LucidePackageSearch,
  PackageX,
  Pencil,
  Truck,
} from "lucide-react";
import OrderViewModel from "./OrderViewModel";
import OrderEditModel from "./OrderEditModel";
import ShiprocketOrderModal from "./ShiprocketOrderModel";
import { useRouter } from "next/navigation";
import { handleShiprocketAction } from "@/lib/handleShiprocketAction";
import { toast } from "@/components/ui/toast";

function OrderTable({ orders }: any) {
  const router = useRouter();
  const [openViewModel, setOpenViewModel] = React.useState(false);
  const [openEditModel, setOpenEditModel] = React.useState(false);
  const [openCreateShiprocketModel, setOpenCreateShiprocketModel] =
    React.useState(false);
  const [selectedOrderId, setSelectedOrderId] = React.useState<string | null>(
    null,
  );
  const [selectedOrderDetails, setSelectedOrderDetails] =
    React.useState<any>(null);

  const handleOpenModel = async (orderId: any) => {
    setSelectedOrderId(orderId);
    setOpenViewModel(true);
  };

  const handleEditOrder = (order: any) => {
    setOpenEditModel(true);
    setSelectedOrderDetails(order);
  };

  const handleCreateShiprocketOrder = async (orderId: any) => {
    setSelectedOrderId(orderId);
    setOpenCreateShiprocketModel(true);
  };

  const handleCreateShipment = async (data: {
    orderId: string;
    weight: number;
    length: number;
    breadth: number;
    height: number;
  }) => {
    try {
      // Step 1: Create order and shipment on Shiprocket
      const response = await fetch("/api/shiprocket/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Shipment creation failed");
      }

      // Step 2: Assign AWB using the already selected courier
      await handleShiprocketAction(data.orderId, "assign_awb");

      // Step 3: Generate shipping label
      await handleShiprocketAction(data.orderId, "generate_label");

      // Step 4: Schedule pickup
      const today = new Date();
      const pickupDate = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0"),
      ].join("-");

      await handleShiprocketAction(data.orderId, "schedule_pickup", pickupDate);

      // Step 5: Generate manifest
      await handleShiprocketAction(data.orderId, "generate_manifest");

      // Success
      setOpenCreateShiprocketModel(false);
      setSelectedOrderId(null);

      router.refresh();

      toast.add({
        title: "Shipment Created",
        description:
          "The shipment has been successfully created and processed.",
        type: "success",
      });
    } catch (error: any) {
      console.error("Shiprocket shipment error:", error);
      toast.add({
        title: "Shipment Failed",
        description: error.message || "Shipment processing failed",
        type: "error",
      });
    }
  };

  const handleCancelShipment = async (
    awbCode: string,
    shiprocketOrderId: string,
  ) => {
    try {
      if (!awbCode) {
        throw new Error("AWB code is missing. Cannot cancel shipment.");
      }
      const response = await fetch("/api/shiprocket/cancel-shipment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          awbCode: awbCode,
          shiprocketOrderId: shiprocketOrderId,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message);
      }

      toast.add({
        title: "Shipment Cancelled",
        description:
          result.message || "The shipment has been successfully cancelled.",
        type: "success",
      });

      console.log("Cancellation response:", result);
    } catch (error: any) {
      console.error("Cancellation error:", error);
      toast.add({
        title: "Cancellation Failed",
        description: error.message || "Failed to cancel the shipment.",
        type: "error",
      });
    }
  };

  const handleTrackShipment = async (orderId: string) => {
    try {
      if (!orderId) {
        throw new Error("Order ID is missing. Cannot track shipment.");
      }
      const response = await handleShiprocketAction(orderId, "sync_tracking");

      if (!response.success) {
        toast.add({
          title: "Tracking Failed",
          description:
            response.message || "Failed to retrieve tracking information.",
          type: "error",
        });
        return;
      }

      router.push(response?.data?.trackingUrl);

      // router.push(`/admin/orders/${orderId}/track`);
    } catch (error: any) {
      console.error("Tracking error:", error);
      toast.add({
        title: "Tracking Failed",
        description:
          error.message || "Failed to retrieve tracking information.",
        type: "error",
      });
    }
  };

  return (
    <>
      {openViewModel && selectedOrderId && (
        <OrderViewModel
          orderId={selectedOrderId}
          open={openViewModel}
          onClose={() => {
            setOpenViewModel(false);
          }}
        />
      )}
      {openEditModel && (
        <OrderEditModel
          orderDetails={selectedOrderDetails}
          open={openEditModel}
          onClose={() => {
            setOpenEditModel(false);
          }}
        />
      )}
      {openCreateShiprocketModel && selectedOrderId && (
        <ShiprocketOrderModal
          open={openCreateShiprocketModel}
          orderId={selectedOrderId}
          onClose={() => {
            setOpenCreateShiprocketModel(false);
            setSelectedOrderId(null);
          }}
          onCreate={handleCreateShipment}
        />
      )}
      <div className="w-full space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Orders</h2>
          <p className="text-sm text-muted-foreground">
            Manage and monitor your store orders.
          </p>
        </div>

        <div className="w-full overflow-x-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order Number | Email | Phone</TableHead>
                <TableHead>Subtotal</TableHead>
                <TableHead>Discount</TableHead>
                <TableHead>Shipping Cost</TableHead>
                <TableHead>Total Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created At</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {orders?.map((order: any) => (
                <TableRow key={order.id}>
                  <TableCell>
                    <div className="flex min-w-[220px] items-center gap-3">
                      <div className="min-w-0">
                        <p className="font-medium">{order.orderNumber}</p>
                        <p className="max-w-[250px] truncate text-sm text-muted-foreground">
                          {order.email}
                        </p>
                        <p className="max-w-[200px] truncate text-sm text-muted-foreground">
                          {order.phone}
                        </p>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell>
                    <p className="max-w-[200px] truncate text-sm text-muted-foreground">
                      ₹{order.subtotal}
                    </p>
                  </TableCell>

                  <TableCell>
                    <p className="max-w-[200px] truncate text-sm text-muted-foreground">
                      ₹{order.discountAmount}
                    </p>
                  </TableCell>

                  <TableCell>
                    <p className="max-w-[200px] truncate text-sm text-muted-foreground">
                      ₹{order.shippingFee}
                    </p>
                  </TableCell>

                  <TableCell>
                    <p className="max-w-[200px] truncate text-sm text-muted-foreground">
                      ₹{order.totalAmount}
                    </p>
                  </TableCell>

                  <TableCell>
                    <Badge
                      variant={
                        order.status == "pending" ? "secondary" : "default"
                      }
                    >
                      {order.status}
                    </Badge>
                  </TableCell>

                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                    {new Date(order.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button
                        onClick={() => handleOpenModel(order.id)}
                        variant="outline"
                        className="cursor-pointer text-blue-500"
                      >
                        <Eye />
                      </Button>
                      <Button
                        onClick={() => handleEditOrder(order)}
                        variant="outline"
                        className="cursor-pointer"
                      >
                        <Pencil />
                      </Button>
                      <Button
                        onClick={() => handleCreateShiprocketOrder(order.id)}
                        variant="outline"
                        className="cursor-pointer text-green-500"
                      >
                        <Truck />
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() =>
                          handleCancelShipment(
                            order.awbCode,
                            order?.shiprocketOrderId,
                          )
                        }
                        className="cursor-pointer text-red-500"
                      >
                        <PackageX />
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => handleTrackShipment(order.id)}
                        className="cursor-pointer text-blue-500"
                      >
                        <LucidePackageSearch />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}

              {orders?.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="h-24 text-center text-muted-foreground"
                  >
                    No orders found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </>
  );
}

export default OrderTable;
