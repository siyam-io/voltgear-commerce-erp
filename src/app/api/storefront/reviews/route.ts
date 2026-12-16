import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { CACHE_TAGS, revalidateStorefrontTags } from "@/lib/cache";

const reviewSchema = z.object({
  productId: z.string().min(1),
  reviewerName: z.string().min(2).max(80),
  reviewerEmail: z.string().email().optional().or(z.literal("")),
  rating: z.number().int().min(1).max(5),
  title: z.string().min(2).max(140),
  comment: z.string().min(5).max(1500),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Please complete all review fields" },
        { status: 400 }
      );
    }

    const user = await getCurrentUser();
    const product = await prisma.product.findUnique({ where: { id: parsed.data.productId } });
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const review = await prisma.review.create({
      data: {
        productId: product.id,
        userId: user?.id ?? null,
        reviewerName: parsed.data.reviewerName.trim(),
        reviewerEmail: parsed.data.reviewerEmail || user?.email || null,
        rating: parsed.data.rating,
        title: parsed.data.title.trim(),
        comment: parsed.data.comment.trim(),
        status: "APPROVED",
      },
    });

    revalidateStorefrontTags([CACHE_TAGS.products], "storefront:");
    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/storefront/reviews]", err);
    return NextResponse.json({ error: "Failed to submit review" }, { status: 500 });
  }
}
