// "use client";

// import { useMemo, useState } from "react";
// import { QRCodeSVG } from "qrcode.react";
// import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
// import { Button } from "@/components/ui/button";
// import { Separator } from "@/components/ui/separator";
// import { deleteOrder } from "@/helper/order/action";
// import { toast } from "./ui/toast";
// import TransactionConfirmation from "./TransactionConfirmation";

// const PaymentDialog = ({
//   open,
//   onOpenChange,
//   order,
//   amount,
//   upiId,
//   merchantName,
// }: any) => {
//   const [openTransactionModel, setOpenTransactionModel] = useState(false);
//   // Generate UPI payment QR data
//   const qrValue = useMemo(() => {
//     return `upi://pay?pa=${upiId}&pn=${encodeURIComponent(
//       merchantName,
//     )}&am=${amount}&cu=INR&tn=${encodeURIComponent(`Order ${order?.id}`)}`;
//   }, [upiId, merchantName, amount, order?.id]);

//   const handleCancelPayment = async () => {
//     const response = await deleteOrder(order.orderId);

//     if (response.success) {
//       onOpenChange(false);

//       toast.add({
//         type: "success",
//         title: "Payment Canceled!",
//         description: "Your payment has been canceled successfully.",
//       });
//     }
//   };

//   return (
//     <>
//       {
//         <TransactionConfirmation
//           open={openTransactionModel}
//           onOpenChange={setOpenTransactionModel}
//           order={order}
//           onBack={onOpenChange}
//         />
//       }
//       <Dialog open={open} onOpenChange={onOpenChange}>
//         <DialogContent
//           showCloseButton={false}
//           className="
//           w-[calc(100%-24px)]
//           sm:max-w-[565px]
//           max-h-[92dvh]
//           p-0 gap-0
//           overflow-hidden
//           rounded-xl
//           border-none
//           flex flex-col
//           [&>button]:text-white
//           [&>button]:opacity-80
//           [&>button]:hover:opacity-100
//         "
//         >
//           {/* Header */}
//           <div className="bg-[#A1351B] text-white px-5 sm:px-7 py-5 shrink-0">
//             <DialogTitle className="text-xl sm:text-2xl font-bold">
//               {merchantName}
//             </DialogTitle>

//             <div className="mt-3 inline-flex items-center bg-[#A1351B] px-4 py-2 text-sm font-semibold">
//               Order Number: {order?.orderNumber}
//             </div>
//           </div>

//           {/* Scrollable Content */}
//           <div className="flex-1 overflow-y-auto p-4 sm:p-6">
//             <div className="border border-gray-200 p-4 sm:p-6 flex flex-col items-center text-center">
//               {/* QR Code */}
//               <div className="border border-gray-300 p-2 sm:p-3">
//                 <QRCodeSVG
//                   value={qrValue}
//                   size={250}
//                   level="H"
//                   includeMargin={false}
//                   className="w-[190px] h-[190px] sm:w-[250px] sm:h-[250px]"
//                 />
//               </div>

//               {/* UPI ID */}
//               <div className="mt-3 bg-gray-100 px-4 py-2 text-sm sm:text-base font-medium text-gray-700">
//                 {upiId}
//               </div>

//               {/* Instructions */}
//               <p className="mt-5 text-sm sm:text-base leading-7 text-gray-600">
//                 Scan the QR Code with any UPI apps like BHIM, Paytm, Google Pay,
//                 PhonePe or any Banking UPI app to make payment for this order.
//                 After successful payment, enter the UPI Reference ID or
//                 Transaction Number and your UPI ID in the next screen and submit
//                 the form. We will manually verify this payment against your
//                 12-digits UPI Reference ID or Transaction Number (e.g.
//                 301422121258) and your UPI ID.
//               </p>

//               {/* UPI Apps */}
//               <div className="mt-5 flex items-center justify-center gap-4 sm:gap-6 flex-wrap">
//                 <span className="font-bold text-sm text-blue-700">
//                   Google Pay
//                 </span>

//                 <span className="font-bold text-sm text-purple-700">
//                   PhonePe
//                 </span>

//                 <span className="font-bold text-sm text-blue-800">Paytm</span>

//                 <span className="font-bold text-sm text-green-700">BHIM</span>
//               </div>
//             </div>
//           </div>

