import Link from "next/link";
import { ArrowRight } from "lucide-react";
import BookShelf from "@/components/BookShelf";

export default function BooksOffer() {
  return (
    <section id="books" className="bg-[#f3f6fc]">
      <div className="container-x py-14 md:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[0.75rem] font-bold uppercase tracking-[0.22em] text-[#1c4cb0]">Service guides</p>
            <h2 className="mt-2 text-3xl font-black uppercase tracking-tight text-[#0c2556] md:text-4xl">Pick your <span className="text-[#1c4cb0]">uniform guide</span></h2>
          </div>
          <Link href="/books" className="inline-flex items-center gap-2 text-sm font-bold text-[#1c4cb0] hover:underline">See the Books page <ArrowRight size={16} /></Link>
        </div>
        <div className="mt-8"><BookShelf /></div>
      </div>
    </section>
  );
}
