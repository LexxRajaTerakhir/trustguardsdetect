import { XP } from "@/lib/gamification";
import { SAFETY_GUIDES, getGuide } from "@/lib/safety-guides";
import { ApiError } from "@/server/http";
import { progressRepo } from "@/server/repositories/progress.repo";
import { awardXp } from "./gamification.service";

export async function getGuideProgress(userId: string) {
  const p = await progressRepo.getOrCreate(userId);
  return { progress: (p.guideProgress ?? {}) as Record<string, string[]>, xpClaimed: (p.guideXpClaimed ?? []) as string[] };
}

export async function setGuideItem(userId: string, guideId: string, itemId: string, checked: boolean) {
  const guide = getGuide(guideId);
  if (!guide || !guide.items.some((i) => i.id === itemId)) throw new ApiError(404, "NOT_FOUND", "Panduan atau butir checklist tidak ditemukan.");

  const p = await progressRepo.getOrCreate(userId);
  const progress = { ...((p.guideProgress ?? {}) as Record<string, string[]>) };
  const claimed = [...(((p.guideXpClaimed ?? []) as string[]))];
  const set = new Set(progress[guideId] ?? []);
  if (checked) set.add(itemId); else set.delete(itemId);
  progress[guideId] = Array.from(set);

  // XP hanya sekali per panduan, saat seluruh butir tercentang untuk pertama kali.
  const complete = guide.items.every((i) => set.has(i.id));
  let xp = 0;
  if (complete && !claimed.includes(guideId)) {
    claimed.push(guideId);
    xp = XP.GUIDE;
  }
  await progressRepo.saveGuide(userId, progress, claimed);
  const reward = await awardXp(userId, xp);
  return { progress, xpClaimed: claimed, completed: complete, reward, total: SAFETY_GUIDES.length };
}
