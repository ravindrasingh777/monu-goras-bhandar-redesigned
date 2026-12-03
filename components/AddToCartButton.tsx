"use client";

import { useCartStore } from "@/store/cart-store";
import { toast } from "./ui/toast";
import { Button } from "./ui/button";
import { Info, ShoppingCartPlus } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";

export default function AddToCartButton({ product }: any) {
  const addToCart = useCartStore((state) => state.addToCart);

  const handleAddToCart = () => {
    addToCart({
      id: product.id,
      title: product.title,
      sku: product.sku,
      price: Number(product.price),
      final_price: Number(product.final_price),
      bannerImage: product.bannerImage,
      quantity: 1,
      weight: product.weight,
      length: product.length,
      width: product.width,
      height: product.height,
    });

    toast.add({
      title: "Added to Cart",
      description: `${product.title} has been added to your cart.`,
    });
  };

  return (
    <div className="flex items-center justify-start gap-3">
      <Button
        disabled={
          product.is_active === false || product.remarks === "OUT OF STOCK"
        }
        onClick={(e) => {
          e.preventDefault();
          handleAddToCart();
        }}
        type="button"
        className={`mt-2 h-[50px] ${product.is_active === false || product.remarks === "OUT OF STOCK" ? "w-48" : "w-full"} rounded-full bg-[#a83218] text-base font-semibold tracking-wide text-white shadow-sm transition-all duration-200 hover:bg-[#902a15] ${
          product.is_active === false || product.remarks === "OUT OF STOCK"
            ? "cursor-not-allowed opacity-50"
            : "hover:shadow-md active:scale-[0.98]"
        }`}
      >
        <ShoppingCartPlus size={19} />
        Add To Cart
      </Button>

      {(product.is_active === false || product.remarks === "OUT OF STOCK") && (
        <div className="mt-2">
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  aria-label="Why is this product unavailable?"
                  className="flex size-9 items-center justify-center rounded-full border border-[#a83218]/20 bg-[#a83218]/5 text-[#a83218] transition-colors hover:bg-[#a83218]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a83218]/40"
                >
                  <Info size={17} />
                </button>
              }
            />
            <TooltipContent
              side="top"
              className="max-w-[260px] rounded-xl px-3 py-2 text-center text-sm leading-relaxed"
            >
              <p>
                This product is currently unavailable for purchase because
                delivery takes time and during the delivery it will be expires.
                if you really want to buy this product in jaipur then please contact us on WhatsApp or call us.
              </p>
            </TooltipContent>
          </Tooltip>
        </div>
      )}
    </div>
  );
}
