import {
  Home,
  ShoppingBag,
  Truck,
  Leaf,
  Info,
  Phone,
  PackageSearch,
} from "lucide-react";

export const site = {
  name: "Monu Goras Bhandar",
  phone: "+91 92521 39481",
  whatsapp: "919887700428",
  email: "ravindrasinghrss2004@gmail.com",
  address:
    "26, Phool Colony, near Mahima Public School, Sanganer, Jaipur 302029, Rajasthan",
};

export const telLink = `tel:${site.phone.replace(/\s/g, "")}`;

export const whatsappLink = (
  message = "Hi, I would like to order fresh dairy products.",
) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;

export const navLinks = [
  {
    label: "Home",
    href: "/",
    icon: Home,
    description: "Welcome to Goras",
  },
  {
    label: "Our Products",
    href: "/our-products",
    icon: ShoppingBag,
    description: "Explore our natural products",
  },
  {
    label: "About Us",
    href: "/about-us",
    icon: Info,
    description: "Discover our story and values",
  },
  {
    label: "Why Choose Us",
    href: "/#why-us",
    icon: Leaf,
    description: "Discover what makes us special",
  },
  {
    label: "Delivery",
    href: "/#delivery",
    icon: Truck,
    description: "Learn about our delivery process",
  },
  {
    label: "Track Order",
    href: "/track-order",
    icon: PackageSearch,
    description: "Track your order status",
  },
  {
    label: "Contact Us",
    href: "/contact-us",
    icon: Phone,
    description: "We're here to help you",
  },
];

export const indianStates = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

export const deliveryAreas = ["Sanganer", "Pratap Nagar", "Mansarovar"];

export const categories = [
  "All",
  "Milk",
  "Ghee",
  "Chaach",
  "Shrikhand",
  "Sweets",
] as const;
export type Category = Exclude<(typeof categories)[number], "All">;

export const testimonials = [
  {
    name: "Himanshu Jain",
    quote:
      "Affordable prices with premium quality products. I’ll definitely order again!",
    location: "Jaipur, Rajasthan",
  },
  {
    name: "Mohit Saini",
    quote:
      "Best online dairy store! Ghee is always fresh and the staff is very supportive.",
    location: "Chittorgarh, Rajasthan",
  },
  {
    name: "Mal Singh Shekhawat",
    quote:
      "Ghee tastes just like homemade. Delivery team was on time and very polite.",
    location: "Delhi, India",
  },
  {
    name: "Karan Patel",
    quote: "Smooth order process, timely delivery, and excellent ghee quality.",
    location: "Bandra, Mumbai",
  },
  {
    name: "Sobit Ali",
    quote:
      "Really impressed with the freshness and hygiene. Staff ensured a smooth delivery.",
    location: "Jaipur, Rajasthan",
  },
  {
    name: "Shivam Sharma",
    quote:
      "Amazing service and very fresh dairy products. The delivery was quick and hassle free!",
    location: "Vadodara, Gujarat",
  },
];

export const coupons = [
  { code: "WELCOME10", amount: 10 },
  { code: "SAVE50", amount: 50 },
  { code: "FIRST100", amount: 100 },
  { code: "WELCOME20", amount: 20 },
  { code: "BIGSALE150", amount: 150 },
];
