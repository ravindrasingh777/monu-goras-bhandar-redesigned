import { Suspense } from "react";
import { getAllOrders } from "@/helper/order/action";
import OrderTable from "./OrderTable";

async function OrdersListing() {
  const orders = await getAllOrders();
  return (
    <>
      <div className="w-full p-4">
        <OrderTable orders={orders?.data} />
      </div>
    </>
  );
}

export default function page() {
  return (
    <div>
      <Suspense fallback={<p>Loading orders...</p>}>
        <OrdersListing />
      </Suspense>
    </div>
  );
}
