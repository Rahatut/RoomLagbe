// Utility functions for RoomLagbe
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// Merge Tailwind classes
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// Calculate distance between two points (Haversine formula)
export function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of the Earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Calculate walking time in minutes (assuming 5 km/h walking speed)
export function calculateWalkingTime(distanceKm) {
  const walkingSpeedKmh = 5;
  return Math.round((distanceKm / walkingSpeedKmh) * 60);
}

// Format currency
export function formatCurrency(amount) {
  const safeAmount = amount || 0;
  return new Intl.NumberFormat('en-BD', {
    style: 'currency',
    currency: 'BDT',
    maximumFractionDigits: 0,
  }).format(safeAmount);
}

// Format date
export function formatDate(dateString) {
  if (!dateString) return 'Not available';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return 'Invalid date';

  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// Fair rent score is 0-100: 75 is the area average, higher means cheaper
export function getFairRentColor(score) {
  if (score === undefined || score === null) return 'text-gray-400';
  if (score >= 85) return 'text-green-600';
  if (score >= 65) return 'text-yellow-600';
  return 'text-red-600';
}

export function getFairRentLabel(score) {
  if (score === undefined || score === null) return 'N/A';
  if (score >= 85) return 'Great Deal';
  if (score >= 65) return 'Fair Price';
  return 'Above Average';
}

/** 'YYYY-MM-DD' in the user's time zone (toISOString would give the UTC date). */
export function toLocalDateString(date = new Date()) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

// Calculate commute from location to university
export function calculateCommute(fromLat, fromLon, toLat, toLon) {
  const distance = calculateDistance(fromLat, fromLon, toLat, toLon);
  const walkingTime = calculateWalkingTime(distance);
  return {
    distance: distance.toFixed(2),
    walkingTime,
  };
}
