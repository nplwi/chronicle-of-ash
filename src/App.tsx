import { useEffect } from 'react';
import { GameHud } from './components/GameHud';
import { SlotSelectionScreen } from './components/SlotSelectionScreen';
import { useSlotManager } from './store/useSlotManager';

export function App() {
  const { initialized, activeSlot, initialize } = useSlotManager();

  useEffect(() => {
    void initialize();
  }, [initialize]);

  if (!initialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4EFE6] text-[#1E1B18]">
        <div className="border border-[#C8BFA8] bg-[#EAE2D3] px-6 py-4 text-center">
          <p className="font-display text-sm font-semibold tracking-wider text-[#1E1B18]">
            Unsealing World Ledgers...
          </p>
        </div>
      </div>
    );
  }

  if (activeSlot) {
    return <GameHud slot={activeSlot} />;
  }

  return <SlotSelectionScreen />;
}

export default App;
