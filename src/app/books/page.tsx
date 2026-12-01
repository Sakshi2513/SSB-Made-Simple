import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import BookShelf from "@/components/BookShelf";

export const metadata: Metadata = { title: "Service Guides: Army, Navy, Air Force", description: "Complete SSB guides for the Indian Army, Navy and Air Force. Read the first 8 pages free." };

export default function BooksPage() {
  return (
    <>
      <PageHero image="page-study|wat" title="Service Guides" subtitle="Army, Navy and Air Force: complete guides for SSB aspirants." />
      <section className="bg-[#f3f6fc]"><div className="container-x py-12"><BookShelf /></div></section>
    </>
  );
}
