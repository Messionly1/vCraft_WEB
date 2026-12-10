import type { Schemas } from '../../../shared/api/client';

export interface PageSection {
  id: string;
  label: string;
}

/** Sections of SCR-04 in page order, only those that have content (ShowroomPublic hides empty blocks). */
export function showroomSections(showroom: Schemas['ShowroomPublic']): PageSection[] {
  const sections: (PageSection | false)[] = [
    { id: 'cau-chuyen', label: 'Câu chuyện' },
    showroom.artisans.length > 0 && { id: 'nghe-nhan', label: 'Nghệ nhân' },
    showroom.certificates.length > 0 && { id: 'chung-nhan', label: 'Chứng nhận' },
    showroom.gallery.length > 0 && { id: 'thu-vien-anh', label: 'Thư viện ảnh' },
    (showroom.featuredProducts.length > 0 || showroom.products.length > 0) && {
      id: 'san-pham',
      label: 'Sản phẩm',
    },
    showroom.recentBatches.length > 0 && { id: 'lo-gan-day', label: 'Lô gần đây' },
    { id: 'lien-he', label: 'Liên hệ' },
  ];
  return sections.filter((section): section is PageSection => Boolean(section));
}

/** Splits a story into its first paragraph (shown as a lead) and the rest. */
export function splitLead(story: string): { lead: string; rest: string } {
  const text = story.trim();
  const match = /\n\s*\n/.exec(text);
  if (!match) return { lead: text, rest: '' };
  return { lead: text.slice(0, match.index).trim(), rest: text.slice(match.index).trim() };
}

/** OpenStreetMap walking/driving directions to the workshop (the visitor picks the start). */
export function directionsUrl(latitude: number, longitude: number) {
  return `https://www.openstreetmap.org/directions?to=${latitude}%2C${longitude}#map=17/${latitude}/${longitude}`;
}

/** "Tên · Nơi cấp · Năm" for a certificate caption. */
export function certificateCaption(certificate: Schemas['Certificate']) {
  return [certificate.name, certificate.issuer, certificate.issuedYear].filter(Boolean).join(' · ');
}
