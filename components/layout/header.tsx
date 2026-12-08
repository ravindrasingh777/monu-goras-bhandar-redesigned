"use client";

import { Suspense, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Leaf,
  Menu,
  ShoppingBag,
  ShoppingCartPlus,
  Trash2,
  Minus,
  Plus,
} from "lucide-react";

import Container from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

import { navLinks, whatsappLink } from "@/data/site";
import { useCartStore } from "@/store/cart-store";

import Image from "next/image";
import Link from "next/link";
import logo from "../../public/favicon.ico";
import { usePathname } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa6";

// ------------------------------------
// Active Navigation Helper
// ------------------------------------

function isActiveLink(pathname: string, href: string) {
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}

// ------------------------------------
// Desktop Navigation
// ------------------------------------

function DesktopNavigation() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main navigation"
      className="hidden items-center gap-7 md:flex"
    >
      {navLinks.map((link) => {
        const isActive = isActiveLink(pathname, link.href);

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isActive ? "page" : undefined}
            className={`relative py-2 text-sm font-medium transition-colors duration-200 ${
              isActive
                ? "text-[#A1351B] after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:rounded-full after:bg-[#A1351B]"
                : "text-muted-foreground hover:text-[#A1351B]"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

// ------------------------------------
// Mobile Navigation
// ------------------------------------

function MobileNavigation() {
  const pathname = usePathname();

  return (
    <div className="flex flex-col gap-1.5">
      {navLinks.map((link) => {
        const Icon = link.icon;
        const isActive = isActiveLink(pathname, link.href);

        return (
          <SheetClose key={link.href}>
            <Link
              href={link.href}
              aria-current={isActive ? "page" : undefined}
              className={`group flex items-center justify-between rounded-xl px-3 py-3.5 transition-all duration-200 ${
                isActive ? "bg-[#f6ead0]" : "hover:bg-[#f6ead0]"
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-lg shadow-sm transition-all duration-200 ${
                    isActive
                      ? "bg-[#A1351B] text-white"
                      : "bg-white text-[#5b6b61] group-hover:bg-[#A1351B] group-hover:text-white"
                  }`}
                >
                  <Icon className="h-[19px] w-[19px]" />
                </div>

                <span
                  className={`font-sans text-[15px] font-medium transition-colors ${
                    isActive
                      ? "text-[#A1351B]"
                      : "text-[#1c2a22] group-hover:text-[#A1351B]"
                  }`}
                >
                  {link.label}
                </span>
              </div>

              <ArrowUpRight
                className={`h-4 w-4 transition-all ${
                  isActive
                    ? "text-[#A1351B]"
                    : "text-[#a3ada5] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#A1351B]"
                }`}
              />
            </Link>
          </SheetClose>
        );
      })}
    </div>
  );
}

// ------------------------------------
// Main Header
// ------------------------------------

export default function Header() {
  const [isCartOpen, setIsCartOpen] = useState(false);

  const { items, removeFromCart, updateQuantity } = useCartStore();

  // Cart subtotal
  const subtotal = items.reduce(
    (total, item) => total + item.final_price * item.quantity,
    0,
  );

  // Cart total quantity
  const cartCount = items.reduce((total, item) => total + item.quantity, 0);

  return (
    <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 shadow-sm backdrop-blur-md">
      <Container className="flex h-[68px] items-center justify-between gap-3">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 font-display text-xl font-semibold"
        >
          <Image
            width={45}
            height={45}
            alt="Monu Goras Bhandar logo"
            src={logo}
            priority
          />

          <span className="font-display text-lg font-semibold  md:text-2xl">
            Monu Goras Bhandar
          </span>
        </Link>

        {/* Desktop Navigation */}
        <Suspense fallback={null}>
          <DesktopNavigation />
        </Suspense>

        {/* Header Actions */}
        <div className="flex shrink-0 items-center gap-2">
          {/* -------------------------------- */}
          {/* Cart Sheet */}
          {/* -------------------------------- */}

          <Sheet open={isCartOpen} onOpenChange={setIsCartOpen}>
            <SheetTrigger>
              <Button
                variant="ghost"
                className="relative h-10 rounded-full px-3 transition-colors md:bg-[#A1351B] md:text-white sm:px-5"
              >
                <ShoppingCartPlus className="h-5 w-5 shrink-0 " />

                <span className="hidden sm:inline">View Cart</span>

                {cartCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#A1351B] px-1 text-[10px] font-bold text-white ring-2 ring-white">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </Button>
            </SheetTrigger>

            <SheetContent
              side="right"
              className="flex h-full w-full flex-col border-0 bg-[#FFFAF7] p-0 sm:max-w-md"
            >
              {/* Cart Header */}
              <SheetHeader className="border-b border-[#e3e8df] px-6 pb-5 pt-6 text-left">
                <SheetTitle className="font-display text-3xl font-semibold text-[#1c2a22]">
                  Your Cart
                </SheetTitle>

                <SheetDescription className="text-sm text-[#5b6b61]">
                  {cartCount > 0
                    ? `You have ${cartCount} item${cartCount > 1 ? "s" : ""} in your cart.`
                    : "Discover our natural goodness."}
                </SheetDescription>
              </SheetHeader>

              {/* Cart Items */}
              <div className="flex-1 overflow-y-auto px-5 py-5">
                {/* Empty Cart */}
                {items.length === 0 && (
                  <div className="flex min-h-[350px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#e3e8df] bg-[#fbf8f2] px-5 py-10 text-center">
                    <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#f6ead0]">
                      <ShoppingBag className="h-7 w-7 " strokeWidth={1.5} />
                    </div>

                    <h3 className="font-display text-2xl font-medium text-[#1c2a22]">
                      Your cart is empty
                    </h3>

                    <p className="mt-2 max-w-[280px] text-sm leading-relaxed text-[#5b6b61]">
                      Looks like you haven&apos;t added anything yet. Explore
                      our natural goodness and find something you love.
                    </p>

                    <Link
                      href="/our-products"
                      onClick={() => setIsCartOpen(false)}
                      className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#A1351B] px-7 text-sm font-medium text-white transition-colors hover:bg-[#842b17]"
                    >
                      Explore Products
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                )}

                {/* Cart Product List */}
                <div className="space-y-3">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm"
                    >
                      {/* Product Image */}
                      <div className="shrink-0">
                        <Image
                          src={item.bannerImage}
                          alt={item.title}
                          width={95}
                          height={95}
                          className="h-[95px] w-[95px] rounded-xl border border-gray-100 object-cover p-1"
                        />
                      </div>

                      {/* Product Details */}
                      <div className="min-w-0 flex-1">
                        <h3 className="line-clamp-2 text-sm font-semibold text-[#1c2a22]">
                          {item.title}
                        </h3>

                        {/* Price */}
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[#A1351B]">
                            ₹{item.final_price}
                          </span>

                          <span className="text-xs text-gray-400 line-through">
                            {new Intl.NumberFormat("en-IN", {
                              style: "currency",
                              currency: "INR",
                              maximumFractionDigits: 2,
                            }).format(Number(item.price))}
                          </span>
                        </div>

                        {/* Quantity Controls */}
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <div className="flex items-center gap-3 rounded-full border border-gray-200 px-2 py-1">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${item.title}`}
                              disabled={item.quantity <= 1}
                              className="text-gray-600 cursor-pointer transition-colors hover:text-[#A1351B] disabled:cursor-not-allowed disabled:opacity-40"
                              onClick={() =>
                                updateQuantity(
                                  item.id,
                                  Math.max(1, item.quantity - 1),
                                )
                              }
                            >
                              <Minus size={14} />
                            </button>

                            <span className="min-w-4 text-center text-sm font-semibold">
                              {item.quantity}
                            </span>

                            <button
                              type="button"
                              aria-label={`Increase quantity of ${item.title}`}
                              className="text-gray-600 cursor-pointer transition-colors hover:text-[#A1351B]"
                              onClick={() =>
                                updateQuantity(item.id, item.quantity + 1)
                              }
                            >
                              <Plus size={14} />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id)}
                            className="ml-auto cursor-pointer inline-flex items-center gap-1 text-xs font-medium text-red-500 transition-colors hover:text-red-700"
                          >
                            <Trash2 size={14} />
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cart Footer */}
              <SheetFooter className="border-t border-[#e3e8df] bg-white px-6 py-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-medium text-[#5b6b61]">
                    Subtotal
                  </span>

                  <span className="font-display text-xl font-semibold text-[#1c2a22]">
                    ₹{subtotal.toFixed(2)}
                  </span>
                </div>

                <Link
                  href="/checkout"
                  onClick={() => setIsCartOpen(false)}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#A1351B] text-base font-semibold text-white shadow-sm transition-all hover:bg-[#902a15] hover:shadow-md"
                >
                  Proceed to Checkout
                  <ArrowRight size={18} />
                </Link>

                <p className="mt-2 text-center text-xs text-[#8b968d]">
                  Thank you for choosing natural goodness!
                </p>
              </SheetFooter>
            </SheetContent>
          </Sheet>

          {/* -------------------------------- */}
          {/* Mobile Menu Sheet */}
          {/* -------------------------------- */}

          <Sheet>
            <SheetTrigger>
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10 rounded-full hover:bg-[#f6ead0] md:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>

            <SheetContent
              side="right"
              className="flex h-full w-full flex-col border-l border-[#e3e8df] bg-[#fbf8f2] p-0 text-[#1c2a22] sm:max-w-sm"
            >
              {/* Mobile Menu Header */}
              <div className="border-b border-[#e3e8df] px-6 pb-6 pt-8">
                <div className="flex items-center justify-between pr-8">
                  <div>
                    <SheetTitle className="font-display text-3xl font-medium text-[#1c2a22]">
                      Explore
                    </SheetTitle>

                    <SheetDescription className="mt-1 text-sm text-[#5b6b61]">
                      Discover the goodness of nature.
                    </SheetDescription>
                  </div>

                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f6ead0]">
                    <Leaf className="h-5 w-5 text-[#A1351B]" />
                  </div>
                </div>

                <div className="mt-5 h-[2px] w-12 rounded-full bg-[#A1351B]" />
              </div>

              {/* Mobile Navigation */}
              <nav
                aria-label="Mobile navigation"
                className="flex-1 overflow-y-auto px-4 py-6"
              >
                <p className="mb-4 px-3 text-[10px] font-semibold uppercase tracking-[2px] text-[#8b968d]">
                  Main Navigation
                </p>

                <Suspense fallback={null}>
                  <MobileNavigation />
                </Suspense>
              </nav>

              {/* WhatsApp Contact Section */}
              <div className="border-t border-[#e3e8df] bg-white/60 p-5">
                <div className="mb-4">
                  <p className="font-display text-xl text-[#1c2a22]">
                    Need assistance?
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-[#5b6b61]">
                    Have questions about our products? We&apos;re just a message
                    away.
                  </p>
                </div>

                <Link
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#A1351B] font-medium text-white shadow-sm transition-all hover:bg-[#842b17]"
                  href={whatsappLink()}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FaWhatsapp size={19} />
                  Connect on WhatsApp
                </Link>

                <p className="mt-3 text-center text-[10px] tracking-wide text-[#8b968d]">
                  MADE WITH LOVE & NATURAL GOODNESS
                </p>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </Container>
    </header>
  );
}
