import { apiRequest } from "mre-core/auth";

import type { ImageInfo } from "../../../server/image_info";
import type { Link, LinkInput } from "../../../server/links";
import type { PagePreview } from "../../../server/page_preview";


const LINKS_PATH = "/admin/api/links";

function getLinkPath(slug: string): string {
  return `${LINKS_PATH}?slug=${encodeURIComponent(slug)}`;
}

export async function listLinks(): Promise<Link[]> {
  const { links } = await apiRequest<{ links: Link[] }>("GET", LINKS_PATH);
  return links;
}

export async function createLink(input: LinkInput): Promise<Link> {
  return apiRequest<Link>("POST", LINKS_PATH, input);
}

export async function changeLink(slug: string, input: LinkInput): Promise<Link> {
  return apiRequest<Link>("PUT", getLinkPath(slug), input);
}

export async function deleteLink(slug: string): Promise<void> {
  await apiRequest("DELETE", getLinkPath(slug));
}

export async function loadPagePreview(url: string): Promise<PagePreview> {
  return apiRequest<PagePreview>(
    "GET",
    `/admin/api/page_preview?url=${encodeURIComponent(url)}`,
  );
}

export type CheckedImage = ImageInfo & {
  // Why some apps may not show it.
  problem: string | null;
};

export async function checkImage(url: string): Promise<CheckedImage> {
  return apiRequest<CheckedImage>("GET", `/admin/api/image_info?url=${encodeURIComponent(url)}`);
}
