import { PERFUMES, PERFUME_BY_ID } from './perfumes';

const opening = ['shalimar', 'hypnotic-poison', 'guerlain-vetiver', 'eros', 'coco-mademoiselle', 'terre-dhermes'];

// Put a different silhouette on either side of Shalimar. Include newly
// credited photographs automatically without having to maintain a second list.
export const photographed = [
  ...opening,
  ...PERFUMES.filter((p) => p.photo && !opening.includes(p.id) && p.id !== 'chanel-no5').map((p) => p.id),
  'chanel-no5',
].filter((id) => PERFUME_BY_ID[id]?.photo);

export const featuredFirst = [...photographed.map((id) => PERFUME_BY_ID[id]), ...PERFUMES.filter((p) => !p.photo)];
