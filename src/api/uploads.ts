import { extractApiData } from '@/api/client/apiResponse';
import { apiClient } from '@/api/client/client';
import { API_ENDPOINTS } from '@/api/client/endpoints';

export async function uploadUserFiles(files: FormData): Promise<unknown> {
  const { data } = await apiClient.post(API_ENDPOINTS.UPLOADS, files, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return extractApiData(data);
}
