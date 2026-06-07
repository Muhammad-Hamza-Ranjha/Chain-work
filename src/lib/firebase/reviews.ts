import {
  collection,
  getDocs,
  orderBy,
  query,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase/client";
import {
  COLLECTIONS,
  type Review,
  type SerializedReview,
} from "@/lib/firebase/schema";
import { serializeReview } from "@/lib/firebase/serialize";

function reviewsCollection() {
  return collection(db, COLLECTIONS.reviews);
}

export async function listReviewsForUser(
  userId: string
): Promise<SerializedReview[]> {
  const q = query(
    reviewsCollection(),
    where("revieweeId", "==", userId),
    orderBy("createdAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => serializeReview(d.data() as Review));
}

export async function listReviewsByReviewer(
  userId: string
): Promise<SerializedReview[]> {
  const q = query(
    reviewsCollection(),
    where("reviewerId", "==", userId),
    orderBy("createdAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => serializeReview(d.data() as Review));
}

export async function listReviewsByGig(
  gigId: string
): Promise<SerializedReview[]> {
  const q = query(
    reviewsCollection(),
    where("gigId", "==", gigId),
    orderBy("createdAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => serializeReview(d.data() as Review));
}

/**
 * For "have I already reviewed this contract?" checks — keyed by reviewer.
 * Returns the matching review if found, else null.
 */
export async function findMyReviewForContract(
  contractId: string,
  reviewerId: string
): Promise<SerializedReview | null> {
  const q = query(
    reviewsCollection(),
    where("contractId", "==", contractId),
    where("reviewerId", "==", reviewerId)
  );
  const snap = await getDocs(q);
  const first = snap.docs[0];
  if (!first) return null;
  return serializeReview(first.data() as Review);
}
