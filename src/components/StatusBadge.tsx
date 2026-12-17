import { Text } from './Themed';
import { BillStatus } from '../types';
import { Palette, useColors } from '../theme';

const map = (colors: Palette): Record<BillStatus, [string, string, string]> => ({
  draft: ['Draft', colors.neutralTint, colors.neutralDark],
  sent: ['Sent', colors.infoTint, colors.infoDark],
  pending: ['Pending', colors.warningTint, colors.warningDark],
  partial: ['Partial', colors.warningTint, colors.warningDark],
  received: ['Received', colors.primaryTint, colors.primaryDark],
  paid: ['Paid', colors.primaryTint, colors.primaryDark],
  overdue: ['Overdue', colors.dangerTint, colors.dangerDark],
});

export default function StatusBadge({ status }: { status: BillStatus }) {
  const colors = useColors();
  const [label, bg, fg] = map(colors)[status];
  return <Text style={{ backgroundColor: bg, color: fg, fontSize: 11, fontWeight: '600',
    paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, overflow: 'hidden' }}>{label}</Text>;
}