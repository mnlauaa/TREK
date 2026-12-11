import { useEffect, useRef, type RefObject } from 'react';
import { findFocusDayId } from '../../../components/Planner/today';
import { useAuthStore } from '../../../store/authStore';
import { recentTripDay, rememberTripDay, takeResumeDay } from '../../../utils/resumeRoute';
import type { TripPlanner } from './MTripShell';

type DaySelection = Pick<TripPlanner, 'days' | 'isLoading' | 'selectedDayId' | 'trip' | 'tripActions' | 'tripId'>;

export function useMTripDayResume(
  { days, isLoading, selectedDayId, trip, tripActions, tripId }: DaySelection,
  mapKeepsAllDays: boolean,
  lastDayRef: RefObject<number | null>
) {
  const userId = useAuthStore((state) => state.user?.id);
  const loadedTripId = trip?.id;

  useEffect(() => {
    if (isLoading || days.length === 0 || loadedTripId !== tripId) return;
    if (selectedDayId != null && days.some((day) => day.id === selectedDayId)) {
      lastDayRef.current = selectedDayId;
      return;
    }
    if (selectedDayId == null && mapKeepsAllDays) return;
    const resumed = takeResumeDay(tripId);
    const recent = userId == null ? null : recentTripDay(userId, tripId);
    const initialDay = [resumed, lastDayRef.current, recent].find(
      (id) => id != null && days.some((day) => day.id === id)
    );
    tripActions.setSelectedDay(initialDay ?? findFocusDayId(days) ?? days[0].id);
  }, [isLoading, selectedDayId, days, tripActions, tripId, loadedTripId, userId, mapKeepsAllDays, lastDayRef]);

  // The trip store may still show the last selection on the initial render,
  // before loadTrip resets it. Only record a day after a real selection change.
  const observedDay = useRef(selectedDayId);
  useEffect(() => {
    const changed = observedDay.current !== selectedDayId;
    observedDay.current = selectedDayId;
    if (!changed || isLoading || userId == null || selectedDayId == null || loadedTripId !== tripId) return;
    if (days.some((day) => day.id === selectedDayId)) rememberTripDay(userId, tripId, selectedDayId);
  }, [selectedDayId, isLoading, userId, loadedTripId, tripId, days]);
}
