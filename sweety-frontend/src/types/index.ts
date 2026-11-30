export type Slot = 'Morning (Fasting)' | 'After Breakfast' | 'After Lunch' | 'After Dinner';
export interface Reading { id: string; readingDate: string; timeSlot: Slot; glucoseValue: number }
export interface UserProfile { name: string; email: string; avatar?: string }
