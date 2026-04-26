import { Chip } from '@mui/material';
import type { Tag } from '../lib/types';

export default function TagBadge({ tag }: { tag: Tag }) {
  return (
    <Chip
      label={tag.name}
      size="small"
      sx={{ bgcolor: tag.color, color: '#fff', height: 20, fontSize: 11 }}
    />
  );
}
