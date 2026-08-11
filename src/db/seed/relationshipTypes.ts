import { palette } from '@/theme/palette';

export interface SeedRelationshipType {
  id: string;
  label: string;
  directed: boolean;
  color: string;
}

export const seedRelationshipTypes: SeedRelationshipType[] = [
  { id: 'rel-mentor', label: 'mentor of', directed: true, color: palette.blue },
  { id: 'rel-parent', label: 'parent of', directed: true, color: palette.yellow },
  { id: 'rel-sibling', label: 'sibling of', directed: false, color: palette.sky },
  { id: 'rel-friend', label: 'friend of', directed: false, color: palette.green },
  { id: 'rel-ally', label: 'ally of', directed: false, color: palette.teal },
  { id: 'rel-rival', label: 'rival of', directed: false, color: palette.peach },
  { id: 'rel-enemy', label: 'enemy of', directed: false, color: palette.red },
  { id: 'rel-loves', label: 'in love with', directed: true, color: palette.pink },
  { id: 'rel-serves', label: 'serves', directed: true, color: palette.mauve },
  { id: 'rel-secret', label: 'knows the secret of', directed: true, color: palette.lavender },
];
