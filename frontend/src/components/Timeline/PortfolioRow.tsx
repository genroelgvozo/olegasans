import { Box, Typography, Chip, Link } from '@mui/material';
import type { Portfolio } from '../../types';

interface Props {
  portfolio: Portfolio;
  jiraBaseUrl: string;
  dayWidth: number;
  employeeColWidth: number;
  totalDays: number;
  getTaskPosition: (start: string, end: string) => { left: number; width: number };
}

export default function PortfolioRow({ portfolio, jiraBaseUrl, dayWidth, employeeColWidth, totalDays, getTaskPosition }: Props) {
  const hasRange = portfolio.start_date && portfolio.end_date;
  const pos = hasRange ? getTaskPosition(portfolio.start_date!, portfolio.end_date!) : null;

  return (
    <Box sx={{ display: 'flex', borderBottom: '1px solid', borderColor: 'divider', minHeight: 48 }}>
      <Box sx={{
        width: employeeColWidth, minWidth: employeeColWidth,
        borderRight: '1px solid', borderColor: 'divider',
        display: 'flex', flexDirection: 'column', justifyContent: 'center', px: 1,
        position: 'sticky', left: 0, zIndex: 2, bgcolor: 'background.paper',
      }}>
        <Link
          href={`${jiraBaseUrl}/browse/${portfolio.jira_key}`}
          target="_blank"
          rel="noopener"
          variant="body2"
          fontWeight={500}
          noWrap
          sx={{ color: portfolio.color, textDecorationColor: portfolio.color }}
          onClick={(e) => e.stopPropagation()}
        >
          {portfolio.jira_key}
        </Link>
        <Typography variant="caption" color="text.secondary" noWrap>
          {portfolio.summary}
        </Typography>
      </Box>
      <Box sx={{ position: 'relative', width: totalDays * dayWidth, minHeight: 48 }}>
        {/* Grid lines */}
        {Array.from({ length: totalDays }, (_, i) => (
          <Box
            key={i}
            sx={{
              position: 'absolute', left: i * dayWidth, top: 0, bottom: 0,
              width: dayWidth, borderRight: '1px solid', borderColor: 'divider',
            }}
          />
        ))}
        {pos && pos.width > 0 && (
          <Box sx={{
            position: 'absolute',
            left: pos.left,
            top: 4,
            width: pos.width,
            height: 'calc(100% - 8px)',
            bgcolor: portfolio.color,
            opacity: 0.7,
            borderRadius: 1,
            display: 'flex',
            alignItems: 'center',
            px: 1,
            overflow: 'hidden',
          }}>
            <Typography variant="caption" fontWeight={600} noWrap sx={{ color: '#fff' }}>
              {portfolio.summary}
            </Typography>
            <Chip
              label={portfolio.status}
              size="small"
              sx={{ ml: 0.5, height: 16, fontSize: 9, bgcolor: 'rgba(255,255,255,0.3)', color: '#fff', '& .MuiChip-label': { px: 0.5 } }}
            />
          </Box>
        )}
      </Box>
    </Box>
  );
}
