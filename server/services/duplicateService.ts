import type { ComplaintCategory, ComplaintRecord, DuplicateCandidate } from '../types.ts';

const EARTH_RADIUS_METERS = 6_371_000;

export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(a)));
}

function tokenize(text: string): Set<string> {
  const stopWords = new Set([
    'the', 'is', 'at', 'in', 'on', 'near', 'and', 'for', 'to', 'of', 'a', 'an',
    'has', 'have', 'been', 'since', 'days', 'very', 'please', 'fix', 'issue',
    'problem', 'there', 'here', 'this', 'that', 'with', 'from', 'area', 'road',
  ]);
  const tokens = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stopWords.has(w));
  return new Set(tokens);
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function findDuplicateCandidates(
  input: {
    text: string;
    translatedText?: string;
    category: ComplaintCategory;
    ward: string;
    lat: number;
    lng: number;
    excludeId?: string;
  },
  existingComplaints: ComplaintRecord[],
): DuplicateCandidate[] {
  const queryTokens = tokenize(`${input.text} ${input.translatedText ?? ''}`);
  const candidates: DuplicateCandidate[] = [];

  for (const item of existingComplaints) {
    if (item.id === input.excludeId) continue;
    if (item.status === 'Duplicate Linked') continue;

    const distanceMeters = Math.round(
      haversineMeters(input.lat, input.lng, item.lat, item.lng),
    );
    const sameCategory = item.category === input.category;
    const sameWard = item.ward.toLowerCase() === input.ward.toLowerCase();

    const itemTokens = tokenize(
      `${item.originalText} ${item.translatedText} ${item.aiSummary} ${item.address}`,
    );
    const textSim = jaccardSimilarity(queryTokens, itemTokens);

    let score = 0;
    const reasons: string[] = [];

    if (sameCategory) {
      score += 0.35;
      reasons.push('Same issue category');
    }

    if (distanceMeters <= 250) {
      score += 0.4;
      reasons.push(`Within ${distanceMeters}m`);
    } else if (distanceMeters <= 600) {
      score += 0.25;
      reasons.push(`Nearby (${distanceMeters}m away)`);
    } else if (sameWard) {
      score += 0.15;
      reasons.push(`Same ward (${item.ward})`);
    }

    score += Math.min(0.25, textSim * 0.65);
    if (textSim >= 0.18) {
      reasons.push('Similar description keywords');
    }

    if (item.status === 'Resolved') {
      score *= 0.6;
    }

    const roundedScore = Math.round(Math.min(0.99, score) * 100);
    if (roundedScore >= 52) {
      candidates.push({
        id: item.id,
        aiSummary: item.aiSummary,
        category: item.category,
        ward: item.ward,
        address: item.address,
        status: item.status,
        distanceMeters,
        similarityScore: roundedScore,
        reason: reasons.join(' • '),
      });
    }
  }

  return candidates.sort((a, b) => b.similarityScore - a.similarityScore).slice(0, 3);
}