//           {/* Footer */}
//           <Separator />

//           <div className="px-4 sm:px-6 py-4 flex items-center justify-between gap-3 bg-white shrink-0">
//             <div className="text-xl sm:text-3xl font-semibold whitespace-nowrap">
//               ₹ {Number(amount).toFixed(2)}
//             </div>

//             <div className="flex items-center gap-2 justify-between">
//               <Button
//                 type="button"
//                 variant="destructive"
//                 onClick={handleCancelPayment}
//               >
//                 Cancel Payment
//               </Button>
//               <Button
//                 onClick={() => setOpenTransactionModel(true)}
//                 className="bg-[#A1351B] text-white"
//               >
//                 Ok done!
//               </Button>
//             </div>
//           </div>
//         </DialogContent>
//       </Dialog>
//     </>
//   );
// };

// export default PaymentDialog;

"use client";

import { useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { deleteOrder } from "@/helper/order/action";
import { toast } from "./ui/toast";
import TransactionConfirmation from "./TransactionConfirmation";

type PaymentDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: any;
  amount: number;
  upiId: string;
  merchantName: string;
};

const PaymentDialog = ({
  open,
  onOpenChange,
  order,
  amount,
  upiId,
  merchantName,
}: PaymentDialogProps) => {
  const [openTransactionModel, setOpenTransactionModel] = useState(false);

  const [cancelLoading, setCancelLoading] = useState(false);

  // Create standard UPI payment URL.
  const qrValue = useMemo(() => {
    if (!upiId || !merchantName || !amount || !order?.id) {
      return "";
    }

    const params = new URLSearchParams({
      pa: upiId,
      pn: merchantName,
      tr: String(order?.orderNumber || order?.id),
      tn: `Order ${order?.orderNumber || order?.id}`,
      am: Number(amount).toFixed(2),
      cu: "INR",
    });

    return `upi://pay?${params.toString()}`;
  }, [upiId, merchantName, amount, order?.id, order?.orderNumber]);

  // Generate app-specific payment URLs.
  const getPaymentUrl = (app: "phonepe" | "paytm" | "upi") => {
    if (!qrValue) return "";

    switch (app) {
      case "phonepe":
        return qrValue.replace("upi://pay?", "phonepe://pay?");

      case "paytm":
        return qrValue.replace("upi://pay?", "paytmmp://pay?");

      default:
        return qrValue;
    }
  };

  // Open selected UPI application.
  const handleUPIPayment = (app: "phonepe" | "paytm" | "upi") => {
    const paymentUrl = getPaymentUrl(app);

    if (!paymentUrl) {
      toast.add({
        type: "error",
        title: "Payment unavailable",
        description: "Unable to generate payment link.",
      });
      return;
    }

    // This must execute directly from the button click.
    window.location.href = paymentUrl;
  };

  // Cancel order/payment.
  const handleCancelPayment = async () => {
    try {
      setCancelLoading(true);

      const response = await deleteOrder(order.id);

      if (response.success) {
        onOpenChange(false);

        toast.add({
          type: "success",
          title: "Payment Canceled!",
          description: "Your payment has been canceled successfully.",
        });
      } else {
        toast.add({
          type: "error",
          title: "Unable to cancel",
          description: response.message || "Please try again.",
        });
      }
    } catch (error) {
      console.error("Cancel payment error:", error);

      toast.add({
        type: "error",
        title: "Something went wrong",
        description: "Unable to cancel your order.",
      });
    } finally {
      setCancelLoading(false);
    }
  };

  return (
    <>
      <TransactionConfirmation
        open={openTransactionModel}
        onOpenChange={setOpenTransactionModel}
        order={order}
        onBack={onOpenChange}
      />

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          showCloseButton={false}
          className="
            w-[calc(100%-24px)]
            sm:max-w-[565px]
            max-h-[92dvh]
            p-0 gap-0
            overflow-hidden
            rounded-xl
            border-none
            flex flex-col
          "
        >
          {/* Header */}
          <div className="bg-[#A1351B] text-white px-5 sm:px-7 py-5 shrink-0">
            <DialogTitle className="text-xl sm:text-2xl font-bold">
              {merchantName}
            </DialogTitle>

            <div className="mt-3 inline-flex bg-white/10 px-4 py-2 text-sm font-semibold rounded-md">
              Order Number: {order?.orderNumber}
            </div>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="border border-gray-200 rounded-lg p-4 sm:p-6 flex flex-col items-center text-center">
              {/* Amount */}
              <p className="text-sm text-gray-500">Total payable amount</p>

              <h2 className="text-3xl font-bold text-[#A1351B] mt-1">
                ₹{Number(amount).toFixed(2)}
              </h2>

              <Separator className="my-5" />

              {/* QR Code */}
              <div className="border border-gray-200 rounded-lg p-3">
                {qrValue ? (
                  <QRCodeSVG
                    value={qrValue}
                    size={220}
                    level="H"
                    includeMargin
                    className="w-[190px] h-[190px] sm:w-[220px] sm:h-[220px]"
                  />
                ) : (
                  <p className="text-sm text-red-600">
                    Payment details are unavailable.
                  </p>
                )}
              </div>

              <p className="mt-3 text-sm font-medium text-gray-700">
                Scan using any UPI application
              </p>

              {/* UPI ID */}
              <div className="mt-3 bg-gray-100 rounded-md px-4 py-2 text-sm font-medium text-gray-700 break-all">
                UPI ID: {upiId}
              </div>
              {/* Merchant Name */}
              <div className="mt-3 bg-gray-100 rounded-md px-3 py-2 text-sm font-medium text-gray-700 break-all">
                MERCHANT NAME: RAVINDRA SINGH
              </div>

              {/* Payment Buttons */}
              <div className="w-full mt-6 space-y-3">
                <p className="text-sm font-semibold text-gray-700">
                  Or pay directly using your UPI app
                </p>

                {/* Generic UPI */}
                <Button
                  type="button"
                  onClick={() => handleUPIPayment("upi")}
                  disabled={!qrValue}
                  className="
                    w-full h-12
                    bg-[#A1351B]
                    hover:bg-[#852b17]
                    text-white
                    font-semibold
                  "
                >
                  Pay by any UPI app
                </Button>

                {/* PhonePe */}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleUPIPayment("phonepe")}
                  disabled={!qrValue}
                  className="
                    w-full h-12
                    border-[#5F259F]
                    text-[#5F259F]
                    hover:bg-purple-50
                    font-semibold
                  "
                >
                  Pay with PhonePe
                </Button>

                {/* Paytm */}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleUPIPayment("paytm")}
                  disabled={!qrValue}
                  className="
                    w-full h-12
                    border-[#00A5E5]
                    text-[#0088CC]
                    hover:bg-blue-50
                    font-semibold
                  "
                >
                  Pay with Paytm
                </Button>
              </div>

              {/* Instructions */}
              <div className="mt-6 text-left w-full bg-amber-50 border border-amber-200 rounded-lg p-4">
                <p className="text-sm font-semibold text-gray-800 mb-2">
                  Payment instructions
                </p>

                <ul className="text-sm leading-6 text-gray-600 list-disc pl-5 space-y-1">
                  <li>Select your preferred UPI application.</li>
                  <li>
                    The merchant name should be Ravindra Singh only, so verify
                    amount and name before paying.
                  </li>
                  <li>Complete payment using your UPI PIN.</li>
                  <li>Return to this website after payment.</li>
                  <li>Enter your UPI Reference ID (UTR) in the next screen.</li>
                </ul>
              </div>

              <p className="mt-4 text-xs text-gray-500 leading-5">
                Your payment will be manually verified against your UPI
                transaction reference number and UPI ID.
              </p>
            </div>
          </div>

          {/* Footer */}
          <Separator />

          <div className="px-4 sm:px-6 py-4 flex flex-col-reverse sm:flex-row items-center justify-between gap-3 bg-white shrink-0">
            <Button
              type="button"
              variant="destructive"
              onClick={handleCancelPayment}
              disabled={cancelLoading}
              className="w-full sm:w-auto"
            >
              {cancelLoading ? "Canceling..." : "Cancel Payment"}
            </Button>

            <Button
              type="button"
              onClick={() => setOpenTransactionModel(true)}
              className="w-full sm:w-auto bg-[#A1351B] hover:bg-[#852b17] text-white"
            >
              I&apos;ve Paid - Continue
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default PaymentDialog;
