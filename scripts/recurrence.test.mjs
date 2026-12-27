import test from 'node:test';
import assert from 'node:assert/strict';
import { addMonths, nextRecurringBill } from '../src/domain/recurrence.ts';

const bill = { id: 'a', billNo: 'RENT', direction: 'payable', contactName: 'Landlord', items: [], taxPercent: 0, discount: 0, issueDate: '2027-01-01', dueDate: '2027-01-31', payments: [], recurring: 'monthly' };
test('month ends are clamped', () => {
  assert.equal(addMonths('2027-01-31', 1), '2027-02-28');
  assert.equal(addMonths('2028-01-31', 1), '2028-02-29');
});
test('successors have unique references and do not repeat', () => {
  const next = nextRecurringBill(bill, [bill]);
  assert.equal(next.billNo, 'RENT-202702');
  const saved = { ...next, id: 'b' };
  assert.equal(nextRecurringBill(bill, [bill, saved]), null);
  assert.equal(nextRecurringBill(saved, [bill, saved]).billNo, 'RENT-202703');
  assert.equal(nextRecurringBill(bill, [bill, { ...bill, id: 'c', billNo: 'RENT-202702' }]).billNo, 'RENT-202702-2');
});
