import ProductListing from "@/components/products/product-listing";
import { getAllProductsByCategory } from "@/helper/product/action";
import { Metadata } from "next";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;

  if (slug === "ghee") {
    return {
      title: "Buy Ghee Online in India | Monu Goras Bhandar",
      description:
        "Explore Goras Ghee at Monu Goras Bhandar. Check product details, available packaging and order online with delivery across India.",
      alternates: {
        canonical: "/our-products/organic-cow-ghee",
      },
    };
  }

  return {
    title: `${slug} | Monu Goras Bhandar`,
  };
}

export default async function CategoryProductsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const products = await getAllProductsByCategory(slug);

  return (
    <div>
      <ProductListing products={products} />
    </div>
  );
}
