/** Bitta pul kirimi (tushum). Summa so'mda, butun son. */
export interface Income {
  id: string;
  userId: string;
  amount: number;
  /** Pul qayerdan keldi: "Oylik", "Click", "Do'stdan" va h.k. */
  source: string;
  note: string | null;
  /** Pul qachon tushgan (foydalanuvchi ko'rsatadi, bo'lmasa hozirgi vaqt). */
  receivedAt: Date;
  createdAt: Date;
}
