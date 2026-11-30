import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReadingManager from '../ReadingManager';

// Mock storage
const mockReadings = [
  {
    id: 'reading-1',
    readingDate: '2026-11-28',
    timeSlot: 'Morning (Fasting)',
    glucoseValue: 95,
  },
  {
    id: 'reading-2',
    readingDate: '2026-11-28',
    timeSlot: 'After Lunch',
    glucoseValue: 140,
  },
];

jest.mock('@/lib/storage', () => ({
  getReadings: jest.fn(() => [...mockReadings]),
  saveReadings: jest.fn(),
}));

// Mock API
jest.mock('@/lib/api', () => ({
  readingsApi: {
    getPaginated: jest.fn().mockResolvedValue({
      success: true,
      data: {
        readings: [
          {
            id: 'reading-1',
            reading_date: '2026-11-28',
            time_slot: 'Morning (Fasting)',
            glucose_value: 95,
          },
          {
            id: 'reading-2',
            reading_date: '2026-11-28',
            time_slot: 'After Lunch',
            glucose_value: 140,
          },
        ],
        total: 2,
        page: 1,
        limit: 100,
        totalPages: 1,
      },
    }),
    create: jest.fn().mockImplementation((data) =>
      Promise.resolve({
        success: true,
        data: {
          id: 'reading-new-123',
          reading_date: data.reading_date,
          time_slot: data.time_slot,
          glucose_value: data.glucose_value,
        },
      })
    ),
    update: jest.fn().mockResolvedValue({ success: true }),
    delete: jest.fn().mockResolvedValue({ success: true }),
  },
}));

describe('ReadingManager Component & Form Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders initial readings and toolbar controls correctly', async () => {
    await React.act(async () => {
      render(<ReadingManager />);
    });

    expect(screen.getByPlaceholderText('Search by date...')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add reading/i })).toBeInTheDocument();
    expect(screen.getAllByText('Morning (Fasting)').length).toBeGreaterThan(0);
    expect(screen.getAllByText('After Lunch').length).toBeGreaterThan(0);
    expect(screen.getByText('95')).toBeInTheDocument();
    expect(screen.getByText('140')).toBeInTheDocument();
  });

  test('opens the Add Reading modal when button is clicked', async () => {
    await React.act(async () => {
      render(<ReadingManager />);
    });

    const addButton = screen.getByRole('button', { name: /add reading/i });
    fireEvent.click(addButton);

    expect(screen.getByRole('heading', { name: 'Add New Reading' })).toBeInTheDocument();
    expect(screen.getByLabelText(/reading date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/time slot/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/glucose value/i)).toBeInTheDocument();
  });

  test('displays error message when glucose value is empty upon submitting', async () => {
    await React.act(async () => {
      render(<ReadingManager />);
    });

    // Open modal
    fireEvent.click(screen.getByRole('button', { name: /add reading/i }));

    // Submit without typing glucose value
    const saveButton = screen.getByRole('button', { name: /save reading/i });
    fireEvent.click(saveButton);

    expect(await screen.findByText('Please enter a glucose value.')).toBeInTheDocument();
  });

  test('displays error when glucose value is outside range (below 40 or above 600)', async () => {
    await React.act(async () => {
      render(<ReadingManager />);
    });

    fireEvent.click(screen.getByRole('button', { name: /add reading/i }));

    const valueInput = screen.getByLabelText(/glucose value/i);
    const saveButton = screen.getByRole('button', { name: /save reading/i });

    // Value below 40
    fireEvent.change(valueInput, { target: { value: '15' } });
    fireEvent.click(saveButton);
    expect(await screen.findByText('Value must be between 40 and 600 mg/dl.')).toBeInTheDocument();

    // Value above 600
    fireEvent.change(valueInput, { target: { value: '750' } });
    fireEvent.click(saveButton);
    expect(await screen.findByText('Value must be between 40 and 600 mg/dl.')).toBeInTheDocument();
  });

  test('submits valid reading and closes modal', async () => {
    await React.act(async () => {
      render(<ReadingManager />);
    });

    fireEvent.click(screen.getByRole('button', { name: /add reading/i }));

    const dateInput = screen.getByLabelText(/reading date/i);
    const slotSelect = screen.getByLabelText(/time slot/i);
    const valueInput = screen.getByLabelText(/glucose value/i);

    // Set non-conflicting slot for date
    fireEvent.change(dateInput, { target: { value: '2026-11-28' } });
    fireEvent.change(slotSelect, { target: { value: 'After Dinner' } });
    fireEvent.change(valueInput, { target: { value: '115' } });

    fireEvent.click(screen.getByRole('button', { name: /save reading/i }));

    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Add New Reading' })).not.toBeInTheDocument();
    });
  });

  test('opens delete confirmation modal when delete icon is clicked', async () => {
    await React.act(async () => {
      render(<ReadingManager />);
    });

    // Find delete buttons in table
    const deleteButtons = screen.getAllByTitle('Delete');
    expect(deleteButtons.length).toBeGreaterThan(0);

    // Click delete for the first reading
    fireEvent.click(deleteButtons[0]);

    // Check confirmation modal header and message
    expect(screen.getByRole('heading', { name: 'Delete Glucose Reading' })).toBeInTheDocument();
    expect(
      screen.getByText(/are you sure you want to permanently delete this reading/i)
    ).toBeInTheDocument();

    // Clicking Cancel closes modal
    const cancelButton = screen.getByRole('button', { name: 'Cancel' });
    fireEvent.click(cancelButton);

    expect(screen.queryByRole('heading', { name: 'Delete Glucose Reading' })).not.toBeInTheDocument();
  });
});
