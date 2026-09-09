import { useContext } from 'react';
import { SpaceContext } from '../contexts/space-context';

export function useSpace() {
  const context = useContext(SpaceContext);

  if (!context) {
    throw new Error('useSpace must be used inside SpaceProvider.');
  }

  return context;
}
