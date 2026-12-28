import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const PILLARS = [
  {
    number: '01',
    title: 'Natural Fibres & Clays',
    body: 'We source European flax linen, rain-fed Indian organic cotton, lead-free glazes, and unlacquered brass that patinates gracefully with everyday use.',
  },
  {
    number: '02',
    title: 'Small-Batch Craft',
    body: 'Rather than chasing seasonal volume, every collection is produced in numbered runs with partner workshops across Bengaluru, Jaipur, and Bhagalpur.',
  },
  {
    number: '03',
    title: 'Quiet Utility',
    body: 'Clean proportions, neutral palettes, and thoughtful details allow each piece to live comfortably alongside what you already own for years to come.',
  },
];

const METRICS = [
  { value: '34', label: 'Artisan & Studio Partners' },
  { value: '100%', label: 'Plastic-Free Packaging' },
  { value: '48 hrs', label: 'Average Dispatch Time' },
];

export default function AboutPage() {
  return (
    <div className="animate-fade-in">
      {/* Opening header */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-stone-500">Our Story</p>
        <h1 className="mt-3 max-w-3xl font-serif text-4xl font-medium leading-[1.1] tracking-tight text-stone-950 sm:text-5xl lg:text-6xl">
          Objects shaped by restraint, warmth, and everyday Indian craft.
        </h1>

        <div className="mt-12 grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="overflow-hidden rounded-sm bg-stone-200/70 lg:col-span-7">
            <img
              src="/images/about-studio.jpg"
              alt="Kora Studio sunlit atelier with hand-thrown ceramics and unbleached linen swatches"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
          <div className="space-y-5 text-sm leading-relaxed text-stone-700 sm:text-base lg:col-span-5">
            <p>
              Founded in Bengaluru in 2022, Kora Studio began with a simple question: why is it so
              hard to find calm, well-proportioned essentials that honour traditional Indian
              craftsmanship without feeling ornate?
            </p>
            <p>
              The word <em>kora</em> refers to unbleached, raw fabric fresh off the loom — pure,
              honest, and ready to soften with time. That sensibility guides everything we release,
              from heavyweight linen overshirts to hand-thrown stoneware mugs.
            </p>
            <p>
              Every garment and home object is designed in-house, priced transparently in INR, and
              built to stay in rotation season after season.
            </p>
          </div>
        </div>
      </section>

      {/* Mission band */}
      <section className="border-y border-stone-200 bg-stone-100/70">
        <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-stone-500">
            Our Mission
          </p>
          <blockquote className="mt-4 font-serif text-3xl font-normal italic leading-snug text-stone-900 sm:text-4xl">
            “To make fewer, better things — slowing down the pace of modern consumption through
            tactile quality and timeless form.”
          </blockquote>
        </div>
      </section>

      {/* Craft pillars */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          {PILLARS.map((pillar) => (
            <div key={pillar.number} className="border-t border-stone-300 pt-6">
              <span className="font-mono text-xs text-stone-400">{pillar.number}</span>
              <h2 className="mt-3 text-lg font-medium text-stone-950">{pillar.title}</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-stone-600">{pillar.body}</p>
            </div>
          ))}
        </div>

        {/* Metrics row */}
        <div className="mt-16 grid grid-cols-1 gap-8 rounded-md border border-stone-200 bg-white px-6 py-10 text-center sm:grid-cols-3 sm:px-10">
          {METRICS.map((item) => (
            <div key={item.label}>
              <p className="font-serif text-4xl font-medium text-stone-950">{item.value}</p>
              <p className="mt-1 text-xs uppercase tracking-[0.14em] text-stone-500">
                {item.label}
              </p>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-14 text-center">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-stone-900 px-7 py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-stone-50 transition-colors hover:bg-stone-800"
          >
            Explore the Collection
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
