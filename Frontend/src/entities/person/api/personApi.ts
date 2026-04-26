import { api } from '@/shared/api/baseQuery';
import type { PersonImage, PersonProfile, PersonSummary } from '../types/person.types';

type ApiResponse<T> = {
	message: string;
	successfully: boolean;
	status: number;
	type: string;
	errors?: string;
	data: T;
};

export async function getPersonSummary(personId: string): Promise<PersonSummary> {
	const { data } = await api.get<ApiResponse<PersonSummary>>(`/profiles/${personId}/summary`);
	return data.data;
}

export async function getPersonProfile(personId: string): Promise<PersonProfile> {
	const { data } = await api.get<ApiResponse<PersonProfile>>(`/profiles/${personId}`);
	return data.data;
}

export async function getPersonImages(personId: string): Promise<PersonImage[]> {
	const { data } = await api.get<ApiResponse<PersonImage[]>>(`/profiles/${personId}/images`);
	return data.data ?? [];
}
