import { Skeleton } from "@/components/ui/skeleton";

export default function ProductDetailsSkeleton() {
  return (
    <main className="min-h-screen bg-[#fbf8f2]">
      <div className="container mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-10">
        {/* Breadcrumb */}
        <div className="mb-8 flex items-center gap-2">
          <Skeleton className="h-4 w-12" />
          <Skeleton className="h-3 w-3 rounded-full" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-3 w-3 rounded-full" />
          <Skeleton className="h-4 w-32" />
        </div>

        {/* Product Main Section */}
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
          {/* Product Images */}
          <div className="space-y-4">
            <Skeleton className="aspect-square w-full rounded-3xl bg-[#e9e3d9]" />

            {/* Thumbnail Images */}
            <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton
                  key={index}
                  className="aspect-square rounded-xl bg-[#e9e3d9]"
                />
              ))}
            </div>
          </div>

          {/* Product Information */}
          <div className="flex flex-col space-y-6">
            {/* Category */}
            <Skeleton className="h-5 w-24 rounded-full" />

            {/* Title */}
            <div className="space-y-3">
              <Skeleton className="h-9 w-full max-w-md sm:h-11" />
              <Skeleton className="h-9 w-3/4 sm:h-11" />
            </div>

            {/* Rating */}
            <div className="flex items-center gap-3">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-4 w-20" />
            </div>

            {/* Price */}
            <div className="flex items-center gap-3">
              <Skeleton className="h-9 w-32 sm:h-10" />
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>

            <Skeleton className="h-px w-full bg-[#e9e3d9]" />

            {/* Short Description */}
            <div className="space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-2/3" />
            </div>

            {/* Weight / Variant */}
            <div className="space-y-3">
              <Skeleton className="h-5 w-28" />
              <div className="flex flex-wrap gap-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-10 w-20 rounded-xl" />
                ))}
              </div>
            </div>

            {/* Quantity and Cart */}
            <div className="flex flex-wrap items-center gap-3">
              <Skeleton className="h-12 w-32 rounded-full" />
              <Skeleton className="h-12 min-w-40 flex-1 rounded-full" />
            </div>

            {/* Delivery Check */}
            <div className="rounded-2xl border border-[#e9e3d9] bg-white p-4">
              <Skeleton className="mb-4 h-5 w-36" />
              <div className="flex gap-2">
                <Skeleton className="h-11 flex-1 rounded-xl" />
                <Skeleton className="h-11 w-24 rounded-xl" />
              </div>
              <Skeleton className="mt-3 h-3 w-3/4" />
            </div>

            {/* Product Benefits */}
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 rounded-xl bg-white p-3"
                >
                  <Skeleton className="size-9 shrink-0 rounded-full" />
                  <Skeleton className="h-4 w-24" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Product Details Tabs */}
        <section className="mt-16 space-y-8 border-t border-[#e9e3d9] pt-10">
          <div className="flex flex-wrap gap-6 border-b border-[#e9e3d9] pb-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-6 w-24" />
            ))}
          </div>

          <div className="max-w-3xl space-y-4">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-4/6" />
          </div>
        </section>

        {/* Customer Reviews */}
        <section className="mt-16 space-y-6">
          <Skeleton className="h-8 w-56" />

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="space-y-4 rounded-2xl border border-[#e9e3d9] bg-white p-6"
              >
                <Skeleton className="h-5 w-28" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <div className="flex items-center gap-3 pt-3">
                  <Skeleton className="size-10 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
