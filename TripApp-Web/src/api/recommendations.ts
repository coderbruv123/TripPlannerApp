import { isAxiosError } from "axios";

import api from "./axiosInstance";
import { readCache, writeCache } from "../utils/offlineCache";

export const RECOMMENDATION_CATEGORIES = [
  "Attractions",
  "Restaurants",
  "Hotels",
  "Activities",
  "Experiences",
  "Travel Tips",
] as const;

export type RecommendationStatus = "Published" | "Draft";

export interface Recommendation {
  id: string;
  name: string;
  subtitle: string;
  category: string;
  destination: string;
  rating: number;
  reviewCount: number;
  status: RecommendationStatus;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RecommendationInput {
  name: string;
  subtitle: string;
  category: string;
  destination: string;
  rating: number;
  reviewCount: number;
  status: RecommendationStatus;
  imageUrl: string | null;
}

/** Turns an API error into a sentence the form can show. */
export function recommendationErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const message = (error.response?.data as { message?: string } | undefined)?.message;
    if (message) return message;
    if (!error.response) return "Couldn't reach the server. Check your connection.";
  }

  return "Something went wrong. Please try again.";
}

/** Published recommendations for travellers. */
export async function listPublicRecommendations(category?: string): Promise<Recommendation[]> {
  const key = `recommendations:public:${(category ?? "all").toLowerCase()}`;
  try {
    const response = await api.get<Recommendation[]>("/recommendations", {
      params: category ? { category } : undefined,
    });
    const data = Array.isArray(response.data) ? response.data : [];
    if (data.length > 0) writeCache(key, data);
    return data;
  } catch (error) {
    const cached = readCache<Recommendation[]>(key);
    if (cached && cached.length > 0) return cached;
    throw error;
  }
}

/** Every recommendation, drafts included. Admins only. */
export async function listAllRecommendations(): Promise<Recommendation[]> {
  const response = await api.get<Recommendation[]>("/recommendations/all");
  return Array.isArray(response.data) ? response.data : [];
}

export async function createRecommendation(input: RecommendationInput): Promise<Recommendation> {
  const response = await api.post<Recommendation>("/recommendations", input);
  return response.data;
}

export async function updateRecommendation(
  id: string,
  input: RecommendationInput
): Promise<Recommendation> {
  const response = await api.put<Recommendation>(`/recommendations/${id}`, input);
  return response.data;
}

export async function deleteRecommendation(id: string): Promise<void> {
  await api.delete(`/recommendations/${id}`);
}
