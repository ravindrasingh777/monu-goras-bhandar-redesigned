"use client";
import { Quote } from "lucide-react";
import Container from "@/components/layout/container";
import { testimonials } from "@/data/site";
import { Carousel, CarouselContent, CarouselItem } from "../ui/carousel";

import Autoplay from "embla-carousel-autoplay";
import { useMemo } from "react";

export default function Testimonials() {
  const autoplay = useMemo(
    () =>
      Autoplay({
        delay: 3000,
        stopOnInteraction: false,
        stopOnMouseEnter: true,
      }),
    [],
  );
  return (
    <section className="bg-secondary py-12 md:py-20">
      <Container className="space-y-12">
        <h2 className="font-display text-4xl font-semibold sm:text-5xl">
          What customers say
        </h2>

        <Carousel
          opts={{
            align: "start",
            loop: true,
          }}
          plugins={[autoplay]}
          className="w-full"
        >
          <CarouselContent className="-ml-6">
            {testimonials.map((t) => (
              <CarouselItem
                key={t.name}
                className="pl-6 md:basis-1/2 lg:basis-1/3"
              >
                <figure className="flex h-full min-h-[260px] flex-col justify-between gap-8 rounded-3xl bg-card p-8">
                  <Quote className="size-8 text-primary" />

                  <blockquote className="text-lg leading-relaxed">
                    &ldquo;{t.quote}&rdquo;
                  </blockquote>

                  <div>
                    <figcaption className="font-semibold">{t.name}</figcaption>
                    <p className="text-sm text-muted-foreground">
                      {t.location}
                    </p>
                  </div>
                </figure>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
      </Container>
    </section>
  );
}
