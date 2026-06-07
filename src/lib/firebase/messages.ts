import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit as fsLimit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase/client";
import {
  COLLECTIONS,
  type Message,
  type SerializedMessage,
} from "@/lib/firebase/schema";
import { serializeMessage } from "@/lib/firebase/serialize";

const MESSAGES_SUB = "messages";
const PAGE_SIZE = 100;

function messagesCollection(contractId: string) {
  return collection(db, COLLECTIONS.contracts, contractId, MESSAGES_SUB);
}

export function subscribeMessages(
  contractId: string,
  callback: (messages: SerializedMessage[]) => void
): () => void {
  const q = query(
    messagesCollection(contractId),
    orderBy("createdAt", "asc"),
    fsLimit(PAGE_SIZE)
  );
  return onSnapshot(
    q,
    (snap) => {
      callback(
        snap.docs.map((d) =>
          serializeMessage({
            ...(d.data() as Message),
            id: d.id,
          })
        )
      );
    },
    () => callback([])
  );
}

export async function sendMessage(args: {
  contractId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string | null;
  content: string;
}): Promise<void> {
  const trimmed = args.content.trim();
  if (trimmed.length === 0) return;
  await addDoc(messagesCollection(args.contractId), {
    senderId: args.senderId,
    senderName: args.senderName,
    senderAvatar: args.senderAvatar,
    content: trimmed,
    readAt: null,
    createdAt: serverTimestamp(),
  });
}

export async function markMessagesAsRead(
  contractId: string,
  currentUserId: string
): Promise<void> {
  const q = query(
    messagesCollection(contractId),
    where("senderId", "!=", currentUserId),
    where("readAt", "==", null),
    fsLimit(PAGE_SIZE)
  );
  const snap = await getDocs(q);
  await Promise.all(
    snap.docs.map((d) =>
      updateDoc(
        doc(db, COLLECTIONS.contracts, contractId, MESSAGES_SUB, d.id),
        { readAt: serverTimestamp() }
      )
    )
  );
}
