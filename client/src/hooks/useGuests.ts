import { useState, useEffect } from 'react';
import { Guest } from '../types';
import * as XLSX from 'xlsx';

const STORAGE_KEY = 'wedding_guests';
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface Stats {
  total: number;
  attending: number;
  notAttending: number;
  maybe: number;
  totalGuests: number;
}

interface UseGuestsResult {
  guests: Guest[];
  addGuest: (guest: Omit<Guest, 'id' | 'submittedAt'>) => Promise<Guest>;
  exportToExcel: () => void;
  getStats: () => Stats;
  loading: boolean;
  error: Error | null;
  deleteGuest: (id: string) => Promise<void>;
}

export const useGuests = (): UseGuestsResult => {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Load guests from backend on mount
  useEffect(() => {
    const fetchGuests = async () => {
      setLoading(true);
      try {
        const response = await fetch(`${API_BASE_URL}/api/guests`, {
          headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch guests: ${response.statusText}`);
        }

        const data = await response.json();
        setGuests(data);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        setError(null);
      } catch (err) {
        console.error('Error fetching guests:', err);
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          setGuests(JSON.parse(stored));
        }
        setError(err instanceof Error ? err : new Error('Failed to fetch guests'));
      } finally {
        setLoading(false);
      }
    };

    fetchGuests();
  }, []);

  const addGuest = async (guest: Omit<Guest, 'id' | 'submittedAt'>): Promise<Guest> => {
    setLoading(true);
    setError(null);

    try {
      console.log('📤 Sending RSVP to backend:', `${API_BASE_URL}/api/guests`);

      const response = await fetch(`${API_BASE_URL}/api/guests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(guest),
      });

      console.log('📥 Response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Failed to add guest: ${response.statusText}`);
      }

      const newGuest = await response.json();
      console.log('✅ Guest saved via backend:', newGuest);

      const updatedGuests = [...guests, newGuest];
      setGuests(updatedGuests);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedGuests));

      return newGuest;
    } catch (err) {
      console.error('❌ Backend error:', err);
      setError(err instanceof Error ? err : new Error('Failed to add guest'));
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteGuest = async (id: string): Promise<void> => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/guests/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        throw new Error(`Failed to delete guest: ${response.statusText}`);
      }

      setGuests(prev => {
        const updatedGuests = prev.filter(g => g.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedGuests));
        return updatedGuests;
      });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to delete guest'));
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const exportToExcel = (): void => {
    if (guests.length === 0) {
      alert('No guests to export yet!');
      return;
    }

    try {
      const exportData = guests.map(guest => ({
        'Name': guest.name,
        'Email': guest.email,
        'Attending': guest.attending === 'yes' ? 'Yes' : guest.attending === 'no' ? 'No' : 'Maybe',
        'Number of Guests': guest.numberOfGuests,
        'Dietary Restrictions': guest.dietaryRestrictions || 'None',
        'Message': guest.message || '',
        'Submitted At': new Date(guest.submittedAt).toLocaleString(),
      }));

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Guest List');

      worksheet['!cols'] = [
        { wch: 25 }, { wch: 30 }, { wch: 12 },
        { wch: 15 }, { wch: 25 }, { wch: 40 }, { wch: 20 },
      ];

      XLSX.writeFile(workbook, `wedding_guest_list_${new Date().toISOString().split('T')[0]}.xlsx`);
    } catch (err) {
      console.error('Error exporting to Excel:', err);
      alert('Failed to export guest list');
    }
  };

  const getStats = (): Stats => {
    const attending = guests.filter(g => g.attending === 'yes');
    const notAttending = guests.filter(g => g.attending === 'no');
    const maybe = guests.filter(g => g.attending === 'maybe');
    const totalGuests = attending.reduce((sum, g) => sum + g.numberOfGuests, 0);

    return {
      total: guests.length,
      attending: attending.length,
      notAttending: notAttending.length,
      maybe: maybe.length,
      totalGuests,
    };
  };

  return {
    guests,
    addGuest,
    exportToExcel,
    getStats,
    loading,
    error,
    deleteGuest,
  };
};
