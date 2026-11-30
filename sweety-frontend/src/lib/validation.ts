import type { Reading, Slot } from '@/types';
export function validateReading(date: string, slot: Slot, value: string, readings: Reading[], editingId?: string): string {
 if(!value.trim()) return 'Please enter a glucose value.';
 const n=Number(value); if(!Number.isInteger(n)||n<40||n>600) return 'Value must be between 40 and 600 mg/dl.';
 if(date>new Date().toISOString().slice(0,10)) return 'Date cannot be in the future.';
 const sameDay=readings.filter(r=>r.readingDate===date&&r.id!==editingId);
 if(sameDay.some(r=>r.timeSlot===slot)) return `You already have an ${slot} reading for this date.`;
 if(sameDay.length>=4) return 'You can add only 4 readings per day.';
 return '';
}
